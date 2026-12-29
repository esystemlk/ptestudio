'use client';
import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { studioApi } from '@/lib/api';
import { isLifetime } from '@/lib/desk';
import { clock, type Scores } from '@/lib/mock';
import { findTask, sections } from '@/lib/tasks';

/** One admin page's data. `every`: loads again by itself after this many seconds while the page is on screen. */
export function useDesk<T>(query: string, every = 0) {
  const [data, setData] = useState<(T & { now: number; admin: boolean }) | null>(null), [error, setError] = useState('');
  const load = useCallback(() => studioApi<T & { now: number; admin: boolean }>(`/api/admin/desk?view=${query}`).then(d => { setData(d); setError(''); }, e => setError((e as Error).message)), [query]);
  useEffect(() => {
    void load();
    if (!every) return;
    const t = setInterval(() => { if (!document.hidden) void load(); }, every * 1000);
    return () => clearInterval(t);
  }, [load, every]);
  return { data, error, load };
}
export const Wait = ({ error, load }: { error: string; load: () => void }) => error
  ? <div className="notice problem" role="alert"><span>{error}</span><button className="button small" onClick={load}>Try again</button></div>
  : <div className="panel empty-state" role="status"><p>Loading…</p></div>;
export const Empty = ({ children }: { children: React.ReactNode }) => <div className="panel empty-state"><p>{children}</p></div>;

export const day = (ms: number) => (ms ? new Date(ms).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' }) : '–');
export const time = (ms: number) => (ms ? new Date(ms).toLocaleString(undefined, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : '–');
export function ago(ms: number, now: number) {
  const m = Math.max(0, Math.round((now - ms) / 60_000));
  return !ms ? 'never' : m < 1 ? 'just now' : m < 60 ? `${m} min ago` : m < 1440 ? `${Math.floor(m / 60)} h ago` : m < 43_200 ? `${Math.floor(m / 1440)} days ago` : day(ms);
}
export const money = (t: Record<string, number>) => Object.entries(t).sort(([a], [b]) => b.localeCompare(a)).map(([c, n]) => `${c === 'USD' ? '$' : 'Rs '}${n.toLocaleString('en-US', { maximumFractionDigits: 2 })}`).join(' + ') || '0';

export interface Access { ai: number | null; mock: number | null; aiCredits: number; mockCredits: number; staff: boolean }
const end = (ms: number) => (isLifetime(ms) ? 'for life' : `until ${day(ms)}`);
export function accessText(a: Access): string {
  if (a.staff) return 'Team account, always unlimited';
  const list = [a.ai && `Unlimited practice ${end(a.ai)}`, a.mock && `Unlimited mocks ${end(a.mock)}`, a.aiCredits && `${a.aiCredits} AI credit${a.aiCredits === 1 ? '' : 's'}`, a.mockCredits && `${a.mockCredits} mock credit${a.mockCredits === 1 ? '' : 's'}`].filter(Boolean);
  return list.join(' · ') || 'No package or credits now';
}

export interface MockRow { id: string; uid: string; name: string; mock: string; state: 'live' | 'left' | 'marking' | 'stuck' | 'scored'; current: number; total: number; type: string; part: number; partEndsAt: number; startedAt: number; movedAt: number; marked: number; finishedAt: number; results: Scores | null }
const PARTS = ['Speaking & Writing', 'Reading', 'Listening'];
const STATE = { live: 'In the test now', left: 'Left the test', marking: 'Being marked', stuck: 'Marking stopped', scored: 'Finished' };
export const State = ({ s }: { s: MockRow['state'] }) => <span className={`desk-state ${s}`}>{STATE[s]}</span>;

/** A mock that is not finished: where the student is. `now` is the server's time, so a wrong PC clock changes nothing. */
export function LiveMock({ m, now }: { m: MockRow; now: number }) {
  const testing = m.state === 'live' || m.state === 'left', done = testing ? m.current : m.marked;
  return <article className="desk-row"><div className="desk-main"><h3><Link href={`/admin/students/${m.uid}`}>{m.name}</Link></h3>
    <p>Mock {m.mock} · started {time(m.startedAt)}{testing && m.type ? ` · ${PARTS[m.part]} · ${findTask(m.type)?.name ?? m.type}` : ''}</p>
    <div className="tiny-progress" role="progressbar" aria-label={testing ? 'Questions done' : 'Answers marked'} aria-valuemin={0} aria-valuemax={m.total} aria-valuenow={done}><i style={{ width: `${m.total ? (done * 100) / m.total : 0}%` }} /></div></div>
    <div className="desk-side"><State s={m.state} /><strong>{testing ? `Question ${Math.min(m.current + 1, m.total)} of ${m.total}` : `${m.marked} of ${m.total} marked`}</strong>
      <small>{m.state === 'live' ? `${clock(Math.max(0, m.partEndsAt - now))} left in this part` : `Last activity ${ago(m.movedAt, now)}`}</small>
      {m.state === 'stuck' && <Link className="button secondary small" href={`/mocks/full/${m.mock}?attempt=${m.id}`}>Finish the marking</Link>}</div></article>;
}
export function DoneMock({ m }: { m: MockRow }) {
  return <article className="desk-row"><div className="desk-main"><h3><Link href={`/admin/students/${m.uid}`}>{m.name}</Link></h3><p>Mock {m.mock} · {time(m.finishedAt || m.startedAt)}</p></div>
    <div className="desk-scores">{sections.map(s => <span key={s.id}>{s.name}<b>{m.results?.[s.id] ?? '–'}</b></span>)}<span className="all">Overall<b>{m.results?.overall ?? '–'}</b></span></div>
    <Link className="button secondary small" href={`/mocks/full/${m.mock}?attempt=${m.id}`}>See the report</Link></article>;
}
export const Find = ({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) => <label className="field-search"><input type="search" placeholder={label} aria-label={label} value={value} onChange={e => onChange(e.target.value)} /></label>;
export const has = (text: string, q: string) => text.toLowerCase().includes(q.trim().toLowerCase());
