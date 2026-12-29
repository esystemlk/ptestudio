import { balances, hasPlan } from '@/lib/credits';
import { ms } from '@/lib/desk';
import { cleanNote, cleanOff } from '@/lib/push';
import { no, staffOf } from '@/lib/server/bank';
import { getMany, receivers, send, sentLog } from '@/lib/server/push';

// Staff messages to students' browsers. Admins and developers only.
export const dynamic = 'force-dynamic';
export const maxDuration = 60;

/** Students who can get news now, and which of them have a package. Students who switched news off are left out. */
async function audience(uid?: string) {
  const all = await receivers(uid), ids = [...all.keys()], [users, saved] = await Promise.all([getMany('users', ids), getMany('pte_push', ids)]);
  return ids.filter(id => users.has(id) && !cleanOff(saved.get(id)?.off).includes('news')).map(id => ({ id, tokens: all.get(id)!, plan: hasPlan(balances(users.get(id)!)) }));
}

export async function GET(req: Request) {
  if (!(await staffOf(req))?.admin) return no('Only an admin can see this.', 403);
  const [who, log] = await Promise.all([audience(), sentLog().orderBy('at', 'desc').limit(50).get()]);
  return Response.json({ all: who.length, package: who.filter(x => x.plan).length, list: log.docs.map(d => ({ id: d.id, ...d.data(), at: ms(d.data().at) })) }, { headers: { 'Cache-Control': 'no-store' } });
}

export async function POST(req: Request) {
  const staff = await staffOf(req);
  if (!staff?.admin) return no('Only an admin can do this.', 403);
  const b = await req.json().catch(() => null), note = cleanNote(b), test = b?.to === 'me';
  if (typeof note === 'string') return no(note, 400);
  const uid = test ? staff.uid! : b?.to === 'one' ? String(b.uid ?? '') : undefined;
  if (!['me', 'all', 'package', 'one'].includes(b?.to) || (uid !== undefined && !/^[\w-]{1,128}$/.test(uid))) return no('Choose who gets it.', 400);
  // A test ignores the "news" switch, so staff always see their own.
  const who = test ? [...await receivers(uid)].map(([id, tokens]) => ({ id, tokens, plan: true })) : (await audience(uid)).filter(x => b.to !== 'package' || x.plan);
  if (!who.length) return no(test ? 'Turn on notifications in this browser first: Settings, then Notifications.' : b.to === 'one' ? 'This student has not turned on notifications, or switched news off.' : 'No student has turned on notifications yet.', 409);
  const list = who.flatMap(x => x.tokens.map(token => ({ token, kind: 'news' as const, note })));
  if (test) { const delivered = await send(list); return delivered ? Response.json({ students: 1, delivered }) : no('Your browser did not accept it. Turn notifications off and on in Settings, then try again.', 502); }

  // `once` comes from the open form, so a double tap cannot send the message twice.
  if (!/^[\w-]{20,60}$/.test(String(b.once ?? ''))) return no('Please open the page again.', 400);
  const ref = sentLog().doc(b.once), row = { ...note, to: b.to as string, name: b.to === 'one' ? String((await getMany('users', [uid!])).get(uid!)?.displayName ?? 'One student').slice(0, 80) : '', by: staff.name, at: Date.now(), students: who.length, delivered: null as number | null };
  try { await ref.create(row); } catch { return no('This message was already sent.', 409); }
  const delivered = await send(list);
  await ref.update({ delivered });
  return Response.json({ students: who.length, delivered });
}
