'use client';
import { useState } from 'react';
import Link from 'next/link';
import { isPrediction, label, useQuestions } from '@/lib/questions';
import { sections, type Task } from '@/lib/tasks';
import { useStudio } from '../studio';
import { Icon, Pic } from '../ui';

const SIZE = 10;
export const questionHref = (t: Task, id: string) => `/practice/${t.id}/${encodeURIComponent(id)}`;

export function useSaved() {
  const { pte, save, toast } = useStudio();
  const saved = pte.saved ?? [];
  return { saved, toggle: async (key: string) => { const on = saved.includes(key); if (await save({}, { saved: on ? saved.filter(k => k !== key) : [...saved, key] })) toast(on ? 'Question removed from saved.' : 'Saved to My library.'); } };
}

export function Bank({ task }: { task: Task }) {
  const { pte } = useStudio();
  const { list, error, reload } = useQuestions(task.type);
  const { saved, toggle } = useSaved();
  const [filter, setFilter] = useState('all'), [search, setSearch] = useState(''), [page, setPage] = useState(1);
  const section = sections.find(s => s.id === task.section)!;
  const all = (list ?? []).map((q, i) => ({ q, n: i + 1, key: `${task.id}:${q.id}`, name: label(task, q, i + 1), score: pte.scores?.[`${task.id}:${q.id}`] }));
  const rows = all.filter(r => (filter === 'all' || (filter === 'new' && r.score === undefined) || (filter === 'practised' && r.score !== undefined) || (filter === 'saved' && saved.includes(r.key)) || (filter === 'predictions' && isPrediction(r.q)))
    && `${r.name} ${r.n}`.toLowerCase().includes(search.trim().toLowerCase()));
  const pages = Math.max(1, Math.ceil(rows.length / SIZE)), now = Math.min(page, pages), start = (now - 1) * SIZE;
  const filters = [['all', 'All questions'], ...(all.some(r => isPrediction(r.q)) ? [['predictions', 'Predictions']] : []), ['new', 'Not tried'], ['practised', 'Practised'], ['saved', 'Saved']];

  return <div className={`page ${task.section}`}>
    <Link className="back-button" href="/practice"><Icon name="back" />All practice</Link>
    <div className="bank-header"><span className={`skill-icon ${task.section}`}><Icon name={section.icon} /></span><div><h1>{task.name}</h1><p>{section.name} · {task.ai ? 'AI feedback' : 'Auto checked'}{list ? ` · ${list.length} question${list.length === 1 ? '' : 's'}` : ''}</p></div></div>
    <div className="view-toolbar"><div className="segmented" role="group" aria-label="Filter questions">{filters.map(([id, name]) => <button key={id} className={filter === id ? 'active' : ''} aria-pressed={filter === id} onClick={() => { setFilter(id); setPage(1); }}>{name}</button>)}</div>
      <label className="field-search"><Icon name="search" /><input type="search" placeholder="Search questions…" aria-label="Search questions" value={search} onChange={e => { setSearch(e.target.value); setPage(1); }} /></label></div>
    <div className="panel question-list">
      {error ? <div className="empty-state" role="alert"><h3>The questions did not load</h3><p>{error}</p><button className="button small" onClick={reload}>Try again</button></div>
        : !list ? <div className="empty-state" role="status"><p>Loading questions…</p></div> : <>
          <div className="list-labels" aria-hidden="true"><span /><span>Question</span><span>Status</span><span>Latest score</span><span /></div>
          {rows.slice(start, start + SIZE).map(r => { const on = saved.includes(r.key); return <div className="question-row" key={r.key}>
            <button className={`bookmark-button ${on ? 'saved' : ''}`} aria-pressed={on} aria-label={`Save ${r.name}`} onClick={() => void toggle(r.key)}><Icon name="bookmark" /></button>
            <Link className="question-name" href={questionHref(task, r.q.id)}><strong>{r.name}</strong><small>#{String(r.n).padStart(3, '0')}{isPrediction(r.q) ? ` · ${r.q.title?.startsWith('Prediction') && r.q.title !== r.name ? r.q.title : 'Prediction'}` : ''}{r.score !== undefined ? ` · Practised, ${r.score}/90` : ''}</small></Link>
            <span className={`status-pill ${r.score !== undefined ? 'done' : ''}`}>{r.score !== undefined ? 'Practised' : 'Not tried'}</span><span className="question-score muted">{r.score !== undefined ? `${r.score}/90` : '—'}</span>
            <Link className="button small secondary" href={questionHref(task, r.q.id)} aria-label={`Practise ${r.name}`}>Practise</Link></div>; })}
          {!rows.length && <div className="empty-state"><Pic name="pip/empty" /><h3>No questions here yet</h3><p>Save a question using its bookmark, or try another filter.</p></div>}
          <div className="list-footer"><span>{rows.length ? `${start + 1}–${Math.min(start + SIZE, rows.length)} of ${rows.length}` : '0'} questions</span>
            {pages > 1 && <nav className="pagination" aria-label="Question pages">{Array.from({ length: pages }, (_, i) => i + 1).filter(p => p === 1 || p === pages || Math.abs(p - now) < 2).map(p => <button key={p} className={p === now ? 'active' : ''} aria-label={`Page ${p}`} aria-current={p === now ? 'page' : undefined} onClick={() => setPage(p)}>{p}</button>)}</nav>}</div></>}
    </div>
  </div>;
}
