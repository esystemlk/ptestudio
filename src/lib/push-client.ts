'use client';
import { getApp } from 'firebase/app';
import { studioApi } from './api';
import { dayKey } from './progress';

/** ask: can be turned on. blocked: the student said no to the browser. iphone: Apple needs the Home Screen first. none: this browser has no notifications. */
export type PushState = 'on' | 'ask' | 'blocked' | 'iphone' | 'none';
const ON = (uid: string) => `pte-push-on-${uid}`, SAVED = (uid: string) => `pte-push-saved-${uid}`;
const get = (k: string) => { try { return localStorage.getItem(k); } catch { return null; } };
const put = (k: string, v: string | null) => { try { if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch { /* storage blocked */ } };

export function pushState(uid: string): PushState {
  if (!('Notification' in window) || !('serviceWorker' in navigator) || !('PushManager' in window)) {
    const apple = /iPhone|iPad|iPod/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
    return apple && !matchMedia('(display-mode: standalone)').matches ? 'iphone' : 'none';
  }
  return Notification.permission === 'denied' ? 'blocked' : Notification.permission === 'granted' && get(ON(uid)) ? 'on' : 'ask';
}
async function token() {
  const { getMessaging, getToken } = await import('firebase/messaging');
  await navigator.serviceWorker.register('/push-sw.js');
  return getToken(getMessaging(getApp()), { serviceWorkerRegistration: await navigator.serviceWorker.ready });
}
/** Call it from a click: browsers only show their question then. Throws a message for the student. */
export async function turnOn(uid: string) {
  if ((await Notification.requestPermission()) !== 'granted') throw new Error(Notification.permission === 'denied' ? 'Your browser is blocking notifications for this site. Allow them in the browser’s site settings, then try again.' : 'Notifications are still off. You can turn them on later in Settings.');
  let t = '';
  try { t = await token(); } catch { throw new Error('brave' in navigator ? 'Brave blocks notifications. In Brave’s settings, open Privacy and security and turn on “Use Google services for push messaging”, or use Chrome or Edge.' : 'This browser could not turn on notifications. Try again, or use Chrome or Edge.'); }
  await studioApi('/api/push', { token: t });
  put(ON(uid), '1'); put(SAVED(uid), dayKey() + t);
}
/** Once a day while it is on: tells the server the student is here, and that this browser's address is still the same. */
export async function refresh(uid: string) {
  try {
    if (pushState(uid) !== 'on' || get(SAVED(uid))?.startsWith(dayKey())) return;
    const t = await token();
    await studioApi('/api/push', { token: t }); put(SAVED(uid), dayKey() + t);
  } catch { /* tries again at the next visit */ }
}
export async function turnOff(uid: string) {
  const t = get(SAVED(uid))?.slice(dayKey().length);
  if (t) await studioApi('/api/push', { token: t, remove: true });
  put(ON(uid), null); put(SAVED(uid), null);
}
/** Before signing out: the next person on this computer must not get this student's messages. Never holds up the sign-out for long. */
export async function forget(uid: string) {
  if (!get(ON(uid))) return;
  await Promise.race([turnOff(uid).catch(() => {}), new Promise(r => setTimeout(r, 2000))]);
}
