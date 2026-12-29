import { balances } from '@/lib/credits';
import { ms } from '@/lib/desk';
import { cleanOff, reminder, slDay, type Kind, type Note } from '@/lib/push';
import { getMany, prefs, receivers, send } from '@/lib/server/push';

export const dynamic = 'force-dynamic';
export const maxDuration = 60;

/** Vercel calls this once every evening (vercel.json) with the CRON_SECRET. */
export async function GET(req: Request) {
  if (!process.env.CRON_SECRET || req.headers.get('authorization') !== `Bearer ${process.env.CRON_SECRET}`) return new Response(null, { status: 401 });
  const now = Date.now(), day = slDay(now), who = await receivers(), ids = [...who.keys()], [users, saved] = await Promise.all([getMany('users', ids), getMany('pte_push', ids)]);
  const out: { token: string; kind: Kind; note: Note }[] = [], told: string[] = [];
  for (const [uid, tokens] of who) {
    const u = users.get(uid), p = saved.get(uid);
    if (!u || p?.day === day) continue; // already told today
    const [ai, mock] = balances(u, now), r = reminder({ off: cleanOff(p?.off), seen: Math.max(ms(p?.seen), ms(u.lastLogin), ms(u.pteStudio?.lastDay)), exam: ms(u.examDate), plan: ai.expires, mocks: mock.expires }, now);
    if (r) { told.push(uid); tokens.forEach(token => out.push({ token, kind: r.kind, note: r })); }
  }
  // Written before sending: if this stops halfway, nobody is told twice.
  for (let i = 0; i < told.length; i += 400) { const b = prefs().firestore.batch(); told.slice(i, i + 400).forEach(uid => b.set(prefs().doc(uid), { day }, { merge: true })); await b.commit(); }
  return Response.json({ students: told.length, delivered: await send(out) });
}
