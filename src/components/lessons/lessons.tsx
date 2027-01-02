'use client';
// The English lessons: the map, a lesson with 7 steps, and the result. No AI. PTE Studio and smartlabs.lk have the same files in this folder.
import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { score90 } from '@/lib/grammar';
import { firstTry, lessonDone, LESSONS, NEW, stepDone, type Lesson, type Work } from '@/lib/lessons';
import { Confetti } from '../grammar/grammar';
import { Bank, StepView } from './steps';
import '../grammar/grammar.css';
import '../training/training.css';
import './lessons.css';

interface Props { uid: string; /** Best score of each finished lesson, 0 to 90. */ best: Record<string, number>; onDone: (id: string, score: number) => void; practiceHref: (task: string) => string }
type Store = Record<string, Work>;
const Pic = ({ name }: { name: string }) => <img className="tr-pic" src={`/studio/${name}.webp`} alt="" />; // eslint-disable-line @next/next/no-img-element

export function Lessons({ uid, best, onDone, practiceHref }: Props) {
  // The step is in the address (#2-3 = lesson 2, step 3), so the phone's Back button works.
  const [id, setId] = useState(''), [store, setStore] = useState<Store>({}), latest = useRef(store), key = `lessons-${uid}`;
  useEffect(() => { const read = () => { setId(location.hash.slice(1)); scrollTo(0, 0); }; read(); addEventListener('hashchange', read); return () => removeEventListener('hashchange', read); }, []);
  useEffect(() => { try { latest.current = JSON.parse(localStorage.getItem(key) ?? '{}'); } catch { latest.current = {}; } setStore(latest.current); }, [key]);
  const [n, step] = id.split('-'), lesson = LESSONS.find(l => String(l.id) === n), work = (l: Lesson): Work => ({ ...NEW, ...store[l.id] });
  // shortcut: answers stay in this browser, save them to the account when students use a second device
  const change = (l: Lesson, make: (w: Work) => Partial<Work>) => { const old = { ...NEW, ...latest.current[l.id] }; latest.current = { ...latest.current, [l.id]: { ...old, ...make(old) } }; setStore(latest.current); try { localStorage.setItem(key, JSON.stringify(latest.current)); } catch { /* storage is off or full: kept until the page closes */ } };
  if (!lesson) return <div className="gm tr ls"><Map best={best} work={work} /></div>;
  const at = Math.min(7, Math.max(1, Number(step) || 1)) - 1;
  return <div className="gm tr ls">{step === 'end' ? <End key={id} lesson={lesson} work={work(lesson)} onDone={onDone} onAgain={() => { change(lesson, () => NEW); location.hash = `${lesson.id}-1`; }} practiceHref={practiceHref} />
    : <Player key={id} lesson={lesson} at={at} work={work(lesson)} change={make => change(lesson, make)} />}</div>;
}

function Map({ best, work }: { best: Props['best']; work: (l: Lesson) => Work }) {
  const open = (l: Lesson) => `#${l.id}-${Math.max(0, l.steps.findIndex(s => !stepDone(s, work(l)))) + 1}`, won = (l: Lesson) => best[l.id] !== undefined || lessonDone(l, work(l)), next = LESSONS.find(l => !won(l));
  const begun = next && next.steps.some(s => stepDone(s, work(next)));
  return <><header className="gm-hero tr-hero"><div><h1>English <em>lessons</em></h1><p>Build your English from one sentence to one smooth minute of speech. Seven lessons, made by our lecturers. Free.</p><div className="gm-start"><a className="gm-go" href={next ? open(next) : '#1-1'}>{!next ? 'Read lesson 1 again' : `${begun ? 'Continue' : 'Start'} lesson ${next.id}`}</a></div></div><Pic name={next ? 'pip/plan' : 'pip/finished'} /></header>
    <ol className="tr-map ls-map">{LESSONS.map(l => { const done = l.steps.filter(s => stepDone(s, work(l))).length; return <li key={l.id}><a href={open(l)} style={{ background: l.colour }}><Pic name={`team/${l.who}-${won(l) ? 'right' : 'hello'}`} /><small>Lesson {l.id}</small><strong>{l.name}</strong><span>{l.line}</span><b>{won(l) ? 'Finished' : done ? `${done} of 7 steps done` : '7 steps'}</b></a></li>; })}</ol></>;
}

function Player({ lesson, at, work, change }: { lesson: Lesson; at: number; work: Work; change: (make: (w: Work) => Partial<Work>) => void }) {
  const s = lesson.steps[at], top = useRef<HTMLHeadingElement>(null), last = at === 6;
  useEffect(() => { top.current?.focus({ preventScroll: true }); }, []);
  const next = () => { if (s.kind === 'intro') change(w => ({ tick: { ...w.tick, [`${s.id}-0`]: true } })); location.hash = `${lesson.id}-${last ? 'end' : at + 2}`; };
  return <><a className="gm-back" href="#">← All lessons</a>
    <nav className="ls-steps" aria-label={`Steps of lesson ${lesson.id}`}>{lesson.steps.map((x, i) => { const ok = stepDone(x, work); return <a key={x.id} href={`#${lesson.id}-${i + 1}`} className={ok ? 'ok' : ''} aria-current={i === at ? 'step' : undefined} aria-label={`Step ${i + 1}: ${x.name}${ok ? ', done' : ''}`}><i>{ok ? '✓' : i + 1}</i><span>{x.name}</span></a>; })}</nav>
    <header className="ls-head" style={{ background: lesson.colour }}><div><p>Lesson {lesson.id} · {lesson.name}</p><h1 ref={top} tabIndex={-1}>{s.name}</h1></div><Pic name={`team/${lesson.who}-work`} /></header>
    <StepView s={s} w={work} change={change} /> {lesson.id === 6 && <Bank />}
    <footer className="ls-foot">{at > 0 && <a className="gm-soft" href={`#${lesson.id}-${at}`}>Back</a>}<button className="gm-go" onClick={next}>{last ? 'Finish' : 'Next step'}</button></footer></>;
}

function End({ lesson, work, onDone, onAgain, practiceHref }: { lesson: Lesson; work: Work; onDone: Props['onDone']; onAgain: () => void; practiceHref: Props['practiceHref'] }) {
  const open = lesson.steps.filter(s => !stepDone(s, work)), won = !open.length, { good, of } = firstTry(lesson, work), next = LESSONS.find(l => l.id === lesson.id + 1), told = useRef(false);
  useEffect(() => { if (won && !told.current) { told.current = true; onDone(String(lesson.id), score90(good, of)); } }, [won, lesson.id, good, of, onDone]);
  return <><a className="gm-back" href="#">← All lessons</a><section className="gm-stage end" role="status">{won && <Confetti n={60} />}<Pic name={`team/${lesson.who}-${won ? 'right' : 'think'}`} />
    <h2>{won ? `Lesson ${lesson.id} finished!` : 'Almost finished'}</h2>{won ? <p className="gm-big">{good} of {of} right at the first try</p> : <><p>These steps are still open:</p><ul className="ls-open">{open.map(s => <li key={s.id}><a className="gm-soft" href={`#${lesson.id}-${lesson.steps.indexOf(s) + 1}`}>{s.name}</a></li>)}</ul></>}
    <div className="gm-row">{next && won && <a className="gm-go" href={`#${next.id}-1`}>Go to lesson {next.id}</a>}<Link className="gm-soft" href={practiceHref(lesson.practice)}>Practise {lesson.practiceName}</Link>{won && <button className="gm-soft" onClick={onAgain}>Clear my answers and start again</button>}</div></section></>;
}
