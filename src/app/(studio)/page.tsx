'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Achievements, Courses, PickSession } from '@/components/dialogs';
import { LeoHome } from '@/components/leo';
import { PushCard } from '@/components/push';
import { useStudio } from '@/components/studio';
import { Award, Bird, Icon, Pic } from '@/components/ui';
import { api } from '@/lib/api';
import { PARTS } from '@/lib/training';
import { countDone, currentStreak, dayKey, level, missions } from '@/lib/progress';
import { sections, tasks } from '@/lib/tasks';

const PICKS = [
  { id: 'read-aloud', min: 5, title: 'Warm up your voice', tip: 'Read a passage aloud. Listen back for pauses.' },
  { id: 'write-essay', min: 20, title: 'Draft an essay', tip: 'Plan two points before you start writing.' },
  { id: 'reorder-paragraphs', min: 10, title: 'Connect the ideas', tip: 'Put the sentences in a logical order.' },
  { id: 'write-from-dictation', min: 15, title: 'Catch every word', tip: 'Hear a sentence and write down what you heard.' },
];
const LATER = 'pte-studio-later';
type History = { history: { createdAt: number; results: { overall?: number } | null }[] };

export default function Overview() {
  const { name, pte, target, open, toast, user } = useStudio();
  const [later, setLater] = useState(0);
  const [score, setScore] = useState<number | null | 'loading' | 'error'>('loading');

  useEffect(() => setLater(Number(localStorage.getItem(LATER)) || 0), []);
  useEffect(() => {
    if (later <= Date.now()) return;
    const t = setTimeout(() => { setLater(0); toast('Pip’s practice session is ready.'); }, later - Date.now());
    return () => clearTimeout(t);
  }, [later, toast]);
  // Latest marked full mock, from the same records smartlabs.lk shows.
  useEffect(() => {
    let live = true;
    Promise.all([1, 2, 3].map(n => api<History>(`/api/full-mock?mock=${n}`))).then(
      r => { if (live) setScore(r.flatMap(x => x.history).filter(h => h.results?.overall).sort((a, b) => b.createdAt - a.createdAt)[0]?.results?.overall ?? null); },
      () => { if (live) setScore('error'); });
    return () => { live = false; };
  }, [user]);

  const h = new Date().getHours(), part = h < 5 ? 3 : h < 12 ? 0 : h < 17 ? 1 : h < 21 ? 2 : 3;
  const today = dayKey(), doneToday = (id: string) => (pte.days?.[today] ?? []).filter(k => tasks.some(t => t.section === id && k.startsWith(t.id + ':'))).length;
  // Least practised skill today; the student's weaker skill wins a tie.
  const pick = PICKS[sections.map((s, n) => ({ n, done: doneToday(s.id), weak: s.id === pte.weak ? 0 : 1 })).sort((a, b) => a.done - b.done || a.weak - b.weak || a.n - b.n)[0].n];
  const waiting = later > Date.now(), offset = (new Date().getDay() + 6) % 7, marked = typeof score === 'number';
  const awards = () => open('Your achievements', <Achievements />);
  const remind = () => { const v = waiting ? 0 : Date.now() + 900000; localStorage.setItem(LATER, String(v)); setLater(v); if (v) toast('Pip will remind you in this open tab.'); };

  return <div className="page popHome">
    <div className="hello"><h1>{['Good morning', 'Good afternoon', 'Good evening', 'Hi'][part]}, {name.split(' ')[0]}!</h1><button className="level" onClick={awards}><Award n={6} /> Level {level(pte)} · {pte.xp ?? 0} XP</button></div>
    <PushCard />
    <div className="lead">
      <section className="pick"><div className="copy"><small>{waiting ? 'YOUR STUDY PLAN' : 'PIP’S PICK'} · {pick.min} MIN</small><h2>{pick.title}<em>.</em></h2><p>{pick.tip}</p>
        <div className="rowBtns"><Link className="button" href={waiting ? '/practice' : `/practice/${pick.id}`}>{waiting ? 'Explore tasks' : 'Start practice →'}</Link><button className="text-button" onClick={() => open('How much time do you have?', <PickSession />)}>Change session</button></div>
        <button className="later" onClick={remind}>{waiting ? 'Show recommendation' : 'Remind me in 15 min'}</button></div><div className={`scene p${part}`} role="img" aria-label="Pip studying" /></section>
      <Link className="targetCard" href={marked ? '/progress' : '/mocks'}><b>Target score ↗</b>
        <div className="dial" style={{ '--pct': `${marked ? Math.min(100, score * 100 / target) : 0}%` } as React.CSSProperties}><div><strong>{marked ? score : target}</strong>{marked && <span> / {target}</span>}</div></div>
        <b>{marked ? (target > score ? `${target - score} points to go` : 'Target reached') : score === null ? 'No mock score yet' : score === 'loading' ? 'Checking…' : 'Score unavailable'}</b>
        <small>{marked ? 'Latest full mock' : score === 'error' ? 'We couldn’t load your mocks' : 'Take a full mock to compare'}</small></Link>
    </div>
    <LeoHome />
    <div className="hello"><h2>Practise by skill</h2><Link className="text-button" href="/practice">All {tasks.length} tasks →</Link></div>
    <div className="shelves">{sections.map((s, n) => <button key={s.id} onClick={() => open(`${s.name} practice`, <SkillTasks id={s.id} />)}><Bird n={n} /><b>{s.name} <i>↗</i></b><span>{tasks.filter(t => t.section === s.id).length} task types</span></button>)}</div>
    <div className="hello"><h2>Train a skill</h2><Link className="text-button" href="/training">All training ↗</Link></div>
    <div className="team">{PARTS.map(p => <Link key={p.id} className={p.who} href={`/training#${p.id}`}><Pic name={`team/${p.who}-hello`} /><b>{p.name}</b><span>{p.line}</span></Link>)}
      <Link className="daily" href="/training#daily"><Pic name="pip/plan" /><b>Daily 10</b><span>Ten short questions. Pip picks them for you.</span></Link></div>
    <div className="lower">
      <section><div className="hello"><h2>Daily missions</h2><small>+20 XP each</small></div>
        {missions.map(m => { const n = Math.min(m.goal, countDone(pte, m.id, today)); return <Link className="mission" key={m.id} href={`/practice/${m.id}`}><Award n={m.art} /><b>{m.title}</b><progress max={m.goal} value={n} aria-label={`${m.title} progress`} />{n}/{m.goal}</Link>; })}</section>
      <section><div className="hello"><h2><Award n={0} /> {currentStreak(pte)} day streak</h2><button className="text-button" onClick={awards}>Badges ↗</button></div>
        <div className="week">{['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((d, n) => <div key={n} className={n === offset ? 'now' : ''}>{d}<span>{pte.days?.[dayKey(n - offset)] ? <Award n={0} /> : n === offset ? <Award n={6} /> : Number(dayKey(n - offset).slice(8))}</span></div>)}</div>
        {!!pte.days?.[today]?.length && <div className="says"><Pic name="pip/streak" /><b>Today is done. Your streak is safe.</b></div>}
        <button className="badges" onClick={awards}>{[1, 2, 3, 4, 5].map(n => <Award key={n} n={n} />)}<b>View all</b></button></section>
    </div>
    <div className="quick"><Link className="button secondary" href="/practice/write-essay"><Icon name="pen" /> Essays</Link><Link className="button secondary" href="/mocks"><Icon name="mock" /> Full mock</Link><button className="button secondary" onClick={() => open('Choose a PTE course', <Courses />)}>View course fees</button></div>
  </div>;
}

function SkillTasks({ id }: { id: string }) {
  return <div className="search-results">{tasks.filter(t => t.section === id).map(t => <Link className="search-result" key={t.id} href={`/practice/${t.id}`}><span className={`skill-icon ${id}`}><Icon name={sections.find(s => s.id === id)!.icon} /></span><span><strong>{t.name}</strong><small>{t.ai ? 'AI feedback' : 'Auto checked'}</small></span></Link>)}</div>;
}
