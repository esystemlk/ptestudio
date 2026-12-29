import { cleanOff } from '@/lib/push';
import { uidOf } from '@/lib/server/admin';
import { deviceId, devices, prefs } from '@/lib/server/push';

// A student's own notifications: this browser on or off, and which kinds.
export const dynamic = 'force-dynamic';
const no = (error: string, status: number) => Response.json({ error }, { status });

export async function GET(req: Request) {
  const uid = await uidOf(req);
  return uid ? Response.json({ off: cleanOff((await prefs().doc(uid).get()).data()?.off) }, { headers: { 'Cache-Control': 'no-store' } }) : no('Please sign in again.', 401);
}

export async function POST(req: Request) {
  const uid = await uidOf(req), b = await req.json().catch(() => null);
  if (!uid) return no('Please sign in again.', 401);
  if (Array.isArray(b?.off)) { await prefs().doc(uid).set({ off: cleanOff(b.off) }, { merge: true }); return Response.json({ ok: true }); }
  const token = String(b?.token ?? '');
  if (!/^[\w:-]{50,400}$/.test(token)) return no('This browser could not be saved.', 400);
  const ref = devices().doc(deviceId(token));
  if (b.remove) { if ((await ref.get()).data()?.uid === uid) await ref.delete(); return Response.json({ ok: true }); }
  const now = Date.now();
  await Promise.all([ref.set({ uid, token, at: now }), prefs().doc(uid).set({ seen: now }, { merge: true })]);
  const mine = (await devices().where('uid', '==', uid).get()).docs.sort((a, c) => c.data().at - a.data().at);
  await Promise.all(mine.slice(10).map(d => d.ref.delete())); // ten browsers are enough for one student
  return Response.json({ ok: true });
}
