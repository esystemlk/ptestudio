'use client';
import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { questionHref, useSaved } from '@/components/practice/bank';
import { ShareButton, sharedUrl } from '@/components/practice/keep';
import { useStudio } from '@/components/studio';
import { Heading, Icon } from '@/components/ui';
import { api, apiFile, studioApi } from '@/lib/api';
import { label, useQuestions } from '@/lib/questions';
import { KEEP_DAYS, type SavedRow } from '@/lib/saved';
import { findTask, type Task } from '@/lib/tasks';

const tabs = [['results', 'Saved results'], ['saved', 'Saved questions'], ['recordings', 'My recordings']] as const;
const day = (v: number | string) => new Date(v).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' });
const Empty = ({ icon, title, text }: { icon: 'bookmark' | 'mic'; title: string; text: string }) => <div className="empty-state"><span className="skill-icon writing"><Icon name={icon} /></span><h3>{title}</h3><p>{text}</p><Link className="button" href="/practice">Browse practice</Link></div>;
const Problem = ({ text, again }: { text: string; again: () => void }) => <div className="notice problem" role="alert"><span>{text}</span><button className="button small" onClick={again}>Try again</button></div>;

/** Asks first, then deletes for good. */
function useDelete() {
  const { open, close, toast } = useStudio();
  return (text: string, remove: () => Promise<unknown>, done: () => void) => open('Delete this for good?', <><p>{text}</p><div className="modal-actions"><button className="button secondary" onClick={close}>Keep it</button><button className="button" onClick={() => { close(); remove().then(() => { done(); toast('Deleted.'); }, e => toast(e.message)); }}>Delete</button></div></>);
}

function Results() {
  const [list, setList] = useState<SavedRow[] | null>(null), [error, setError] = useState(''), ask = useDelete();
  const load = useCallback(() => { setError(''); studioApi<{ saved: SavedRow[] }>('/api/saved').then(r => setList(r.saved), e => setError(e.message)); }, []);
  useEffect(load, [load]);
  if (error) return <Problem text={error} again={load} />;
  if (!list) return <p className="empty-state" role="status">Loading your saved results…</p>;
  if (!list.length) return <Empty icon="bookmark" title="No saved results." text={`After you check an answer, press “Save for ${KEEP_DAYS} days”. You can then share it with a lecturer.`} />;
  return <>{list.map(r => { const left = Math.ceil((r.expiresAt - Date.now()) / 864e5); return <div className="resource-row wrap" key={r.id}><span className={`skill-icon ${findTask(r.task)?.section ?? 'writing'}`}><Icon name="bookmark" /></span><div><h3>{r.title} · {r.score}</h3><p>{day(r.createdAt)} · deleted in {left} day{left === 1 ? '' : 's'}</p></div>
    <div className="row-actions"><a className="button secondary small" href={sharedUrl(r.id)} target="_blank" rel="noreferrer">Open</a><ShareButton id={r.id} title={r.title} /><button className="icon-button" aria-label={`Delete ${r.title}`} onClick={() => ask('The shared link stops working too.', () => studioApi(`/api/saved/${r.id}`, undefined, 'DELETE'), () => setList(l => l!.filter(x => x.id !== r.id)))}><Icon name="close" /></button></div></div>; })}</>;
}

function SavedQuestion({ task, id }: { task: Task; id: string }) {
  const { list } = useQuestions(task.type), { toggle } = useSaved(), n = list?.findIndex(q => q.id === id) ?? -1;
  return <div className="resource-row"><span className={`skill-icon ${task.section}`}><Icon name="bookmark" /></span><div><h3>{task.name}</h3><p className="one-line">{!list ? 'Loading…' : n < 0 ? 'This question is no longer available.' : label(task, list[n], n + 1)}</p></div>{n >= 0 ? <Link className="button secondary small" href={questionHref(task, id)}>Open</Link> : list && <button className="button secondary small" onClick={() => void toggle(`${task.id}:${id}`)}>Remove</button>}</div>;
}
function Questions() {
  const { pte } = useStudio(), rows = (pte.saved ?? []).map(k => ({ k, task: findTask(k.split(':')[0]), id: k.slice(k.indexOf(':') + 1) })).filter(r => r.task);
  return rows.length ? <>{rows.map(r => <SavedQuestion key={r.k} task={r.task!} id={r.id} />)}</> : <Empty icon="bookmark" title="Your future practice, saved." text="Tap the bookmark beside any question. It will be waiting right here." />;
}

interface Recording { id: string; title: string; questionLabel?: string; createdAt: number | string; score?: number }
function Recordings() {
  const { toast } = useStudio(), ask = useDelete();
  const [list, setList] = useState<Recording[] | null>(null), [next, setNext] = useState<string | number | null>(null), [error, setError] = useState(''), [urls, setUrls] = useState<Record<string, string>>({}), [busy, setBusy] = useState('');
  const load = useCallback(async (before?: string | number) => {
    setError(''); setBusy('more');
    try { const r = await api<{ recordings: Recording[]; nextCursor?: string | number | null }>(`/api/speaking-recordings${before ? `?before=${encodeURIComponent(before)}` : ''}`); setList(l => (before ? [...l!, ...r.recordings] : r.recordings)); setNext(r.nextCursor ?? null); }
    catch (e) { setError((e as Error).message); } finally { setBusy(''); }
  }, []);
  useEffect(() => { void load(); }, [load]);
  const listen = async (id: string) => { setBusy(id); try { const url = URL.createObjectURL(await apiFile(`/api/speaking-recordings/${id}`)); setUrls(u => ({ ...u, [id]: url })); } catch (e) { toast((e as Error).message); } finally { setBusy(''); } };
  if (error && !list) return <Problem text={error} again={() => void load()} />;
  if (!list) return <p className="empty-state" role="status">Loading your recordings…</p>;
  if (!list.length) return <Empty icon="mic" title="No recordings here." text="Speaking answers you record on smartlabs.lk or in the mobile app appear here. Studio answers are kept only if you save the result." />;
  return <>{list.map(r => <div className="recording-item" key={r.id}><div className="row-between"><div><strong>{r.title}</strong><small>{[r.questionLabel, day(r.createdAt), typeof r.score === 'number' && `Score ${Math.round(r.score)}`].filter(Boolean).join(' · ')}</small></div>
    <div className="row-actions">{!urls[r.id] && <button className="button secondary small" disabled={busy === r.id} onClick={() => void listen(r.id)}>{busy === r.id ? 'Opening…' : 'Listen'}</button>}<button className="icon-button" aria-label={`Delete ${r.title}`} onClick={() => ask('This recording is also removed from smartlabs.lk and the mobile app.', () => api(`/api/speaking-recordings/${r.id}`, undefined, 'DELETE'), () => setList(l => l!.filter(x => x.id !== r.id)))}><Icon name="close" /></button></div></div>{urls[r.id] && <audio controls autoPlay src={urls[r.id]} aria-label={r.title} />}</div>)}
    {error && <Problem text={error} again={() => void load(next ?? undefined)} />}{next && !error && <div className="empty-state"><button className="button secondary" disabled={busy === 'more'} onClick={() => void load(next)}>{busy === 'more' ? 'Loading…' : 'Show older recordings'}</button></div>}</>;
}

export default function Library() {
  const [tab, setTab] = useState<(typeof tabs)[number][0]>('results');
  return <div className="page"><Heading title="Your learning, neatly kept." text="Saved results, saved questions, and your own speaking answers." />
    <div className="view-toolbar"><div className="segmented">{tabs.map(([id, name]) => <button key={id} className={tab === id ? 'active' : ''} aria-pressed={tab === id} onClick={() => setTab(id)}>{name}</button>)}</div></div>
    <div className="library-grid"><section className="panel">{tab === 'results' ? <Results /> : tab === 'saved' ? <Questions /> : <Recordings />}</section>
      <aside><div className="panel focus-card"><span className="skill-icon writing"><Icon name="bookmark" /></span><h3>A collection that grows with you.</h3><p className="instruction">Save questions you want to try again. Save a result when you want a lecturer to check it.</p><Link className="button secondary small" href="/practice">Browse practice</Link></div>
        <div className="notice"><Icon name="shield" />Saved results are deleted after {KEEP_DAYS} days. Anyone with a shared link can see that question, answer and feedback, but not your name.</div></aside></div></div>;
}
