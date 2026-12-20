'use client';

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import type { User } from 'firebase/auth';
import { doc, onSnapshot, updateDoc, type FieldValue } from 'firebase/firestore';
import { db, useUser } from '@/firebase';
import { ensureAccount } from '@/lib/account';
import { balances, type Balance } from '@/lib/credits';
import type { StudioState } from '@/lib/progress';
import { Icon, Loading } from './ui';

interface Studio {
  user: User; name: string; target: number; exam: string; pte: StudioState; isNew: boolean; staff: boolean; credits: Balance[];
  /** Save preferences to the student's account, so every device sees them. */
  save: (account: { displayName?: string; targetScore?: number; examDate?: string | null }, pte?: Partial<StudioState>) => Promise<boolean>;
  open: (title: string, body: React.ReactNode) => void;
  close: () => void;
  toast: (message: string) => void;
}
const Ctx = createContext<Studio | null>(null);
export const useStudio = () => useContext(Ctx)!;

const asDay = (v: unknown) => {
  const d = (v as { toDate?: () => Date } | null)?.toDate?.();
  return d ? d.toISOString().slice(0, 10) : typeof v === 'string' ? v.slice(0, 10) : '';
};

/** Signed-in students only: loads their shared account, then shows the page. Also owns the one dialog and the toast. */
export function StudioProvider({ children }: { children: React.ReactNode }) {
  const { user, isUserLoading } = useUser();
  const router = useRouter(), path = usePathname();
  const [account, setAccount] = useState<Record<string, unknown> | null>(null);
  const [failed, setFailed] = useState(false);
  const [modal, setModal] = useState<{ title: string; body: React.ReactNode } | null>(null);
  const [message, setMessage] = useState('');
  const box = useRef<HTMLDivElement>(null), back = useRef<Element | null>(null);

  useEffect(() => { if (!isUserLoading && !user) router.replace(`/login${path === '/' ? '' : `?next=${encodeURIComponent(path)}`}`); }, [user, isUserLoading, path, router]);
  useEffect(() => {
    setAccount(null);
    if (!user) return;
    return onSnapshot(doc(db, 'users', user.uid), s => {
      setFailed(false);
      if (s.exists()) setAccount(s.data());
      else if (!s.metadata.fromCache) ensureAccount(user).catch(() => setFailed(true)); // sign-up stopped before the record was made
    }, () => setFailed(true));
  }, [user]);

  const close = useCallback(() => { setModal(null); (back.current as HTMLElement | null)?.focus?.(); back.current = null; }, []);
  const open = useCallback((title: string, body: React.ReactNode) => { back.current ??= document.activeElement; setModal({ title, body }); }, []);
  useEffect(() => { setModal(null); back.current = null; }, [path]);
  useEffect(() => {
    document.body.style.overflow = modal ? 'hidden' : '';
    if (!modal) return;
    box.current?.focus();
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') close(); };
    addEventListener('keydown', onKey);
    return () => removeEventListener('keydown', onKey);
  }, [modal, close]);
  useEffect(() => { if (!message) return; const t = setTimeout(() => setMessage(''), 3600); return () => clearTimeout(t); }, [message]);

  const pte = (account?.pteStudio ?? {}) as StudioState;
  useEffect(() => {
    document.body.classList.toggle('motion-off', !!pte.motionOff);
    document.body.classList.toggle('contrast-mode', !!pte.contrast);
  }, [pte.motionOff, pte.contrast]);

  const value = useMemo<Studio | null>(() => user && account && {
    user, pte, isNew: !account.pteStudio, staff: ['admin', 'developer', 'teacher'].includes(String(account.role)), credits: balances(account),
    name: String(account.displayName || user.displayName || user.email?.split('@')[0] || 'Student'),
    target: Number(account.targetScore) || 79, exam: asDay(account.examDate),
    save: async (fields, state = {}) => {
      const patch: Record<string, FieldValue | unknown> = { ...fields };
      for (const [k, v] of Object.entries(state)) patch[`pteStudio.${k}`] = v;
      try { await updateDoc(doc(db, 'users', user.uid), patch as Record<string, FieldValue>); return true; }
      catch { setMessage('We couldn’t save that. Check your connection and try again.'); return false; }
    },
    open, close, toast: setMessage,
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user, account, open, close]);

  if (failed) return <div className="loading" role="alert">We couldn’t open your account.<button className="button" onClick={() => location.reload()}>Try again</button></div>;
  if (!value) return <Loading />;
  return (
    <Ctx.Provider value={value}>
      {/* inert keeps the keyboard and screen readers inside the open dialog. */}
      <div {...(modal ? { inert: true } as object : {})}>{children}</div>
      <div className="overlay" hidden={!modal} onClick={e => { if (e.target === e.currentTarget) close(); }}>
        <div className="modal" ref={box} role="dialog" aria-modal="true" aria-labelledby="modal-title" tabIndex={-1}>
          {modal && <><button className="icon-button modal-close" aria-label="Close dialog" onClick={close}><Icon name="close" /></button><h2 id="modal-title">{modal.title}</h2>{modal.body}</>}
        </div>
      </div>
      <div className={`toast ${message ? 'show' : ''}`} role="status" aria-live="polite">{message}</div>
    </Ctx.Provider>
  );
}
