'use client';
import { useCallback, useEffect, useState } from 'react';
import { time, Wait } from '@/components/admin/desk';
import { useStudio } from '@/components/studio';
import { Heading } from '@/components/ui';
import { studioApi } from '@/lib/api';
import { PAGES } from '@/lib/push';

interface Sent { id: string; title: string; body: string; url: string; to: string; name: string; by: string; at: number; students: number; delivered: number | null }
interface Data { all: number; package: number; list: Sent[] }
interface Person { uid: string; name: string; email: string }
const people = (n: number) => `${n} student${n === 1 ? '' : 's'}`;

export default function Messages() {
  const { open, close, toast } = useStudio();
  const [data, setData] = useState<Data | null>(null), [error, setError] = useState(''), [problem, setProblem] = useState(''), [busy, setBusy] = useState(false);
  const [title, setTitle] = useState(''), [body, setBody] = useState(''), [url, setUrl] = useState('/'), [to, setTo] = useState('all'), [q, setQ] = useState(''), [found, setFound] = useState<Person[] | null>(null), [who, setWho] = useState<Person | null>(null);
  const load = useCallback(() => studioApi<Data>('/api/admin/push').then(d => { setData(d); setError(''); }, e => setError((e as Error).message)), []);
  useEffect(() => { void load(); }, [load]);

  const post = async (extra: object, done: (r: { students: number; delivered: number }) => string) => {
    setBusy(true); setProblem('');
    try { toast(done(await studioApi('/api/admin/push', { title, body, url, ...extra }))); return true; } catch (e) { setProblem((e as Error).message); return false; } finally { setBusy(false); }
  };
  const find = async () => { setBusy(true); setProblem(''); try { setFound((await studioApi<{ list: Person[] }>(`/api/admin/desk?view=find&q=${encodeURIComponent(q)}`)).list); } catch (e) { setProblem((e as Error).message); } finally { setBusy(false); } };
  const target = to === 'one' ? who?.name ?? '' : to === 'package' ? `Package students (${data?.package ?? 0})` : `Everyone with notifications on (${data?.all ?? 0})`;
  const check = () => {
    if (to === 'one' && !who) return setProblem('Find and choose the student first.');
    const once = crypto.randomUUID();
    open('Send this now?', <><p>To: <b>{target}</b></p><p><b>{title}</b><br />{body}</p><p>It cannot be taken back.</p><div className="modal-actions"><button className="button secondary" onClick={close}>Not yet</button>
      <button className="button" onClick={() => { close(); void post({ to, uid: who?.uid, once }, r => `Sent to ${people(r.students)}.`).then(ok => { if (ok) { setTitle(''); setBody(''); } void load(); }); }}>Send it</button></div></>);
  };

  return <div className="page"><Heading title="Notifications" text="Write a message to students’ browsers and phones. Only students who turned on notifications get it." />
    <form className="panel settings-card" onSubmit={e => { e.preventDefault(); check(); }}>
      <label className="form-label" htmlFor="m-title">Title</label><input className="form-input" id="m-title" required maxLength={60} value={title} onChange={e => setTitle(e.target.value)} />
      <label className="form-label" htmlFor="m-body">Message ({180 - body.length} letters left)</label><textarea className="form-input" id="m-body" rows={3} required maxLength={180} value={body} onChange={e => setBody(e.target.value)} />
      <label className="form-label" htmlFor="m-url">Page it opens</label><select className="form-input" id="m-url" value={url} onChange={e => setUrl(e.target.value)}>{PAGES.map(([p, n]) => <option key={p} value={p}>{n}</option>)}</select>
      <label className="form-label" htmlFor="m-to">Who gets it</label><select className="form-input" id="m-to" value={to} onChange={e => { setTo(e.target.value); setWho(null); }}><option value="all">Everyone ({data?.all ?? '…'})</option><option value="package">Students with a package ({data?.package ?? '…'})</option><option value="one">One student</option></select>
      {to === 'one' && (who ? <p className="push-to">To <b>{who.name}</b>, {who.email} <button type="button" className="text-button" onClick={() => setWho(null)}>Change</button></p> : <>
        <label className="form-label" htmlFor="m-find">Email or name</label><div className="desk-line"><input className="form-input" id="m-find" type="search" value={q} onChange={e => setQ(e.target.value)} onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); if (q.trim().length > 2) void find(); } }} /><button type="button" className="button secondary" disabled={busy || q.trim().length < 3} onClick={() => void find()}>Find</button></div>
        {found && (found.length ? <div className="row-actions push-found">{found.map(p => <button type="button" className="button secondary small" key={p.uid} onClick={() => setWho(p)}>{p.name} · {p.email}</button>)}</div> : <p>No account found.</p>)}</>)}
      {problem && <div className="notice problem" role="alert"><span>{problem}</span></div>}
      <div className="modal-actions"><button type="button" className="button secondary" disabled={busy || !title.trim() || !body.trim()} onClick={() => void post({ to: 'me' }, () => 'Test sent to your own devices.')}>Test on me</button><button className="button" disabled={busy || !data}>{busy ? 'Working…' : 'Send'}</button></div>
    </form>
    <div className="section-heading"><h2>Sent messages</h2></div>
    {!data ? <Wait error={error} load={load} /> : data.list.length ? <div className="panel">{data.list.map(m => <article className="desk-row" key={m.id}><div className="desk-main"><h3>{m.title}</h3><p>{m.body}</p><p>{m.to === 'one' ? m.name : m.to === 'package' ? 'Package students' : 'Everyone'} · by {m.by} · {time(m.at)}</p></div><div className="desk-side"><strong>{people(m.students)}</strong><small>{m.delivered === null ? 'Not finished' : `${m.delivered} device${m.delivered === 1 ? '' : 's'}`}</small></div></article>)}</div> : <div className="panel empty-state"><p>No messages sent yet.</p></div>}
  </div>;
}
