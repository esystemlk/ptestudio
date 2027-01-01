'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Heading, Icon, Pic } from '@/components/ui';
import { useStudio } from '@/components/studio';
import { poolsFor } from '@/lib/credits';
import { sections, tasks } from '@/lib/tasks';

export default function Practice() {
  const { credits, paid } = useStudio(), locked = (t: (typeof tasks)[number]) => t.ai && !poolsFor(credits, t).some(c => c.unlimited || c.paid > 0);
  const [skill, setSkill] = useState('all');
  const [q, setQ] = useState('');
  const list = tasks.filter(t => (skill === 'all' || t.section === skill) && `${t.name} ${t.section}`.toLowerCase().includes(q.trim().toLowerCase()));
  return <div className="page">
    <Heading title="Practice studio" text="Choose a question type to open its practice bank." />
    {!paid && <div className="notice"><Icon name="check" />{`${tasks.filter(t => !t.ai).length} question types are free, as often as you like. The ones marked “Package” need AI scoring.`}</div>}
    <div className="view-toolbar">
      <div className="segmented" role="group" aria-label="Filter practice by skill">{[{ id: 'all', name: 'All skills' }, ...sections].map(s => <button key={s.id} className={skill === s.id ? 'active' : ''} aria-pressed={skill === s.id} onClick={() => setSkill(s.id)}>{s.name}</button>)}</div>
      <label className="field-search"><Icon name="search" /><input type="search" placeholder="Find a question type" aria-label="Find a question type" value={q} onChange={e => setQ(e.target.value)} /></label>
    </div>
    {list.length ? <div className="task-grid stagger">{list.map(t => <Link className={`task-card ${t.section}`} key={t.id} href={`/practice/${t.id}`}>
      <span className={`skill-icon ${t.section}`}><Icon name={sections.find(s => s.id === t.section)!.icon} /></span><div><h3>{t.name}</h3><p>{sections.find(s => s.id === t.section)!.name}</p></div><span className="task-meta">{locked(t) ? 'Package' : t.ai ? 'AI feedback' : paid ? 'Auto checked' : 'Free'}</span></Link>)}</div>
      : <div className="panel empty-state"><Pic name="pip/empty" /><h3>No matching question types</h3><p>Try a different name or choose All skills.</p></div>}
  </div>;
}
