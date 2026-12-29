'use client';
import { useEffect, useState } from 'react';
import { studioApi } from '@/lib/api';
import { KINDS, type Kind } from '@/lib/push';
import { pushState, turnOff, turnOn, type PushState } from '@/lib/push-client';
import { dayKey } from '@/lib/progress';
import { LeoPic } from './leo';
import { useStudio } from './studio';

const FIRST = 'pte-studio-first-day', LATER = 'pte-push-later', PAUSE = 14 * 86_400_000;
const IPHONE = 'On iPhone and iPad, Apple allows this only from the Home Screen. In Safari, tap Share, then “Add to Home Screen”. Open PTE Studio from there and turn on notifications in Settings.';

/** Our own question on the home page, before the browser's. Not on the first day, and not again for two weeks after "Not now". */
export function PushCard() {
  const { user, isNew, toast } = useStudio(), [state, setState] = useState<PushState | null>(null), [busy, setBusy] = useState(false), [problem, setProblem] = useState('');
  useEffect(() => {
    try {
      const first = localStorage.getItem(FIRST), today = dayKey();
      if (!first) localStorage.setItem(FIRST, today);
      if (!isNew && first && first < today && Number(localStorage.getItem(LATER) ?? 0) < Date.now()) setState(pushState(user.uid));
    } catch { /* storage blocked: we could not remember "Not now", so we do not ask */ }
  }, [user, isNew]);
  if (state !== 'ask' && state !== 'iphone') return null;
  const later = () => { localStorage.setItem(LATER, String(Date.now() + PAUSE)); setState(null); };
  const yes = async () => { setBusy(true); setProblem(''); try { await turnOn(user.uid); setState(null); toast('Notifications are on. You can change them in Settings.'); } catch (e) { setProblem((e as Error).message); } finally { setBusy(false); } };
  return <section className="leo-card push-card" aria-label="Notifications"><div className="leo-says"><LeoPic pose="coach" /><div><b>Shall I remind you to practise?</b>
    <p>{state === 'iphone' ? IPHONE : 'I can also tell you when a mock report is ready, before your package ends and before your exam. You choose which ones in Settings.'}</p>
    <div className="rowBtns">{state === 'ask' && <button className="button small" disabled={busy} onClick={() => void yes()}>{busy ? 'One moment…' : 'Yes, remind me'}</button>}<button className="text-button" onClick={later}>{state === 'iphone' ? 'OK' : 'Not now'}</button></div>
    {problem && <p className="form-error" role="alert">{problem}</p>}</div></div></section>;
}

export function PushSettings() {
  const { user, toast } = useStudio(), [state, setState] = useState<PushState | null>(null), [off, setOff] = useState<Kind[] | null>(null), [busy, setBusy] = useState(false), [problem, setProblem] = useState('');
  useEffect(() => { setState(pushState(user.uid)); studioApi<{ off: Kind[] }>('/api/push').then(d => setOff(d.off), e => setProblem((e as Error).message)); }, [user]);
  const run = async (f: () => Promise<unknown>, done: string) => { setBusy(true); setProblem(''); try { await f(); toast(done); } catch (e) { setProblem((e as Error).message); } finally { setState(pushState(user.uid)); setBusy(false); } };
  const change = (k: Kind, on: boolean) => { const was = off!, next = on ? was.filter(x => x !== k) : [...was, k]; setOff(next); void run(() => studioApi('/api/push', { off: next }).catch(e => { setOff(was); throw e; }), on ? 'Switched on.' : 'Switched off.'); };
  return <section className="panel settings-card" id="notifications"><h3>Notifications</h3>
    {state === 'iphone' ? <p>{IPHONE}</p> : state === 'none' ? <p>This browser cannot show notifications. Use Chrome, Edge, Opera or Firefox.</p> : state === 'blocked' ? <p>Your browser is blocking notifications for this site. Allow them in the browser’s site settings, then open this page again.</p>
      : <label className="setting-row"><span><strong>On this device</strong><small>Messages arrive even when PTE Studio is closed.</small></span><input type="checkbox" disabled={busy || !state} checked={state === 'on'} onChange={e => void (e.target.checked ? run(() => turnOn(user.uid), 'Notifications are on.') : run(() => turnOff(user.uid), 'Notifications are off on this device.'))} /></label>}
    {state !== 'none' && off && (Object.keys(KINDS) as Kind[]).map(k => <label className="setting-row" key={k}><span><strong>{KINDS[k][0]}</strong><small>{KINDS[k][1]}</small></span><input type="checkbox" disabled={busy} checked={!off.includes(k)} onChange={e => change(k, e.target.checked)} /></label>)}
    {problem && <p className="form-error" role="alert">{problem}</p>}</section>;
}
