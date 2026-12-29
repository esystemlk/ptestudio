'use client';
import { useState } from 'react';
import Link from 'next/link';
import { accessText, ago, day, Empty, Find, has, useDesk, Wait, type Access } from '@/components/admin/desk';
import { Heading } from '@/components/ui';

interface Row extends Access { uid: string; name: string; email: string; target: number | null; exam: number; seen: number; done: number; mocks: number; first: number | null; latest: number | null }
export default function Students() {
  const { data, error, load } = useDesk<{ list: Row[] }>('students'), [q, setQ] = useState(''), [show, setShow] = useState('');
  const on = (r: Row) => !r.staff && !!(r.ai || r.mock || r.aiCredits || r.mockCredits);
  const list = data?.list.filter(r => has(`${r.name} ${r.email}`, q) && (!show || (show === 'team' ? r.staff : !r.staff && (show === 'on') === on(r))));
  return <div className="page"><Heading title="Paid students" text="Everyone who has bought PTE practice, or has a package or credits now." />
    {!list || error ? <Wait error={error} load={load} /> : <><div className="view-toolbar"><div className="segmented" role="group" aria-label="Show">{[['', 'All'], ['on', 'Has access now'], ['off', 'Ended'], ['team', 'Team']].map(([id, name]) => <button key={id} className={show === id ? 'active' : ''} aria-pressed={show === id} onClick={() => setShow(id)}>{name}</button>)}</div><Find label="Search students…" value={q} onChange={setQ} /></div>
      {list.length ? <div className="panel">{list.map(r => <article className="desk-row" key={r.uid}><div className="desk-main"><h3><Link href={`/admin/students/${r.uid}`}>{r.name}</Link></h3>{r.email && <p>{r.email}</p>}<p>{accessText(r)}</p><p>Last visit {ago(r.seen, data!.now)} · {r.done} questions practised{r.exam ? ` · exam ${day(r.exam)}` : ''}</p></div>
        <div className="desk-scores"><span>First mock<b>{r.first ?? '–'}</b></span><span>Latest<b>{r.latest ?? '–'}</b></span><span className="all">Change<b>{r.mocks > 1 ? `${r.latest! > r.first! ? '+' : ''}${r.latest! - r.first!}` : '–'}</b></span><span>Target<b>{r.target ?? '–'}</b></span></div></article>)}</div> : <Empty>No students here.</Empty>}</>}
  </div>;
}
