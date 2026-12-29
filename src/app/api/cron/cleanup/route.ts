import { leoChats, removeSaved, savedResults } from '@/lib/server/admin';

export const dynamic = 'force-dynamic';
export const maxDuration = 60;

/** Vercel calls this once a day (vercel.json) with the CRON_SECRET: deletes saved results older than 5 days, and Leo's chats after 30 quiet days. */
export async function GET(req: Request) {
  if (!process.env.CRON_SECRET || req.headers.get('authorization') !== `Bearer ${process.env.CRON_SECRET}`) return new Response(null, { status: 401 });
  let deleted = 0;
  for (const end = Date.now() + 45000; Date.now() < end;) {
    const { docs } = await savedResults().where('expiresAt', '<=', Date.now()).limit(50).get();
    if (!docs.length) break;
    await Promise.all(docs.map(d => removeSaved(d.id)));
    deleted += docs.length;
  }
  const old = await leoChats().where('expiresAt', '<=', Date.now()).limit(400).get();
  await Promise.all(old.docs.map(d => d.ref.delete()));
  return Response.json({ deleted, chats: old.size });
}
