import { randomUUID } from 'node:crypto';
import { getStorage } from 'firebase-admin/storage';
import { firebaseConfig } from '@/firebase/config';
import { MAX_MEDIA } from '@/lib/bank';
import { sniff } from '@/lib/media';
import { app } from '@/lib/server/admin';
import { log, no, uploaderOf } from '@/lib/server/bank';

/** One recording or image. Goes where smartlabs.lk keeps its own, so the app and website can play it. */
export async function POST(req: Request) {
  const who = await uploaderOf(req);
  if (!who) return no('Not allowed.', 401);
  const file = (await req.formData().catch(() => null))?.get('file');
  if (!(file instanceof File) || !file.size) return no('Choose a file.', 400);
  if (file.size > MAX_MEDIA) return no('This file is over 4 MB. Save the recording as MP3 and try again.', 400);
  const bytes = Buffer.from(await file.arrayBuffer()), is = sniff(bytes);
  if (!is) return no('Use an MP3, M4A or WAV recording, or a PNG, JPG or WebP image.', 400);
  const path = `${is.kind === 'audio' ? 'sst-audio' : 'describe-image'}/studio-${randomUUID()}.${is.ext}`, token = randomUUID();
  await getStorage(app()).bucket(firebaseConfig.storageBucket).file(path).save(bytes, { resumable: false, contentType: is.type, metadata: { cacheControl: 'public, max-age=31536000', metadata: { firebaseStorageDownloadTokens: token } } });
  await log(who, is.kind === 'audio' ? 'Recording' : 'Image', 1);
  return Response.json({ kind: is.kind, url: `https://firebasestorage.googleapis.com/v0/b/${firebaseConfig.storageBucket}/o/${encodeURIComponent(path)}?alt=media&token=${token}` }, { status: 201 });
}
