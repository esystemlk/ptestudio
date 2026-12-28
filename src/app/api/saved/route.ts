import { randomBytes } from 'node:crypto';
import { clean, KEEP_DAYS, MAX_AUDIO } from '@/lib/saved';
import { hasPackage, savedAudio, savedResults, uidOf } from '@/lib/server/admin';

const no = (error: string, status: number) => Response.json({ error }, { status });

export async function GET(req: Request) {
  const uid = await uidOf(req);
  if (!uid) return no('Please sign in again.', 401);
  const rows = (await savedResults().where('uid', '==', uid).get()).docs.map(d => ({ ...d.data(), uid: undefined, id: d.id }) as unknown as { expiresAt: number; createdAt: number });
  return Response.json({ saved: rows.filter(r => r.expiresAt > Date.now()).sort((a, b) => b.createdAt - a.createdAt) });
}

export async function POST(req: Request) {
  const uid = await uidOf(req);
  if (!uid) return no('Please sign in again.', 401);
  if (!(await hasPackage(uid))) return no('Saving results is part of every package.', 403);
  const form = await req.formData().catch(() => null);
  let data = null;
  try { data = clean(JSON.parse(String(form?.get('data')))); } catch { /* not JSON */ }
  if (!data) return no('This result could not be saved.', 400);
  const audio = form!.get('audio');
  if (audio && (!(audio instanceof File) || audio.size > MAX_AUDIO || !/^(audio|video)\/[\w.+-]+/.test(audio.type))) return no('This recording could not be saved.', 400);
  if ((await savedResults().where('uid', '==', uid).count().get()).data().count >= 100) return no('You have 100 saved results. Delete some in My library first.', 409);

  const id = randomBytes(18).toString('base64url'), createdAt = Date.now(), expiresAt = createdAt + KEEP_DAYS * 864e5;
  // The record is written first, so the daily clean-up always finds the recording again.
  await savedResults().doc(id).create({ ...data, uid, createdAt, expiresAt, audio: false });
  if (audio instanceof File) {
    await savedAudio(id).save(Buffer.from(await audio.arrayBuffer()), { resumable: false, contentType: audio.type });
    await savedResults().doc(id).update({ audio: true });
  }
  return Response.json({ id, expiresAt }, { status: 201 });
}
