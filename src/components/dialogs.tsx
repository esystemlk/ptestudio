'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { doc, getDoc } from 'firebase/firestore';
import { db } from '@/firebase';
import { MAIN_SITE } from '@/lib/api';
import { creatures, DRAWN, faces, looks } from '@/lib/art';
import { badges, dayKey, level } from '@/lib/progress';
import { adminItem, extraItems, navItems, sections, taskKinds, tasks } from '@/lib/tasks';
import { useStudio } from './studio';
import { Award, Bird, Icon, Pic, Portrait } from './ui';

export function Achievements() {
  const { pte } = useStudio(), list = badges(pte, taskKinds);
  return <>
    <Pic name="pip/level" /><div className="level"><Award n={6} /> Level {level(pte)} · {pte.xp ?? 0} XP</div>
    <p>Earn 10 XP per new question each day and 20 extra for each daily mission. Every 100 XP earns a level.</p>
    <p><b>{list.filter(b => b.won).length} of {list.length} badges earned.</b> Tap a badge to start its task.</p>
    {list.map(b => (
      <Link className={`ribbon ${b.won ? 'won' : ''}`} href={b.href} key={b.name}><Award n={b.art} /><div><b>{b.name}</b><br />{b.how}{!b.won && <progress max={b.goal} value={b.have} aria-label={`${b.name} progress`} />}</div><small>{b.won ? 'Earned' : `${b.have}/${b.goal}`}</small></Link>
    ))}
  </>;
}

const NEW = looks.length, ORDER = [-1, NEW, ...looks.keys()];
export function Characters() {
  const { pte, save, close, toast } = useStudio();
  const [look, setLook] = useState(-1);
  return <>
    <p>{DRAWN + faces.length} characters. Pick one to save it to your account.</p>
    <div className="looks">{['All', 'New', ...looks].map((name, i) => <button key={name} aria-pressed={look === ORDER[i]} onClick={() => setLook(ORDER[i])}>{name}</button>)}</div>
    <div className="portraits">{[...faces.map((_, i) => DRAWN + i), ...Array(DRAWN).keys()].map(i => (look < 0 || (i >= DRAWN ? NEW : Math.floor(i / 20)) === look) && (
      <button key={i} aria-label={faces[i - DRAWN] ?? `${looks[Math.floor(i / 20)]} ${creatures[i % 20]}`} aria-pressed={i === (pte.avatar ?? 0)}
        onClick={async () => { if (await save({}, { avatar: i })) { close(); toast('Your character is saved.'); } }}><Portrait n={i} /></button>
    ))}</div>
  </>;
}

export function PickSession() {
  return <><p>Pick a session with Pip. Times are estimates.</p>{[['5 min', 'Read Aloud', 'read-aloud'], ['10 min', 'Re-order Paragraphs', 'reorder-paragraphs'], ['15 min', 'Write from Dictation', 'write-from-dictation'], ['20 min', 'Write Essay', 'write-essay']].map(([time, title, id]) => (
    <Link className="courseChoice" key={id} href={`/practice/${id}`}><b>{time}</b>{title} →</Link>
  ))}</>;
}

export function Search() {
  const [q, setQ] = useState('');
  const input = useRef<HTMLInputElement>(null);
  useEffect(() => input.current?.focus(), []);
  const found = [
    ...tasks.map(t => ({ name: t.name, sub: `${sections.find(s => s.id === t.section)!.name} practice`, section: t.section as string, icon: sections.find(s => s.id === t.section)!.icon, href: `/practice/${t.id}` })),
    ...[...navItems, ...extraItems].map(n => ({ name: n.name, sub: 'Your workspace', section: 'speaking', icon: n.icon, href: n.href })),
  ].filter(e => `${e.name} ${e.sub}`.toLowerCase().includes(q.trim().toLowerCase()));
  return <>
    <label className="field-search"><Icon name="search" /><input ref={input} type="search" value={q} onChange={e => setQ(e.target.value)} placeholder="Try Read Aloud, mocks, essay…" aria-label="Search PTE Studio" /></label>
    <div className="search-results">{found.length ? found.map(e => (
      <Link className="search-result" key={e.href} href={e.href}><span className={`skill-icon ${e.section}`}><Icon name={e.icon} /></span><span><strong>{e.name}</strong><small>{e.sub}</small></span></Link>
    )) : <div className="empty-search">No matches. Try a question type or a skill name.</div>}</div>
  </>;
}

export function More() {
  const { staff } = useStudio();
  return <div className="more-grid">{[...navItems, ...extraItems, ...(staff ? [adminItem] : [])].filter(n => !['home', 'practice', 'mocks', 'progress'].includes(n.id)).map(n => (
    <Link className="more-item" key={n.id} href={n.href}><Icon name={n.icon} />{n.name}</Link>
  ))}</div>;
}

/** News staff send from smartlabs.lk > Admin > Mobile App. */
export function News() {
  const [items, setItems] = useState<{ id: string; title: string; body: string; at?: number }[] | null>(null);
  useEffect(() => { getDoc(doc(db, 'site_settings', 'mobile_app')).then(s => setItems(s.data()?.recent ?? []), () => setItems([])); }, []);
  if (!items) return <p role="status">Loading…</p>;
  if (!items.length) return <p>You’re all caught up.</p>;
  return <>{items.slice(0, 10).map(n => <article className="news" key={n.id}><b>{n.title}</b><p>{n.body}</p>{typeof n.at === 'number' && <small>{new Date(n.at).toLocaleDateString()}</small>}</article>)}</>;
}

/** Fees live on smartlabs.lk only, so they can never be out of date here. */
export function Courses() {
  const list = [['Boostify', '28 hrs · Techniques', 'boostify', 2], ['Boostify Plus', '30 hrs · Guided feedback', 'boostify_plus', 3], ['Boostify Pro', '30 hrs · Personal corrections', 'hybrid_boostify_pro', 5], ['Boostify Night', '20 hrs · Evening study', 'boostify_night', 6], ['Physical Mastery', '36 hrs · In class + online', 'physical_mastery', 1]] as const;
  return <><p>See the fee and register on smartlabs.lk.</p>{list.map(([name, sub, id, art]) => (
    <a className="courseChoice" key={id} href={`${MAIN_SITE}/pte-registration?package=${id}`} target="_blank" rel="noreferrer"><Award n={art} /><strong>{name}<small>{sub}</small></strong><span>View fee ›</span></a>
  ))}</>;
}

export function Onboarding() {
  const { save, close, exam } = useStudio();
  const [step, setStep] = useState(0);
  const [a, setA] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const steps: [string, string[]][] = [
    ['What’s your target score?', ['65', '79', '90']], ['When is your exam?', []],
    ['Which skill needs more practice?', sections.map(s => s.name)], ['How much time do you have each day?', ['10 minutes', '20 minutes', '30 minutes']],
  ];
  const pick = (v: string) => { setA([...a.slice(0, step), v]); setStep(step + 1); };
  const finish = async () => {
    setBusy(true);
    const ok = await save({ targetScore: Number(a[0]), examDate: a[1] || null }, { weak: sections.find(s => s.name === a[2])!.id, goal: parseInt(a[3]) });
    if (ok) close(); else setBusy(false);
  };
  return <div className="setup"><Bird n={step % 4} /><small>STEP {step + 1} OF 5</small>
    <h3>{step < 4 ? steps[step][0] : 'Your daily plan'}</h3>
    {step === 1 ? <form className="setup" onSubmit={e => { e.preventDefault(); pick(String(new FormData(e.currentTarget).get('date'))); }}>
      <input className="form-input" name="date" aria-label="Exam date" type="date" min={dayKey()} required defaultValue={a[1] || (exam >= dayKey() ? exam : '')} /><button className="button">Continue</button>
      <button type="button" className="text-button" onClick={() => pick('')}>I haven’t booked yet</button></form>
      : step < 4 ? steps[step][1].map(v => <button className="button secondary" key={v} onClick={() => pick(v)}>{v}</button>)
        : <><p>Start with {a[2].toLowerCase()} for {a[3]} a day. Aim for {a[0]}{a[1] ? ` by ${a[1]}` : ''}.</p><button className="button" disabled={busy} onClick={finish}>{busy ? 'Saving…' : 'Open my studio'}</button></>}
    {step > 0 && <button className="text-button" onClick={() => setStep(step - 1)}>Back</button>}
  </div>;
}
