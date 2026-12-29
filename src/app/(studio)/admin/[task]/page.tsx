'use client';
import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { Bulk } from '@/components/admin/bulk';
import { QuestionForm } from '@/components/admin/form';
import { Preview } from '@/components/admin/preview';
import { useStudio } from '@/components/studio';
import { Icon } from '@/components/ui';
import { studioApi } from '@/lib/api';
import { sameKey, toMarks, type BankQuestion, type BankRow, type Status } from '@/lib/bank';
import { forget } from '@/lib/questions';
import { findTask, type Task } from '@/lib/tasks';

const TABS: [Status, string][] = [['draft', 'Drafts'], ['live', 'Live'], ['hidden', 'Hidden']], PAGE = 50, MOST = 200;
const textOf = (t: Task, q: BankQuestion) => (t.id === 'describe-image' ? q.describe || q.title || 'Image' : q.blanks || q.correctWords || q.incorrectWords ? toMarks(t, q) : q.topic ?? q.situation ?? q.question ?? q.text ?? q.passage ?? (typeof q.transcript === 'string' ? q.transcript : undefined) ?? q.audioText ?? q.audioTextStart ?? q.paragraphs?.join(' ') ?? '');

function Questions({ task }: { task: Task }) {
  const { open, close, toast } = useStudio();
  const [rows, setRows] = useState<BankRow[] | null>(null), [error, setError] = useState(''), [tab, setTab] = useState<Status>('draft'), [view, setView] = useState<'list' | 'new' | 'bulk' | BankRow>('list');
  const [picked, setPicked] = useState<string[]>([]), [search, setSearch] = useState(''), [max, setMax] = useState(PAGE), [busy, setBusy] = useState(false);
  const load = useCallback(async (first = false) => { setError(''); setPicked([]); try { const r = (await studioApi<{ rows: BankRow[] }>(`/api/admin/questions?type=${task.id}`)).rows; setRows(r); if (first && !r.some(x => x.status === 'draft')) setTab('live'); } catch (e) { setError((e as Error).message); } }, [task.id]);
  useEffect(() => { void load(true); }, [load]);
  const back = (to?: Status) => { setView('list'); if (to) setTab(to); forget(task.type); void load(); };
  const act = async (action: 'publish' | 'delete' | 'hide' | 'show') => {
    close(); setBusy(true);
    try { const { done } = await studioApi<{ done: number }>('/api/admin/questions', { action, ids: picked }); toast(`${done} question${done === 1 ? '' : 's'} ${{ publish: 'published', delete: 'deleted', hide: 'hidden', show: 'live again' }[action]}.`); forget(task.type); }
    catch (e) { toast((e as Error).message); } finally { setBusy(false); void load(); }
  };
  const ask = (action: Parameters<typeof act>[0], title: string, text: string, yes: string) => open(title, <><p>{text}</p><div className="modal-actions"><button className="button secondary" onClick={close}>Not now</button><button className="button" onClick={() => void act(action)}>{yes}</button></div></>);

  if (view === 'new') return <QuestionForm task={task} onDone={() => back('draft')} onCancel={() => setView('list')} />;
  if (view === 'bulk') return <Bulk task={task} onDone={() => back('draft')} onCancel={() => setView('list')} />;
  if (view !== 'list') return <QuestionForm key={view.id} task={task} row={view} onDone={() => back()} onCancel={() => setView('list')} />;
  if (error) return <div className="notice problem" role="alert"><span>{error}</span><button className="button small" onClick={() => void load()}>Try again</button></div>;
  if (!rows) return <div className="panel empty-state" role="status"><p>Loading questions…</p></div>;
  const list = rows.filter(r => r.status === tab && `${r.q.title} ${sameKey(r.q)}`.toLowerCase().includes(search.trim().toLowerCase())), shown = list.slice(0, max), n = picked.length, it = n === 1 ? 'This question' : `These ${n} questions`;
  return <><div className="view-toolbar"><div className="segmented" role="group" aria-label="Show">{TABS.map(([id, name]) => <button key={id} className={tab === id ? 'active' : ''} aria-pressed={tab === id} onClick={() => { setTab(id); setPicked([]); setMax(PAGE); }}>{name} ({rows.filter(r => r.status === id).length})</button>)}</div>
      <label className="field-search"><Icon name="search" /><input type="search" placeholder="Search questions…" aria-label="Search questions" value={search} onChange={e => { setSearch(e.target.value); setPicked([]); setMax(PAGE); }} /></label></div>
    <div className="panel">
      <div className="admin-bar"><label><input type="checkbox" checked={!!n && n === Math.min(shown.length, MOST)} disabled={!shown.length} onChange={e => setPicked(e.target.checked ? shown.slice(0, MOST).map(r => r.id) : [])} /> {n ? `${n} chosen` : 'Choose all shown'}</label>
        <div className="row-actions">{tab === 'draft' ? <><button className="button secondary small" disabled={!n || busy} onClick={() => ask('delete', `Delete ${n} draft${n === 1 ? '' : 's'}?`, 'This cannot be undone.', 'Delete')}>Delete</button><button className="button small" disabled={!n || busy} onClick={() => ask('publish', `Publish ${n} question${n === 1 ? '' : 's'}?`, `${it} will show at once in the Studio, on smartlabs.lk and in the mobile app.`, 'Publish')}>Publish</button></>
          : tab === 'live' ? <button className="button secondary small" disabled={!n || busy} onClick={() => ask('hide', `Hide ${n} question${n === 1 ? '' : 's'}?`, `${it} will no longer show in question lists in the Studio, on smartlabs.lk and in the mobile app. You can show ${n === 1 ? 'it' : 'them'} again later.`, 'Hide')}>Hide</button>
            : <button className="button small" disabled={!n || busy} onClick={() => void act('show')}>Show again</button>}</div></div>
      {shown.map(r => <div className="admin-row" key={r.id}><input type="checkbox" aria-label={`Choose: ${textOf(task, r.q).slice(0, 60)}`} checked={picked.includes(r.id)} disabled={n >= MOST && !picked.includes(r.id)} onChange={e => setPicked(e.target.checked ? [...picked, r.id] : picked.filter(x => x !== r.id))} />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {r.q.imageUrl && <img src={r.q.imageUrl} alt="" loading="lazy" />}
        <div><p>{textOf(task, r.q)}</p><small>{[r.q.title, r.q.prediction && !r.q.title?.startsWith('Prediction') && 'Prediction', r.q.audioUrl && 'Has a recording', r.createdAt && new Date(r.createdAt).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' }), r.by].filter(Boolean).join(' · ')}</small></div>
        <div className="row-actions"><button className="button secondary small" onClick={() => open(task.name, <Preview task={task} q={r.q} />)}>Preview</button><button className="button secondary small" onClick={() => { setView(r); scrollTo(0, 0); }}>Edit</button></div></div>)}
      {!list.length && <div className="empty-state"><h3>{search ? 'Nothing matches your search' : { draft: 'No drafts are waiting', live: 'No live questions yet', hidden: 'No hidden questions' }[tab]}</h3><p>{search ? 'Try another word.' : tab === 'draft' ? 'Add a question, or upload many at once.' : ''}</p></div>}
      {list.length > max && <div className="empty-state"><button className="button secondary small" onClick={() => setMax(max + PAGE)}>Show more ({list.length - max} left)</button></div>}
    </div>
    <div className="admin-add"><button className="button" onClick={() => setView('new')}>Add a question</button><button className="button secondary" onClick={() => setView('bulk')}>Upload many</button></div></>;
}

export default function AdminTask() {
  const task = findTask(String(useParams().task));
  return <div className={`page admin-page ${task?.section ?? ''}`}><Link className="back-button" href="/admin/questions"><Icon name="back" />All question types</Link>
    {task ? <><div className="page-heading"><div><h1>{task.name}</h1><p>New questions are drafts until you publish them.</p></div></div><Questions task={task} /></> : <div className="panel empty-state"><h3>Unknown question type</h3></div>}</div>;
}
