'use client';
// The grammar section: the lesson map, the lesson and its result. PTE Studio and smartlabs.lk have the same files in this folder.
import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { lessons, score90, stars, type Item, type Lesson } from '@/lib/grammar';
import { Play } from './games';
import './grammar.css';

type Best = Record<string, number>;
interface Props { /** Best score of each lesson, 0 to 90. */ best: Best; onDone: (id: string, score: number) => void; practiceHref: (task: string) => string }
const HERO = [['small', 'adjective'], ['steps', 'noun'], ['quickly', 'adverb'], ['build', 'verb'], ['strong', 'adjective'], ['sentences', 'noun']];
const Stars = ({ n }: { n: number }) => <span className="gm-stars" role="img" aria-label={`${n} of 3 stars`}>{[0, 1, 2].map(i => <svg key={i} viewBox="0 0 24 24" className={i < n ? 'on' : ''} style={{ animationDelay: `${i * 180}ms` }}><path d="M12 2.5l2.9 6 6.6.9-4.8 4.6 1.2 6.5L12 17.3l-5.9 3.2 1.2-6.5L2.5 9.4l6.6-.9z" /></svg>)}</span>;
const Confetti = ({ n }: { n: number }) => <div className="gm-confetti" aria-hidden="true">{Array.from({ length: n }, (_, i) => <i key={i} style={{ left: `${(i * 37) % 100}%`, animationDelay: `${(i * 53) % 400}ms`, '--turn': `${(i * 97) % 720}deg`, '--side': `${((i * 41) % 120) - 60}px` } as React.CSSProperties} />)}</div>;

export function Grammar({ best, onDone, practiceHref }: Props) {
  // The lesson is in the address (#order), so the phone's Back button goes to the map.
  const [id, setId] = useState('');
  useEffect(() => { const read = () => { setId(location.hash.slice(1)); scrollTo(0, 0); }; read(); addEventListener('hashchange', read); return () => removeEventListener('hashchange', read); }, []);
  const lesson = lessons.find(l => l.id === id && l.play);
  return <div className="gm">{lesson ? <Run key={lesson.id} lesson={lesson} onDone={onDone} practiceHref={practiceHref} /> : <Map best={best} />}</div>;
}

function Map({ best }: { best: Best }) {
  const open = lessons.filter(l => l.play), next = open.find(l => stars(best[l.id]) < 2) ?? open[0], won = open.reduce((n, l) => n + stars(best[l.id]), 0);
  return <><header className="gm-hero"><div><h1>Grammar <em>for PTE</em></h1><p>Small games that fix the mistakes which cost you marks. Free, about 8 minutes each.</p><a className="gm-go" href={`#${next.id}`}>{won ? 'Keep going' : 'Start lesson 1'}</a><small>{won} of {open.length * 3} stars</small></div><p className="gm-words" aria-hidden="true">{HERO.map(([word, kind], i) => <span key={word} className={`gm-tile ${kind}`} style={{ animationDelay: `${i * 350}ms` }}>{word}</span>)}</p></header>
    <ol className="gm-map">{lessons.map((l, i) => { const body = <><b className="gm-no">{i + 1}</b><strong>{l.title}</strong><span>{l.line}</span>{l.play ? <Stars n={stars(best[l.id])} /> : <small>Coming soon</small>}</>;
      return <li key={l.id} style={{ animationDelay: `${i * 45}ms` }}>{l.play ? <a className={`gm-block ${l.colour} ${l === next && stars(best[l.id]) < 2 ? 'next' : ''}`} href={`#${l.id}`}>{body}</a> : <div className="gm-block gm-soon">{body}</div>}</li>; })}</ol>
    <p className="gm-key" aria-label="Colours of the words"><span className="noun">Noun</span><span className="verb">Verb</span><span className="adjective">Adjective</span><span className="adverb">Adverb</span><span className="link">Linking word</span></p></>;
}

function See({ lesson, onGo }: { lesson: Lesson; onGo: () => void }) {
  const see = lesson.see!, [after, setAfter] = useState(false), [take, setTake] = useState(0), els = useRef<(HTMLElement | null)[]>([]), was = useRef<{ x: number; y: number }[]>([]);
  useEffect(() => { setAfter(false); const t = setTimeout(() => { was.current = els.current.map(e => ({ x: e?.offsetLeft ?? 0, y: e?.offsetTop ?? 0 })); setAfter(true); }, 1500); return () => clearTimeout(t); }, [take]);
  useEffect(() => { // the words slide from the old place to the new one
    if (!after || matchMedia('(prefers-reduced-motion: reduce)').matches || document.body.classList.contains('motion-off')) return;
    els.current.forEach((e, i) => { const w = was.current[i]; if (e && w && (w.x !== e.offsetLeft || w.y !== e.offsetTop)) e.animate([{ transform: `translate(${w.x - e.offsetLeft}px,${w.y - e.offsetTop}px)` }, { transform: 'none' }], { duration: 700, easing: 'cubic-bezier(.3,1.5,.5,1)' }); });
  }, [after]);
  return <section className="gm-stage see"><h2>{lesson.title}</h2>
    <div className="gm-see"><div className={`gm-show ${after ? 'after' : ''}`} role="img" aria-label={`Wrong: ${[...see].sort((a, b) => a.at - b.at).map(t => t.from).join(' ')}. Right: ${see.map(t => t.to).join(' ')}.`}>{see.map((t, i) => <span key={i} ref={e => { els.current[i] = e; }} className={`gm-tile ${t.kind} ${after && t.from !== t.to ? 'changed' : ''}`} style={{ order: after ? i : t.at }}>{after ? t.to : t.from}</span>)}</div>
      <p className={`gm-mark ${after ? 'is-right' : 'is-wrong'}`}>{after ? 'Right' : 'Wrong'}</p></div>
    <ul className="gm-points">{lesson.points!.map(([rule, example]) => <li key={rule}>{rule}<b>{example}</b></li>)}</ul>
    <div className="gm-row"><button className="gm-soft" onClick={() => setTake(take + 1)}>Show me again</button><button className="gm-go" onClick={onGo}>Play</button></div></section>;
}

function Run({ lesson, onDone, practiceHref }: { lesson: Lesson; onDone: Props['onDone']; practiceHref: Props['practiceHref'] }) {
  const whole: Item[] = [...lesson.play!, ...lesson.pte!];
  const [items, setItems] = useState(whole), [at, setAt] = useState(-1), [take, setTake] = useState(0), [marks, setMarks] = useState<boolean[]>([]), again = items.length < whole.length;
  const top = useRef<HTMLDivElement>(null), go = useRef<HTMLButtonElement>(null), last = marks[at], over = marks.length > at && at >= 0;
  useEffect(() => { if (over) { go.current?.focus({ preventScroll: true }); go.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); } }, [over]);
  useEffect(() => { if (at >= 0) { top.current?.focus({ preventScroll: true }); scrollTo({ top: 0 }); } }, [at]);
  const done = (right: boolean) => {
    const next = [...marks, right]; setMarks(next);
    if (next.length === whole.length) onDone(lesson.id, score90(next.filter(Boolean).length, whole.length)); // saved with the last answer, so closing the page loses nothing
  };
  const start = (list: Item[]) => { setItems(list); setMarks([]); setAt(list.length === whole.length ? -1 : 0); setTake(take + 1); };
  const Back = <a className="gm-back" href="#">← All lessons</a>;
  if (at < 0) return <>{Back}<See lesson={lesson} onGo={() => setAt(0)} /></>;

  if (at >= items.length) {
    const good = marks.filter(Boolean).length, n = stars(score90(good, items.length)), missed = items.filter((_, i) => !marks[i]);
    return <>{Back}<section className="gm-stage end" role="status">{n > 1 && <Confetti n={60} />}<h2>{again ? 'Mistakes checked' : n === 3 ? 'Brilliant!' : n === 2 ? 'Well done!' : 'Good start!'}</h2>{!again && <Stars n={n} />}<p className="gm-big">{good} of {items.length} right</p>
      <div className="gm-row">{missed.length > 0 && <button className="gm-go" onClick={() => start(missed)}>Try my {missed.length === 1 ? 'mistake' : `${missed.length} mistakes`} again</button>}<button className="gm-soft" onClick={() => start(whole)}>Play the lesson again</button><Link className="gm-soft" href={practiceHref(lesson.practice!)}>Practise {lesson.practiceName}</Link></div></section></>;
  }
  const item = items[at], pte = lesson.pte!.includes(item);
  return <>{Back}<div className="gm-bar" ref={top} tabIndex={-1} aria-label={`Question ${at + 1} of ${items.length}`}><span>{at + 1}/{items.length}</span><div><i style={{ width: `${(marks.length / items.length) * 100}%` }} /></div></div>
    <section className={`gm-stage ${lesson.colour} ${over ? (last ? 'yes' : 'no') : ''}`} key={`${take}-${at}`}>{pte && <p className="gm-pte">Like the real test: {lesson.pteName}</p>}
      <Play item={item} done={done} over={over} />{over && last && <Confetti n={18} />}</section>
    {/* The space is always there, so the answer does not push the page. */}
    <div className={`gm-foot ${over ? (last ? 'yes' : 'no') : ''}`} role="status">{over && <><svg viewBox="0 0 24 24" aria-hidden="true"><path d={last ? 'M5 13l5 5L19 7' : 'M6 6l12 12M18 6L6 18'} /></svg><p><b>{last ? ['Yes!', 'Correct!', 'You got it!'][at % 3] : 'Not this time.'}</b>{item.why}</p><button className="gm-go" ref={go} onClick={() => setAt(at + 1)}>{at + 1 === items.length ? 'See my result' : 'Next'}</button></>}</div></>;
}
