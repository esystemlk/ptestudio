import { hash, keys, logs, newKey, no, staffOf } from '@/lib/server/bank';

/** Keys are for admins and developers. Teachers see the log only. */
export async function GET(req: Request) {
  const who = await staffOf(req);
  if (!who) return no('Staff only.', 403);
  const [k, l] = await Promise.all([who.admin ? keys().get() : null, logs().orderBy('at', 'desc').limit(30).get()]);
  return Response.json({
    admin: who.admin, log: l.docs.map(d => ({ id: d.id, ...d.data() })),
    keys: (k?.docs ?? []).map(d => ({ id: d.id, ...d.data() }) as unknown as { createdAt: number; cancelled?: number }).filter(x => !x.cancelled).sort((a, b) => b.createdAt - a.createdAt),
  });
}
/** The key itself is returned this one time and never stored. */
export async function POST(req: Request) {
  const who = await staffOf(req);
  if (!who?.admin) return no('Only an admin can create upload keys.', 403);
  const name = String((await req.json().catch(() => null))?.name ?? '').trim().slice(0, 40);
  if (!name) return no('Give the key a name.', 400);
  if ((await keys().get()).docs.filter(d => !d.data().cancelled).length >= 10) return no('You have 10 keys. Cancel one first.', 409);
  const key = newKey();
  await keys().doc(hash(key)).create({ name, end: key.slice(-4), by: who.name, createdAt: Date.now(), uploads: 0 });
  return Response.json({ key }, { status: 201 });
}
export async function DELETE(req: Request) {
  if (!(await staffOf(req))?.admin) return no('Only an admin can cancel upload keys.', 403);
  const id = new URL(req.url).searchParams.get('id') ?? '';
  if (!/^[0-9a-f]{64}$/.test(id) || !(await keys().doc(id).get()).exists) return no('This key is no longer here.', 404);
  await keys().doc(id).update({ cancelled: Date.now() });
  return Response.json({ ok: true });
}
