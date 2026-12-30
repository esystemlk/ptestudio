'use client';
// The grammar section: the lesson map, the lesson and its result. PTE Studio and smartlabs.lk have the same files in this folder.
import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { asked, check, due, lessons, readSeconds, review, score90, stars, type Asked, type Lesson, type Wrong } from '@/lib/grammar';
import { allLevels, askedLevel, CLEAR, LEVELS, levels, type LevelId } from '@/lib/grammar-levels';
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
  const onAnswer = (key: string, right: boolean) => keep({ wrong: review(latest.current.wrong, key, right, today()) }), [name, level] = id.split('-'), lesson = lessons.find(l => l.id === name), hard = askedLevel(id), ready = due(train.wrong, today(), allLevels());
  // The list is empty after the last right answer, but the student is still reading it: keep the one they opened.
  const opened = useRef<Asked[]>([]); if (id !== 'mistakes') opened.current = []; else if (!opened.current.length) opened.current = ready.length ? ready : due(train.wrong, '', allLevels());
  const p = { onAnswer, practiceHref };
  const run = lesson && { lesson, best, onEnd: (marks: boolean[], of: number) => onDone(id, score90(marks.filter(Boolean).length, of)), ...p };
  return <div className="gm">{run && hard.length ? <Run key={id} all={hard} level={level as LevelId} {...run} />
    : run ? <Run key={id} all={asked(run.lesson)} {...run} />
    : id === 'check' ? <Run key={id} all={check()} onEnd={marks => keep({ weak: lessons.filter((_, i) => !marks[i]).map(l => l.id) })} {...p} />
    : opened.current.length ? <Run key={id} all={opened.current} {...p} />
    : <Map best={best} train={train} ready={ready.length} />}</div>;
}

/** Lessons from the starting check first, then the map from left to right. */
const nextLesson = (best: Best, weak: string[] = []) => { const open = lessons.filter(l => stars(best[l.id]) < 2); return open.find(l => weak.includes(l.id)) ?? open[0]; };

function Map({ best, train, ready }: { best: Best; train: Train; ready: number }) {
  const next = nextLesson(best, train.weak), won = lessons.reduce((n, l) => n + stars(best[l.id]), 0), later = Object.keys(train.wrong).length - ready;
  return <><header className="gm-hero"><div><h1>Grammar <em>for PTE</em></h1><p>Small games that fix the mistakes which cost you marks. Then train each rule from Easy to Hell. Free.</p><div className="gm-start">{next && <a className="gm-go" href={`#${next.id}`}>Start lesson {lessons.indexOf(next) + 1}</a>}<a className="gm-soft" href="#check">Where do I start?</a></div><small>{won} of {lessons.length * 3} stars</small></div><p className="gm-words" aria-hidden="true">{HERO.map(([word, kind], i) => <span key={word} className={`gm-tile ${kind}`} style={{ animationDelay: `${i * 350}ms` }}>{word}</span>)}</p></header>
    {ready + later > 0 && <section className="gm-review"><div><h2>My mistakes</h2><p>{ready ? `${ready} ${ready === 1 ? 'question is' : 'questions are'} back. Answer right and ${ready === 1 ? 'it leaves' : 'they leave'} this list.` : `${later} ${later === 1 ? 'question comes' : 'questions come'} back tomorrow.`}</p></div>{ready > 0 && <a className="gm-go" href="#mistakes">Train them</a>}</section>}
    <ol className="gm-map">{lessons.map((l, i) => <li key={l.id} style={{ animationDelay: `${i * 45}ms` }}><a className={`gm-block ${l.colour} ${l === next ? 'next' : ''}`} href={`#${l.id}`}><b className="gm-no">{i + 1}</b><strong>{l.title}</strong><span>{l.line}</span><Stars n={stars(best[l.id])} />{levels[l.id] && <Pips id={l.id} best={best} />}</a></li>)}</ol>
    <p className="gm-key" aria-label="Colours of the words"><span className="noun">Noun</span><span className="verb">Verb</span><span className="adjective">Adjective</span><span className="adverb">Adverb</span><span className="link">Linking word</span></p></>;
}

const cleared = (best: Best, lesson: string, level: LevelId) => (best[`${lesson}-${level}`] ?? 0) >= CLEAR;
const Flame = () => <svg viewBox="0 0 24 24" className="gm-flame" aria-hidden="true"><path d="M12 2c1 4 6 6 6 12a6 6 0 0 1-12 0c0-3 2-4 2.500-7 1.500 1 2 2 2.200 3.500C12 8.500 12.500 5 12 2z" /></svg>;
/** On the map: which levels are cleared. */
const Pips = ({ id, best }: { id: string; best: Best }) => { const won = LEVELS.filter(v => cleared(best, id, v.id)); return <span className="gm-pips" role="img" aria-label={`${won.length} of 4 levels cleared`}>{LEVELS.map(v => <i key={v.id} className={won.includes(v) ? v.id : ''} />)}{cleared(best, id, 'hell') && <Flame />}</span>; };
function Levels({ id, best }: { id: string; best: Best }) {
  return <nav className="gm-levels" aria-label="Levels"><p>Train this rule</p>{LEVELS.map(v => { const won = cleared(best, id, v.id); return <a key={v.id} className={v.id} href={`#${id}-${v.id}`}><b>{v.name}{v.id === 'hell' && <Flame />}</b><span>{won ? 'Cleared' : v.line}</span></a>; })}</nav>;
}
/** The clock of a Hell question. It waits while the student reads. */
function Fuse({ stop, read, onEnd }: { stop: boolean; read: number; onEnd: () => void }) {
  const [left, setLeft] = useState((read + HELL_SECONDS) * 1000), end = useRef(0), out = useRef(onEnd); out.current = onEnd;
  useEffect(() => { if (stop) return; end.current ||= Date.now() + (read + HELL_SECONDS) * 1000; const t = setInterval(() => { const ms = Math.max(0, end.current - Date.now()); setLeft(ms); if (!ms) { clearInterval(t); out.current(); } }, 200); return () => clearInterval(t); }, [stop, read]);
  const wait = Math.ceil(left / 1000) - HELL_SECONDS, reading = wait > 0;
  return <><div className={`gm-fuse ${reading ? 'wait' : left < 10000 ? 'low' : ''}`}><div><i style={{ width: `${Math.min(100, left / HELL_SECONDS / 10)}%` }} /></div><b role="timer">{Math.min(HELL_SECONDS, Math.ceil(left / 1000))}</b></div><p className="gm-read">{stop ? 'The clock has stopped.' : reading ? <>Read first. The clock starts in <b>{wait}</b></> : 'The clock is running.'}</p></>;
}
const HELL_SECONDS = 60, HEARTS = 3, FALL = { easy: 7.5, medium: 6.5, hard: 5.5, hell: 5.5 };
const Hearts = ({ n }: { n: number }) => <span className="gm-hearts" role="img" aria-label={`${n} of ${HEARTS} hearts left`}>{Array.from({ length: HEARTS }, (_, i) => <svg key={i} viewBox="0 0 24 24" className={i < n ? '' : 'lost'} aria-hidden="true"><path d="M12 20.500C5 15.500 2.500 12 2.500 8.500a4.700 4.700 0 0 1 9.500-1.500 4.700 4.700 0 0 1 9.500 1.500c0 3.500-2.500 7-9.500 12z" />{i >= n && <path className="crack" d="M12 7l-2 4 4 2-2 4" />}</svg>)}</span>;

function See({ lesson, best, onGo }: { lesson: Lesson; best: Best; onGo: () => void }) {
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
    <div className="gm-row"><button className="gm-soft" onClick={() => setTake(take + 1)}>Show me again</button><button className="gm-go" onClick={onGo}>Play</button></div>{levels[lesson.id] && <Levels id={lesson.id} best={best} />}</section>;
}

/** A lesson, one of its levels, the starting check, or old mistakes. */
function Run({ all, lesson, level, best = {}, onAnswer, onEnd, practiceHref }: { all: Asked[]; lesson?: Lesson; level?: LevelId; best?: Best; onAnswer: (key: string, right: boolean) => void; onEnd?: (marks: boolean[], of: number) => void; practiceHref: Props['practiceHref'] }) {
  const [whole] = useState(all), first = lesson && (!level || level === 'hell') ? -1 : 0; // the list of mistakes gets shorter while it is played, so keep the first one
  const [items, setItems] = useState(whole), [at, setAt] = useState(first), [take, setTake] = useState(0), [marks, setMarks] = useState<boolean[]>([]), again = items !== whole;
  const top = useRef<HTMLDivElement>(null), go = useRef<HTMLButtonElement>(null), last = marks[at], over = marks.length > at && at >= 0;
  const hell = level === 'hell' && !again, lives = (list: boolean[]) => HEARTS - list.filter(m => !m).length, dead = hell && lives(marks) < 1, [late, setLate] = useState(false);
  // Easy: the rule can be opened on every question. Medium: on one question.
  const [ruleAt, setRuleAt] = useState<number[]>([]), canRule = level === 'easy' || (level === 'medium' && (!ruleAt.length || ruleAt.includes(at)));
  useEffect(() => { if (over) { go.current?.focus({ preventScroll: true }); go.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); } }, [over]);
  useEffect(() => { if (at >= 0) { top.current?.focus({ preventScroll: true }); scrollTo({ top: 0 }); } }, [at]);
  const done = (right: boolean, clock = false) => {
    if (over) return;
    setLate(clock);
    const next = [...marks, right]; setMarks(next); onAnswer(items[at].key, right);
    if (!again && (next.length === whole.length || (hell && lives(next) < 1))) onEnd?.(next, whole.length); // saved with the last answer, so closing the page loses nothing
  };
  const start = (list: Asked[]) => { setItems(list); setMarks([]); setAt(list === whole ? first : 0); setTake(take + 1); setRuleAt([]); };
  const Back = level ? <a className="gm-back" href={`#${lesson!.id}`}>← {lesson!.title}</a> : <a className="gm-back" href="#">← All lessons</a>;
  if (at < 0 && level) return <>{Back}<section className="gm-stage hell"><h2>Hell <Flame /></h2><Hearts n={HEARTS} /><p className="gm-big">3 hearts. No hints.</p><p>First you get time to read. Then the clock gives you {HELL_SECONDS} seconds to answer. A wrong answer costs one heart. Finish with a heart left to win the flame.</p><button className="gm-go" onClick={() => setAt(0)}>I’m ready</button></section></>;
  if (at < 0) return <>{Back}<See lesson={lesson!} best={best} onGo={() => setAt(0)} /></>;

  if (at >= items.length) {
    const good = marks.filter(Boolean).length, n = stars(score90(good, items.length)), missed = items.filter((_, i) => marks[i] === false), begin = !lesson && onEnd ? lessons.find(l => missed.some(q => q.key.startsWith(l.id + ':'))) ?? lessons[0] : null;
    if (level && !again) {
      const won = score90(good, whole.length) >= CLEAR, up = LEVELS[LEVELS.findIndex(v => v.id === level) + 1], name = LEVELS.find(v => v.id === level)!.name;
      return <>{Back}<section className={`gm-stage end ${hell ? 'hell' : ''}`} role="status">{won && <Confetti n={60} />}<h2>{won ? (hell ? 'You beat Hell!' : `${name} cleared!`) : dead ? 'No hearts left' : 'Nearly there'}</h2>{won && hell && <span className="gm-prize"><Flame /></span>}<p className="gm-big">{good} of {whole.length} right</p>{!won && !dead && <p>8 right answers clear this level.</p>}
        <div className="gm-row">{won && up && <a className="gm-go" href={`#${lesson!.id}-${up.id}`}>Go to {up.name}</a>}{missed.length > 0 && <button className={won && up ? 'gm-soft' : 'gm-go'} onClick={() => start(missed)}>Try my {missed.length === 1 ? 'mistake' : `${missed.length} mistakes`} again</button>}<button className="gm-soft" onClick={() => start(whole)}>Play {name} again</button><a className="gm-soft" href="#">All lessons</a></div></section></>;
    }
    return <>{Back}<section className="gm-stage end" role="status">{n > 1 && <Confetti n={60} />}<h2>{begin ? 'Your starting place' : again || !lesson ? 'Mistakes checked' : n === 3 ? 'Brilliant!' : n === 2 ? 'Well done!' : 'Good start!'}</h2>{!again && lesson && <Stars n={n} />}<p className="gm-big">{good} of {items.length} right</p>
      {begin ? <><p>{missed.length ? `Begin with lesson ${lessons.indexOf(begin) + 1}: “${begin.title}”. You can open any lesson you like.` : 'You know the basics. Play the lessons to win all the stars.'}</p><div className="gm-row"><a className="gm-go" href={`#${begin.id}`}>Start lesson {lessons.indexOf(begin) + 1}</a></div></>
        : <div className="gm-row">{missed.length > 0 && <button className="gm-go" onClick={() => start(missed)}>Try my {missed.length === 1 ? 'mistake' : `${missed.length} mistakes`} again</button>}{lesson ? <><button className="gm-soft" onClick={() => start(whole)}>Play the lesson again</button><Link className="gm-soft" href={practiceHref(lesson.practice)}>Practise {lesson.practiceName}</Link></> : <a className="gm-soft" href="#">All lessons</a>}</div>}{lesson && levels[lesson.id] && <Levels id={lesson.id} best={best} />}</section></>;
  }
  const { item, tag } = items[at];
  return <>{Back}<div className="gm-bar" ref={top} tabIndex={-1} aria-label={`Question ${at + 1} of ${items.length}`}><span>{at + 1}/{items.length}</span><div><i className={level} style={{ width: `${(marks.length / items.length) * 100}%` }} /></div>{hell ? <Hearts n={lives(marks)} /> : level && <b className={`gm-lv ${level}`}>{LEVELS.find(v => v.id === level)!.name}</b>}</div>
    {hell && <Fuse key={at} read={readSeconds(items[at].item)} stop={over} onEnd={() => done(false, true)} />}
    <section className={`gm-stage ${hell ? 'hell' : ''} ${over ? (last ? 'yes' : 'no') : ''}`} key={`${take}-${at}`}>{tag && <p className="gm-pte">Like the real test: {tag}</p>}
      <Play item={item} done={right => done(right)} over={over} hint={!level || level === 'easy' || level === 'medium'} fall={level ? FALL[level] : undefined} />{over && last && <Confetti n={18} />}
      {!over && canRule && (ruleAt.includes(at) ? <ul className="gm-points">{lesson!.points.map(([rule, example]) => <li key={rule}>{rule}<b>{example}</b></li>)}</ul> : <button className="gm-hintgo" onClick={() => setRuleAt([...ruleAt, at])}>{level === 'medium' ? 'Use my one hint' : 'Show a hint'}</button>)}</section>
    {/* The space is always there, so the answer does not push the page. */}
    <div className={`gm-foot ${over ? (last ? 'yes' : 'no') : ''}`} role="status">{over && <><svg viewBox="0 0 24 24" aria-hidden="true"><path d={last ? 'M5 13l5 5L19 7' : 'M6 6l12 12M18 6L6 18'} /></svg><p><b>{last ? ['Yes!', 'Correct!', 'You got it!'][at % 3] : late ? 'Time is up.' : 'Not this time.'}</b>{item.why}</p><button className="gm-go" ref={go} onClick={() => setAt(dead ? items.length : at + 1)}>{dead || at + 1 === items.length ? 'See my result' : 'Next'}</button></>}</div></>;
}
