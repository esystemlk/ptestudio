import { readSaved, removeSaved, savedAudio, savedResults, uidOf, validId } from '@/lib/server/admin';

type Ctx = { params: Promise<{ id: string }> };

/** The spoken answer, for anyone who has the link. */
export async function GET(_: Request, { params }: Ctx) {
  const { id } = await params;
  if (!(await readSaved(id))?.audio) return new Response(null, { status: 404 });
  const file = savedAudio(id), [[bytes], [meta]] = await Promise.all([file.download(), file.getMetadata()]);
  return new Response(new Uint8Array(bytes), { headers: { 'Content-Type': meta.contentType || 'audio/webm', 'Cache-Control': 'private, no-store', 'X-Content-Type-Options': 'nosniff' } });
}

export async function DELETE(req: Request, { params }: Ctx) {
  const uid = await uidOf(req), { id } = await params;
  if (!uid) return Response.json({ error: 'Please sign in again.' }, { status: 401 });
  if (!validId(id) || (await savedResults().doc(id).get()).data()?.uid !== uid) return Response.json({ error: 'Saved result not found.' }, { status: 404 });
  await removeSaved(id);
  return Response.json({ ok: true });
}
