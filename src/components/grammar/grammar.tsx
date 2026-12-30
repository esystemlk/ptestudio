'use client';
// The grammar section: the lesson map, the lesson and its result. PTE Studio and smartlabs.lk have the same files in this folder.
import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { asked, check, due, lessons, review, score90, stars, type Asked, type Lesson, type Wrong } from '@/lib/grammar';
import { Play } from './games';
import './grammar.css';

type Best = Record<string, number>;
interface Props { uid: string; /** Best score of each lesson, 0 to 90. */ best: Best; onDone: (id: string, score: number) => void; practiceHref: (task: string) => string }
/** Mistakes to bring back, and the lessons that went wrong in the starting check. */
interface Train { wrong: Wrong; weak?: string[] }
const HERO = [['small', 'adjective'], ['steps', 'noun'], ['quickly', 'adverb'], ['build', 'verb'], ['strong', 'adjective'], ['sentences', 'noun']];
const Stars = ({ n }: { n: number }) => <span className="gm-stars" role="img" aria-label={`${n} of 3 stars`}>{[0, 1, 2].map(i => <svg key={i} viewBox="0 0 24 24" className={i < n ? 'on' : ''} style={{ animationDelay: `${i * 180}ms` }}><path d="M12 2.5l2.9 6 6.6.9-4.8 4.6 1.2 6.5L12 17.3l-5.9 3.2 1.2-6.5L2.5 9.4l6.6-.9z" /></svg>)}</span>;
const Confetti = ({ n }: { n: number }) => <div className="gm-confetti" aria-hidden="true">{Array.from({ length: n }, (_, i) => <i key={i} style={{ left: `${(i * 37) % 100}%`, animationDelay: `${(i * 53) % 400}ms`, '--turn': `${(i * 97) % 720}deg`, '--side': `${((i * 41) % 120) - 60}px` } as React.CSSProperties} />)}</div>;

const today = () => new Date().toLocaleDateString('en-CA');

export function Grammar({ uid, best, onDone, practiceHref }: Props) {
  // The lesson is in the address (#order), so the phone's Back button goes to the map.
  const [id, setId] = useState(''), [train, setTrain] = useState<Train>({ wrong: {} }), latest = useRef(train), store = `grammar-train-${uid}`;
  useEffect(() => { const read = () => { setId(location.hash.slice(1)); scrollTo(0, 0); }; read(); addEventListener('hashchange', read); return () => removeEventListener('hashchange', read); }, []);
  useEffect(() => { try { const t = JSON.parse(localStorage.getItem(store) ?? 'null'); latest.current = t?.wrong ? t : { wrong: {} }; } catch { latest.current = { wrong: {} }; } setTrain(latest.current); }, [store]);
  // shortcut: mistakes stay in this browser, save them to the account when students use a second device
  const keep = (t: Partial<Train>) => { latest.current = { ...latest.current, ...t }; setTrain(latest.current); try { localStorage.setItem(store, JSON.stringify(latest.current)); } catch { /* storage is off or full: the list stays until the page closes */ } };
  const onAnswer = (key: string, right: boolean) => keep({ wrong: review(latest.current.wrong, key, right, today()) }), lesson = lessons.find(l => l.id === id), ready = due(train.wrong, today());
  const p = { onAnswer, practiceHref };
  return <div className="gm">{lesson ? <Run key={id} all={asked(lesson)} lesson={lesson} onEnd={marks => onDone(id, score90(marks.filter(Boolean).length, marks.length))} {...p} />
    : id === 'check' ? <Run key={id} all={check()} onEnd={marks => keep({ weak: lessons.filter((_, i) => !marks[i]).map(l => l.id) })} {...p} />
    : id === 'mistakes' && Object.keys(train.wrong).length ? <Run key={id} all={ready.length ? ready : due(train.wrong, '')} {...p} />
    : <Map best={best} train={train} ready={ready.length} />}</div>;
}

/** Lessons from the starting check first, then the map from left to right. */
const nextLesson = (best: Best, weak: string[] = []) => { const open = lessons.filter(l => stars(best[l.id]) < 2); return open.find(l => weak.includes(l.id)) ?? open[0]; };

function Map({ best, train, ready }: { best: Best; train: Train; ready: number }) {
  const next = nextLesson(best, train.weak), won = lessons.reduce((n, l) => n + stars(best[l.id]), 0), later = Object.keys(train.wrong).length - ready;
  return <><header className="gm-hero"><div><h1>Grammar <em>for PTE</em></h1><p>Small games that fix the mistakes which cost you marks. Free, about 8 minutes each.</p><div className="gm-start">{next && <a className="gm-go" href={`#${next.id}`}>Start lesson {lessons.indexOf(next) + 1}</a>}<a className="gm-soft" href="#check">Where do I start?</a></div><small>{won} of {lessons.length * 3} stars</small></div><p className="gm-words" aria-hidden="true">{HERO.map(([word, kind], i) => <span key={word} className={`gm-tile ${kind}`} style={{ animationDelay: `${i * 350}ms` }}>{word}</span>)}</p></header>
    {ready + later > 0 && <section className="gm-review"><div><h2>My mistakes</h2><p>{ready ? `${ready} ${ready === 1 ? 'question is' : 'questions are'} back. Answer right and ${ready === 1 ? 'it leaves' : 'they leave'} this list.` : `${later} ${later === 1 ? 'question comes' : 'questions come'} back tomorrow.`}</p></div>{ready > 0 && <a className="gm-go" href="#mistakes">Train them</a>}</section>}
    <ol className="gm-map">{lessons.map((l, i) => <li key={l.id} style={{ animationDelay: `${i * 45}ms` }}><a className={`gm-block ${l.colour} ${l === next ? 'next' : ''}`} href={`#${l.id}`}><b className="gm-no">{i + 1}</b><strong>{l.title}</strong><span>{l.line}</span><Stars n={stars(best[l.id])} /></a></li>)}</ol>
    <p className="gm-key" aria-label="Colours of the words"><span className="noun">Noun</span><span className="verb">Verb</span><span className="adjective">Adjective</span><span className="adverb">Adverb</span><span className="link">Linking word</span></p></>;
}

function See({ lesson, onGo }: { lesson: Lesson; onGo: () => void }) {
  const see = lesson.see, [after, setAfter] = useState(false), [take, setTake] = useState(0), els = useRef<(HTMLElement | null)[]>([]), was = useRef<{ x: number; y: number }[]>([]);
  useEffect(() => { setAfter(false); const t = setTimeout(() => { was.current = els.current.map(e => ({ x: e?.offsetLeft ?? 0, y: e?.offsetTop ?? 0 })); setAfter(true); }, 1500); return () => clearTimeout(t); }, [take]);
  useEffect(() => { // the words slide from the old place to the new one
    if (!after || matchMedia('(prefers-reduced-motion: reduce)').matches || document.body.classList.contains('motion-off')) return;
    els.current.forEach((e, i) => { const w = was.current[i]; if (e && w && (w.x !== e.offsetLeft || w.y !== e.offsetTop)) e.animate([{ transform: `translate(${w.x - e.offsetLeft}px,${w.y - e.offsetTop}px)` }, { transform: 'none' }], { duration: 700, easing: 'cubic-bezier(.3,1.5,.5,1)' }); });
  }, [after]);
  return <section className="gm-stage see"><h2>{lesson.title}</h2>
    <div className="gm-see"><div className={`gm-show ${after ? 'after' : ''}`} role="img" aria-label={`Wrong: ${[...see].sort((a, b) => a.at - b.at).map(t => t.from).join(' ')}. Right: ${see.map(t => t.to).join(' ')}.`}>{see.map((t, i) => <span key={i} ref={e => { els.current[i] = e; }} className={`gm-tile ${t.kind} ${after && t.from !== t.to ? 'changed' : ''}`} style={{ order: after ? i : t.at }}>{after ? t.to : t.from}</span>)}</div>
      <p className={`gm-mark ${after ? 'is-right' : 'is-wrong'}`}>{after ? 'Right' : 'Wrong'}</p></div>
    <ul className="gm-points">{lesson.points.map(([rule, example]) => <li key={rule}>{rule}<b>{example}</b></li>)}</ul>
    <div className="gm-row"><button className="gm-soft" onClick={() => setTake(take + 1)}>Show me again</button><button className="gm-go" onClick={onGo}>Play</button></div></section>;
}

/** A lesson, the starting check, or old mistakes. */
function Run({ all, lesson, onAnswer, onEnd, practiceHref }: { all: Asked[]; lesson?: Lesson; onAnswer: (key: string, right: boolean) => void; onEnd?: (marks: boolean[]) => void; practiceHref: Props['practiceHref'] }) {
  const [whole] = useState(all), first = lesson ? -1 : 0; // the list of mistakes gets shorter while it is played, so keep the first one
  const [items, setItems] = useState(whole), [at, setAt] = useState(first), [take, setTake] = useState(0), [marks, setMarks] = useState<boolean[]>([]), again = items !== whole;
  const top = useRef<HTMLDivElement>(null), go = useRef<HTMLButtonElement>(null), last = marks[at], over = marks.length > at && at >= 0;
  useEffect(() => { if (over) { go.current?.focus({ preventScroll: true }); go.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); } }, [over]);
  useEffect(() => { if (at >= 0) { top.current?.focus({ preventScroll: true }); scrollTo({ top: 0 }); } }, [at]);
  const done = (right: boolean) => {
    const next = [...marks, right]; setMarks(next); onAnswer(items[at].key, right);
    if (!again && next.length === whole.length) onEnd?.(next); // saved with the last answer, so closing the page loses nothing
  };
  const start = (list: Asked[]) => { setItems(list); setMarks([]); setAt(list === whole ? first : 0); setTake(take + 1); };
  const Back = <a className="gm-back" href="#">← All lessons</a>;
  if (at < 0) return <>{Back}<See lesson={lesson!} onGo={() => setAt(0)} /></>;

  if (at >= items.length) {
    const good = marks.filter(Boolean).length, n = stars(score90(good, items.length)), missed = items.filter((_, i) => !marks[i]), begin = !lesson && onEnd ? lessons.find(l => missed.some(q => q.key.startsWith(l.id + ':'))) ?? lessons[0] : null;
    return <>{Back}<section className="gm-stage end" role="status">{n > 1 && <Confetti n={60} />}<h2>{begin ? 'Your starting place' : again || !lesson ? 'Mistakes checked' : n === 3 ? 'Brilliant!' : n === 2 ? 'Well done!' : 'Good start!'}</h2>{!again && lesson && <Stars n={n} />}<p className="gm-big">{good} of {items.length} right</p>
      {begin ? <><p>{missed.length ? `Begin with lesson ${lessons.indexOf(begin) + 1}: “${begin.title}”. You can open any lesson you like.` : 'You know the basics. Play the lessons to win all the stars.'}</p><div className="gm-row"><a className="gm-go" href={`#${begin.id}`}>Start lesson {lessons.indexOf(begin) + 1}</a></div></>
        : <div className="gm-row">{missed.length > 0 && <button className="gm-go" onClick={() => start(missed)}>Try my {missed.length === 1 ? 'mistake' : `${missed.length} mistakes`} again</button>}{lesson ? <><button className="gm-soft" onClick={() => start(whole)}>Play the lesson again</button><Link className="gm-soft" href={practiceHref(lesson.practice)}>Practise {lesson.practiceName}</Link></> : <a className="gm-soft" href="#">All lessons</a>}</div>}</section></>;
  }
  const { item, tag } = items[at];
  return <>{Back}<div className="gm-bar" ref={top} tabIndex={-1} aria-label={`Question ${at + 1} of ${items.length}`}><span>{at + 1}/{items.length}</span><div><i style={{ width: `${(marks.length / items.length) * 100}%` }} /></div></div>
    <section className={`gm-stage ${over ? (last ? 'yes' : 'no') : ''}`} key={`${take}-${at}`}>{tag && <p className="gm-pte">Like the real test: {tag}</p>}
      <Play item={item} done={done} over={over} />{over && last && <Confetti n={18} />}</section>
    {/* The space is always there, so the answer does not push the page. */}
    <div className={`gm-foot ${over ? (last ? 'yes' : 'no') : ''}`} role="status">{over && <><svg viewBox="0 0 24 24" aria-hidden="true"><path d={last ? 'M5 13l5 5L19 7' : 'M6 6l12 12M18 6L6 18'} /></svg><p><b>{last ? ['Yes!', 'Correct!', 'You got it!'][at % 3] : 'Not this time.'}</b>{item.why}</p><button className="gm-go" ref={go} onClick={() => setAt(at + 1)}>{at + 1 === items.length ? 'See my result' : 'Next'}</button></>}</div></>;
}
