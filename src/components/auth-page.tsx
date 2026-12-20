'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { GoogleAuthProvider, createUserWithEmailAndPassword, sendPasswordResetEmail, signInWithEmailAndPassword, signInWithPopup, updateProfile, type User } from 'firebase/auth';
import { auth, useUser } from '@/firebase';
import { Logo } from './ui';
import { authError, ensureAccount, safeNext } from '@/lib/account';

type Mode = 'login' | 'signup' | 'forgot';

const GoogleIcon = () => (
  <svg width="19" height="19" viewBox="0 0 48 48" aria-hidden="true">
    <path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9.1 3.6l6.8-6.8C35.8 2.4 30.3 0 24 0 14.6 0 6.5 5.4 2.6 13.2l7.9 6.2C12.4 13.7 17.7 9.5 24 9.5z" />
    <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
    <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24s.92 7.54 2.56 10.78l7.97-6.19z" />
    <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
  </svg>
);

export function AuthPage({ mode }: { mode: Mode }) {
  const router = useRouter();
  const { user, isUserLoading } = useUser();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [sentTo, setSentTo] = useState('');
  const [query, setQuery] = useState('');
  useEffect(() => setQuery(window.location.search), []);
  const next = () => safeNext(new URLSearchParams(window.location.search).get('next'));
  // Already signed in on this device: go straight in.
  useEffect(() => { if (!isUserLoading && user && !busy && mode !== 'forgot') router.replace(next()); }, [user, isUserLoading, busy, mode, router]);

  const run = async (fn: () => Promise<void>) => {
    setBusy(true); setError('');
    try { await fn(); } catch (e) { setError(authError(e)); setBusy(false); }
  };
  const enter = async (u: User, name?: string) => { await ensureAccount(u, name); router.replace(next()); };

  const submit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const email = String(f.get('email')).trim(), password = String(f.get('password') ?? ''), name = String(f.get('name') ?? '').trim();
    if (mode === 'signup' && name.length < 2) { setError('Enter your full name.'); return; }
    void run(async () => {
      if (mode === 'forgot') {
        // Do not reveal whether an account exists: "not found" shows the same message.
        try { await sendPasswordResetEmail(auth, email); } catch (err) { if ((err as { code?: string }).code !== 'auth/user-not-found') throw err; }
        setSentTo(email); setBusy(false);
      } else if (mode === 'signup') {
        const { user: u } = await createUserWithEmailAndPassword(auth, email, password);
        await updateProfile(u, { displayName: name });
        await enter(u, name);
      } else await enter((await signInWithEmailAndPassword(auth, email, password)).user);
    });
  };

  const title = { login: 'Welcome back', signup: 'Create your account', forgot: sentTo ? 'Check your email' : 'Reset your password' }[mode];
  const intro = {
    login: 'Use your SmartLabs account. Your credits and results are already here.',
    signup: 'One account for PTE Studio, smartlabs.lk and the mobile app.',
    forgot: sentTo ? `If an account uses ${sentTo}, we’ve sent a link to reset its password. Check your spam folder too.` : 'Enter the email you sign in with and we’ll send you a reset link.',
  }[mode];

  return (
    <main className="entry-page">
      <div id="entry">
        <section className="cover"><strong className="cover-brand"><Logo /></strong>
          <div><h2>Meet Pip,<br /><span>your study guide.</span></h2>
            <p>Practise all 22 question types, write essays and rehearse test day in one place.</p>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/studio/pip.webp" width={1536} height={1024} style={{ height: 'auto' }} alt="Pip, your study guide" /></div>
        </section>
        <form onSubmit={submit}>
          <div className="greeting">PTE ACADEMIC</div><h2>{title}</h2><p role={sentTo ? 'status' : undefined}>{intro}</p>
          {mode !== 'forgot' && <>
            <button type="button" className="button secondary google" disabled={busy} onClick={() => run(async () => enter((await signInWithPopup(auth, new GoogleAuthProvider())).user))}><GoogleIcon /> Continue with Google</button>
            <div className="or">or with email</div>
          </>}
          {mode === 'signup' && <label>Full name<input name="name" autoComplete="name" required maxLength={60} /></label>}
          {!sentTo && <label>Email address<input name="email" type="email" autoComplete="email" required placeholder="you@example.com" /></label>}
          {mode !== 'forgot' && <label>Password<input name="password" type="password" required minLength={mode === 'signup' ? 8 : undefined} autoComplete={mode === 'signup' ? 'new-password' : 'current-password'} placeholder={mode === 'signup' ? '8 or more characters' : ''} /></label>}
          {mode === 'login' && <Link className="text-button" href="/forgot-password">Forgot password?</Link>}
          {error && <p role="alert" className="form-error">{error}</p>}
          {!sentTo && <button className="button" disabled={busy}>{busy ? 'One moment…' : { login: 'Sign in →', signup: 'Create account →', forgot: 'Send reset link →' }[mode]}</button>}
          {mode === 'signup' && <p>By creating an account you agree to the <a className="text-button" href="https://www.smartlabs.lk/policies" target="_blank" rel="noreferrer">SmartLabs policies</a>.</p>}
          <p>{mode === 'login' ? 'New to SmartLabs?' : 'Already registered?'} <Link className="text-button" href={(mode === 'login' ? '/signup' : '/login') + query}>{mode === 'login' ? 'Sign up' : 'Sign in'}</Link></p>
        </form>
      </div>
    </main>
  );
}
