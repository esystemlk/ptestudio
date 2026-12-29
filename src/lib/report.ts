'use client';
// Sends the errors students meet to one list that staff read at Admin > Errors. Never shows or throws anything itself.
import { auth } from '@/firebase';

const SITE = process.env.NEXT_PUBLIC_MAIN_SITE || 'https://www.smartlabs.lk';
const sent = new Map<string, number>();

export function report(kind: 'mock' | 'practice' | 'page', message: string, detail = '') {
  // The same error once a minute is enough, and an extension's errors are not ours.
  const key = `${kind}|${message}|${detail}`, now = Date.now();
  if (!message || now - (sent.get(key) ?? 0) < 60_000 || sent.size > 40) return;
  sent.set(key, now);
  void auth.currentUser?.getIdToken().then(t => fetch(`${SITE}/api/site-errors`, {
    method: 'POST', headers: { Authorization: `Bearer ${t}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ kind, site: 'PTE Studio', message, detail, where: location.pathname, brave: 'brave' in navigator }),
  })).catch(() => {});
}

/** Page crashes: returns the function that stops watching. */
export function watchPage() {
  const ours = (s?: string) => !s || s.includes(location.origin);
  const crash = (e: ErrorEvent) => { if (e.message !== 'Script error.' && !e.message.startsWith('ResizeObserver') && ours(e.filename)) report('page', e.message, `${e.filename.split('/').pop()}:${e.lineno}`); };
  const lost = (e: PromiseRejectionEvent) => { const r = e.reason as Error | undefined; if (r?.message && r.name !== 'AbortError' && ours(r.stack?.match(/https?:\/\/\S+/)?.[0])) report('page', r.message); };
  addEventListener('error', crash); addEventListener('unhandledrejection', lost);
  return () => { removeEventListener('error', crash); removeEventListener('unhandledrejection', lost); };
}
