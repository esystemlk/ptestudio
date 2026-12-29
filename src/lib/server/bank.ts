import 'server-only';
import { createHash, randomBytes } from 'node:crypto';
import { FieldValue, getFirestore } from 'firebase-admin/firestore';
import { fromDoc, dbType, isMock, sameKey } from '@/lib/bank';
import type { Task } from '@/lib/tasks';
import { app, uidOf } from './admin';

const db = () => getFirestore(app());
/** Live questions: smartlabs.lk, the mobile app and the Studio all read these. Anyone can read them, so drafts never go here. */
export const live = () => db().collection('pte_questions');
/** Drafts, keys and the log are closed to every browser by the database rules: only this server reads them. */
export const drafts = () => db().collection('pte_question_drafts');
export const keys = () => db().collection('pte_upload_keys');
export const logs = () => db().collection('pte_upload_logs');
export const batch = () => db().batch();
export const getAll = (refs: FirebaseFirestore.DocumentReference[]) => (refs.length ? db().getAll(...refs) : Promise.resolve([]));

export const MAX_DRAFTS = 2000;
export const no = (error: string, status: number) => Response.json({ error }, { status });
export const hash = (key: string) => createHash('sha256').update(key).digest('hex');
export const newKey = () => `ptek_${randomBytes(32).toString('base64url')}`;

export interface Who { staff: boolean; admin: boolean; name: string; uid?: string; keyId?: string }
/** Signed-in staff, with today's smartlabs.lk roles. */
export async function staffOf(req: Request): Promise<Who | null> {
  const uid = await uidOf(req);
  if (!uid) return null;
  const u = (await db().doc(`users/${uid}`).get()).data();
  return ['admin', 'developer', 'teacher'].includes(u?.role) ? { staff: true, uid, admin: u!.role !== 'teacher', name: String(u!.displayName || u!.email || 'Staff').slice(0, 80) } : null;
}
/** Staff, or an upload key. A key can add drafts and files, nothing else. Only its hash is stored. */
export async function uploaderOf(req: Request): Promise<Who | null> {
  const key = req.headers.get('authorization')?.match(/^Bearer (ptek_[\w-]{43})$/)?.[1];
  if (!key) return staffOf(req);
  const k = (await keys().doc(hash(key)).get()).data();
  return k && !k.cancelled ? { staff: false, admin: false, name: `Key: ${k.name}`, keyId: hash(key) } : null;
}
/** Counts every accepted upload, so the admin page shows when a key was last used. */
export async function log(who: Who, what: string, added: number) {
  const at = Date.now(), b = batch();
  b.create(logs().doc(), { who: who.name, what, added, at });
  if (who.keyId) b.update(keys().doc(who.keyId), { lastUsed: at, uploads: FieldValue.increment(1) });
  await b.commit();
}
/** Every question of one type that already exists, as compare keys. */
export async function existing(task: Task): Promise<Map<string, string>> {
  const [l, d] = await Promise.all([live().where('taskType', '==', dbType(task)).get(), drafts().where('task', '==', task.id).get()]), found = new Map<string, string>();
  for (const x of l.docs) if (x.data().section === task.section) found.set(sameKey(fromDoc(task, x.data())), isMock(x.id, x.data()) ? 'a mock test' : x.data().active === false ? 'the hidden questions' : 'the live questions');
  for (const x of d.docs) found.set(sameKey(x.data().q), 'the drafts');
  found.delete('');
  return found;
}
