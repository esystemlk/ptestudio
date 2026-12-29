import 'server-only';
import { createHash } from 'node:crypto';
import { FieldPath, getFirestore, type DocumentData } from 'firebase-admin/firestore';
import { getMessaging } from 'firebase-admin/messaging';
import type { Kind, Note } from '@/lib/push';
import { app } from './admin';

// No database rule opens these to browsers. smartlabs.lk reads the first two for "Your mock report is ready" (src/lib/server/studio-push.ts there).
const db = () => getFirestore(app());
/** One record for each browser that said yes, named by its token, so a shared computer only belongs to the last student. */
export const devices = () => db().collection('pte_push_devices');
/** For each student: the kinds they switched off, and when they last opened the Studio. */
export const prefs = () => db().collection('pte_push');
export const sentLog = () => db().collection('pte_push_messages');
export const deviceId = (token: string) => createHash('sha256').update(token).digest('hex');

export async function getMany(col: 'users' | 'pte_push', ids: string[]) {
  const out = new Map<string, DocumentData>();
  for (let i = 0; i < ids.length; i += 300) for (const s of await db().getAll(...ids.slice(i, i + 300).map(id => db().collection(col).doc(id)))) if (s.exists) out.set(s.id, s.data()!);
  return out;
}
/** Every student who can get notifications, with their browsers. */
export async function receivers(uid?: string) {
  const docs = (await (uid ? devices().where('uid', '==', uid) : devices().orderBy(FieldPath.documentId())).get()).docs, out = new Map<string, string[]>();
  for (const d of docs) out.set(d.data().uid, [...(out.get(d.data().uid) ?? []), d.data().token]);
  return out;
}
/** Sends, and forgets browsers that no longer exist. Returns how many browsers accepted it. */
export async function send(list: { token: string; kind: Kind; note: Note }[]): Promise<number> {
  let ok = 0;
  for (let i = 0; i < list.length; i += 500) {
    const part = list.slice(i, i + 500);
    const r = await getMessaging(app()).sendEach(part.map(({ token, kind, note }) => ({ token, data: { kind, title: note.title, body: note.body, url: note.url }, webpush: { headers: { TTL: '86400', Urgency: 'high' } } })));
    ok += r.successCount;
    await Promise.all(r.responses.map((x, n) => (x.error?.code === 'messaging/registration-token-not-registered' ? devices().doc(deviceId(part[n].token)).delete() : null)));
  }
  return ok;
}
