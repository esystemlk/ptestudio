import 'server-only';
import { cert, getApps, initializeApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { getFirestore } from 'firebase-admin/firestore';
import { getStorage } from 'firebase-admin/storage';
import { firebaseConfig } from '@/firebase/config';
import { balances, hasPlan } from '@/lib/credits';

export const app = () => getApps()[0] ?? initializeApp({ credential: cert(JSON.parse(process.env.FIREBASE_ADMIN_CONFIG!)), projectId: firebaseConfig.projectId });
/** Students' saved results. The browser has no direct access: everything goes through this server. */
export const savedResults = () => getFirestore(app()).collection('pte_saved_results');
/** Written by smartlabs.lk (/api/leo/chat). Only the daily clean-up touches them here. */
export const leoChats = () => getFirestore(app()).collection('pte_leo_chats');
export const savedAudio = (id: string) => getStorage(app()).bucket(firebaseConfig.storageBucket).file(`pte-saved/${id}`);
export const validId = (id: string) => /^[\w-]{20,40}$/.test(id);

/** The signed-in student's uid, or null. */
export async function uidOf(req: Request): Promise<string | null> {
  const token = req.headers.get('authorization')?.match(/^Bearer (.+)$/)?.[1];
  return token ? getAuth(app()).verifyIdToken(token).then(t => t.uid, () => null) : null;
}
export const hasPackage = async (uid: string) => hasPlan(balances((await getFirestore(app()).doc(`users/${uid}`).get()).data() ?? {}));
/** The recording goes first, so a failure can never leave one behind without its record. */
export async function removeSaved(id: string) {
  await savedAudio(id).delete({ ignoreNotFound: true });
  await savedResults().doc(id).delete();
}
/** Null once it has expired, even if the daily clean-up has not run yet. */
export async function readSaved(id: string) {
  if (!validId(id)) return null;
  const d = (await savedResults().doc(id).get()).data();
  return d && d.expiresAt > Date.now() ? d : null;
}
