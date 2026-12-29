'use client';
import { useState } from 'react';
import Link from 'next/link';
import { ago, Empty, time, useDesk, Wait } from '@/components/admin/desk';
import { useStudio } from '@/components/studio';
import { Heading } from '@/components/ui';
import { studioApi } from '@/lib/api';

interface Problem { id: string; kind: string; site: string; where: string; message: string; count: number; first: number; last: number; fixedAt: number | null; cases: { at: number; uid: string | null; name: string; browser: string; detail: string }[] }
const KINDS: Record<string, string> = { ai: 'AI', marking: 'Mock marking', mock: 'Mock test', practice: 'Practice', page: 'Page', server: 'Server' };
export default function Errors() {
  const { toast } = useStudio(), { data, error, load } = useDesk<{ list: Problem[] }>('errors', 60), [fixed, setFixed] = useState(false), [kind, setKind] = useState('');
  const mark = (p: Problem) => studioApi('/api/admin/desk', { action: p.fixedAt ? 'reopen' : 'fixed', id: p.id }).then(() => { toast(p.fixedAt ? 'Open again.' : 'Marked as fixed.'); void load(); }, e => toast((e as Error).message));
  const list = data?.list.filter(p => !!p.fixedAt === fixed && (!kind || p.kind === kind));
  return <div className="page"><Heading title="Errors" text="What went wrong for students, newest first. A fixed error opens again by itself if it comes back." />
    {!list || error ? <Wait error={error} load={load} /> : <><div className="view-toolbar"><div className="segmented" role="group" aria-label="Show">{[false, true].map(f => <button key={String(f)} className={fixed === f ? 'active' : ''} aria-pressed={fixed === f} onClick={() => setFixed(f)}>{f ? 'Fixed' : 'Open'}</button>)}</div>
      <select className="form-input desk-pick" aria-label="Kind of error" value={kind} onChange={e => setKind(e.target.value)}><option value="">All kinds</option>{Object.entries(KINDS).map(([id, name]) => <option key={id} value={id}>{name}</option>)}</select></div>
      {list.length ? <div className="panel">{list.map(p => <article className="desk-row" key={p.id}><div className="desk-main"><h3>{p.message}</h3><p><span className="desk-state">{KINDS[p.kind] ?? p.kind}</span> {p.site} · {p.where}</p><p>{p.count} time{p.count === 1 ? '' : 's'} · last {ago(p.last, data!.now)}</p>
        <details><summary>Latest cases</summary><ul className="admin-log">{p.cases.map((c, i) => <li key={i}>{c.uid ? <Link href={`/admin/students/${c.uid}`}>{c.name}</Link> : 'Student not known'}{c.browser && ` · ${c.browser}`}{c.detail && ` · ${c.detail}`}<small>{time(c.at)}</small></li>)}</ul></details></div>
        <button className="button secondary small" onClick={() => void mark(p)}>{p.fixedAt ? 'Open again' : 'Mark as fixed'}</button></article>)}</div> : <Empty>{fixed ? 'Nothing marked as fixed yet.' : 'No open errors.'}</Empty>}</>}
  </div>;
}
