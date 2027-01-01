'use client';
// The grammar section: the lesson map, the lesson and its result. PTE Studio and smartlabs.lk have the same files in this folder.
import { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { answerSeconds, asked, check, due, lessons, readSeconds, review, runSeconds, score90, stars, type Asked, type Item, type Lesson, type Wrong } from '@/lib/grammar';
import { allLevels, askedLevel, CLEAR, LEVELS, levels, runRound, type LevelId } from '@/lib/grammar-levels';
import { Play } from './games';
import { hasVideo, Video } from './video/player';
import './grammar.css';

type Best = Record<string, number>;
interface Props { uid: string; /** Best score of each lesson, 0 to 90. */ best: Best; onDone: (id: string, score: number) => void; practiceHref: (task: string) => string }
/** Mistakes to bring back, and the lessons that went wrong in the starting check. */
interface Train { wrong: Wrong; weak?: string[] }
const HERO = [['small', 'adjective'], ['steps', 'noun'], ['quickly', 'adverb'], ['build', 'verb'], ['strong', 'adjective'], ['sentences', 'noun']];
export const Stars = ({ n }: { n: number }) => <span className="gm-stars" role="img" aria-label={`${n} of 3 stars`}>{[0, 1, 2].map(i => <svg key={i} viewBox="0 0 24 24" className={i < n ? 'on' : ''} style={{ animationDelay: `${i * 180}ms` }}><path d="M12 2.5l2.9 6 6.6.9-4.8 4.6 1.2 6.5L12 17.3l-5.9 3.2 1.2-6.5L2.5 9.4l6.6-.9z" /></svg>)}</span>;
export const Confetti = ({ n }: { n: number }) => <div className="gm-confetti" aria-hidden="true">{Array.from({ length: n }, (_, i) => <i key={i} style={{ left: `${(i * 37) % 100}%`, animationDelay: `${(i * 53) % 400}ms`, '--turn': `${(i * 97) % 720}deg`, '--side': `${((i * 41) % 120) - 60}px` } as React.CSSProperties} />)}</div>;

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
  return <div className="gm">{id === 'run' ? <HellRun best={best.run ?? 0} onAnswer={onAnswer} onEnd={n => onDone('run', n)} />
    : id === 'listen' ? <><a className="gm-back" href="#">← All lessons</a><section className="gm-stage"><h2>Listen and Build</h2><p className="gm-big">Hear a sentence. Build it from the words.</p><p>This trains Write from Dictation and Repeat Sentence. Use headphones if you can.</p><Levels id="listen" best={best} /></section></>
    : name === 'listen' && hard.length ? <Run key={id} all={hard} level={level as LevelId} best={best} onEnd={(marks, of) => onDone(id, score90(marks.filter(Boolean).length, of))} {...p} />
    : run && hard.length ? <Run key={id} all={hard} level={level as LevelId} {...run} />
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
    <div className="gm-extra"><a className="hear" href="#listen"><strong>Listen and Build</strong><span>Hear a sentence, then build it. 60 sentences.</span><Pips id="listen" best={best} /></a><a className="run" href="#run"><strong>Hell Run <Flame /></strong><span>All games mixed. 3 hearts. The clock gets shorter.</span><span className="gm-record">{best.run ? `Your best: ${best.run} right` : 'No run yet'}</span></a></div>
    <p className="gm-key" aria-label="Colours of the words"><span className="noun">Noun</span><span className="verb">Verb</span><span className="adjective">Adjective</span><span className="adverb">Adverb</span><span className="link">Linking word</span></p></>;
}

const cleared = (best: Best, lesson: string, level: LevelId) => (best[`${lesson}-${level}`] ?? 0) >= CLEAR;
export const Flame = () => <svg viewBox="0 0 24 24" className="gm-flame" aria-hidden="true"><path d="M12 2c1 4 6 6 6 12a6 6 0 0 1-12 0c0-3 2-4 2.500-7 1.500 1 2 2 2.200 3.500C12 8.500 12.500 5 12 2z" /></svg>;
/** On the map: which levels are cleared. */
const Pips = ({ id, best }: { id: string; best: Best }) => { const won = LEVELS.filter(v => cleared(best, id, v.id)); return <span className="gm-pips" role="img" aria-label={`${won.length} of 4 levels cleared`}>{LEVELS.map(v => <i key={v.id} className={won.includes(v) ? v.id : ''} />)}{cleared(best, id, 'hell') && <Flame />}</span>; };
const LISTEN = { id: 'listen', title: 'Listen and Build' }, HEAR_LINE = { easy: 'Hear it as often as you like', medium: '2 words do not belong', hard: 'Hear it 3 times', hell: '3 hearts, hear it 2 times' };
function Levels({ id, best }: { id: string; best: Best }) {
  return <nav className="gm-levels" aria-label="Levels"><p>{id === 'listen' ? 'Choose a level' : 'Train this rule'}</p>{LEVELS.map(v => { const won = cleared(best, id, v.id); return <a key={v.id} className={v.id} href={`#${id}-${v.id}`}><b>{v.name}{v.id === 'hell' && <Flame />}</b><span>{won ? 'Cleared' : id === 'listen' ? HEAR_LINE[v.id] : v.line}</span></a>; })}</nav>;
}
/** The clock of a Hell question. It waits while the student reads, and while a sound loads or plays. */
function Fuse({ stop, item, hold, secs = answerSeconds(item), onEnd }: { stop: boolean; item: Item; hold: boolean; secs?: number; onEnd: () => void }) {
  const [left, setLeft] = useState((readSeconds(item) + secs) * 1000), out = useRef(onEnd); out.current = onEnd;
  // One step is never more than a second, so a slow phone does not lose answer time.
  useEffect(() => { if (stop || hold) return; let from = Date.now(); const t = setInterval(() => { const step = Math.min(1000, Date.now() - from); from = Date.now(); setLeft(ms => Math.max(0, ms - step)); }, 200); return () => clearInterval(t); }, [stop, hold]);
  useEffect(() => { if (!left) out.current(); }, [left]);
  const wait = Math.ceil(left / 1000) - secs, reading = wait > 0;
  return <><div className={`gm-fuse ${reading || hold ? 'wait' : left < 10000 ? 'low' : ''}`}><div><i style={{ width: `${Math.min(100, left / secs / 10)}%` }} /></div><b role="timer">{Math.min(secs, Math.ceil(left / 1000))}</b></div><p className="gm-read">{stop ? 'The clock has stopped.' : hold ? 'Listen. The clock waits for the sound.' : reading ? <>{item.k === 'hear' ? 'Look at the words.' : 'Read first.'} The clock starts in <b>{wait}</b></> : 'The clock is running.'}</p></>;
}
export const HEARTS = 3, FALL = { easy: 9, medium: 8, hard: 7.5, hell: 7.5 };
export const Hearts = ({ n }: { n: number }) => <span className="gm-hearts" role="img" aria-label={`${n} of ${HEARTS} hearts left`}>{Array.from({ length: HEARTS }, (_, i) => <svg key={i} viewBox="0 0 24 24" className={i < n ? '' : 'lost'} aria-hidden="true"><path d="M12 20.500C5 15.500 2.500 12 2.500 8.500a4.700 4.700 0 0 1 9.500-1.500 4.700 4.700 0 0 1 9.500 1.500c0 3.500-2.500 7-9.500 12z" />{i >= n && <path className="crack" d="M12 7l-2 4 4 2-2 4" />}</svg>)}</span>;

/** The answer after a question. The space is always there, so it does not push the page. */
export function Foot({ over, right, late, n, why, next, onNext }: { over: boolean; right: boolean; late: boolean; n: number; why: string; next: string; onNext: () => void }) {
  const go = useRef<HTMLButtonElement>(null);
  useEffect(() => { if (over) { go.current?.focus({ preventScroll: true }); go.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); } }, [over]);
  return <div className={`gm-foot ${over ? (right ? 'yes' : 'no') : ''}`} role="status">{over && <><svg viewBox="0 0 24 24" aria-hidden="true"><path d={right ? 'M5 13l5 5L19 7' : 'M6 6l12 12M18 6L6 18'} /></svg><p><b>{right ? ['Yes!', 'Correct!', 'You got it!'][n % 3] : late ? 'Time is up.' : 'Not this time.'}</b>{why}</p><button className="gm-go" ref={go} onClick={onNext}>{next}</button></>}</div>;
}

/** The video of a lesson, its rules, and the games. */
function Watch({ lesson, best, onGo }: { lesson: Lesson; best: Best; onGo: () => void }) {
  const [seen, setSeen] = useState(false);
  return <section className="gm-stage see"><h2>{lesson.title}</h2><Video id={lesson.id} title={lesson.title} auto={best[lesson.id] === undefined} onEnd={() => setSeen(true)} />
    <div className="gm-row"><button className={`gm-go ${seen ? 'gv-lit' : ''}`} onClick={onGo}>Play the lesson</button></div>
    <ul className="gm-points">{lesson.points.map(([rule, example]) => <li key={rule}>{rule}<b>{example}</b></li>)}</ul>{levels[lesson.id] && <Levels id={lesson.id} best={best} />}</section>;
}
// shortcut: the short animation of lessons without a video, remove it when all 12 videos are made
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
  const [whole] = useState(all), first = level === 'hell' || (lesson && !level) ? -1 : 0; // the list of mistakes gets shorter while it is played, so keep the first one
  const [items, setItems] = useState(whole), [at, setAt] = useState(first), [take, setTake] = useState(0), [marks, setMarks] = useState<boolean[]>([]), again = items !== whole;
  const home = lesson ?? LISTEN, top = useRef<HTMLDivElement>(null), last = marks[at], over = marks.length > at && at >= 0;
  const hell = level === 'hell' && !again, lives = (list: boolean[]) => HEARTS - list.filter(m => !m).length, dead = hell && lives(marks) < 1, [late, setLate] = useState(false), [quiet, setQuiet] = useState(-1); // quiet: the question whose sound is over
  // Easy: the rule can be opened on every question. Medium: on one question.
  const [ruleAt, setRuleAt] = useState<number[]>([]), canRule = !!lesson && (level === 'easy' || (level === 'medium' && (!ruleAt.length || ruleAt.includes(at))));
  useEffect(() => { if (at >= 0) { top.current?.focus({ preventScroll: true }); scrollTo({ top: 0 }); } }, [at]);
  const done = (right: boolean, clock = false) => {
    if (over) return;
    setLate(clock);
    const next = [...marks, right]; setMarks(next); onAnswer(items[at].key, right);
    if (!again && (next.length === whole.length || (hell && lives(next) < 1))) onEnd?.(next, whole.length); // saved with the last answer, so closing the page loses nothing
  };
  const start = (list: Asked[]) => { setItems(list); setMarks([]); setQuiet(-1); setAt(list === whole ? first : 0); setTake(take + 1); setRuleAt([]); };
  const Back = level ? <a className="gm-back" href={`#${home.id}`}>← {home.title}</a> : <a className="gm-back" href="#">← All lessons</a>;
  if (at < 0 && level) return <>{Back}<section className="gm-stage hell"><h2>Hell <Flame /></h2><Hearts n={HEARTS} /><p className="gm-big">3 hearts. No hints.</p><p>{lesson ? 'First you get time to read. Then the clock gives you' : 'The clock waits while the sound plays. Then you get time to look at the words, and'} 60 to 120 seconds to answer. Big questions get more. A wrong answer costs one heart. Finish with a heart left to win the flame.</p><button className="gm-go" onClick={() => setAt(0)}>I’m ready</button></section></>;
  if (at < 0) { const First = hasVideo(lesson!.id) ? Watch : See; return <>{Back}<First lesson={lesson!} best={best} onGo={() => setAt(0)} /></>; }

  if (at >= items.length) {
    const good = marks.filter(Boolean).length, n = stars(score90(good, items.length)), missed = items.filter((_, i) => marks[i] === false), begin = !lesson && onEnd ? lessons.find(l => missed.some(q => q.key.startsWith(l.id + ':'))) ?? lessons[0] : null;
    if (level && !again) {
      const won = score90(good, whole.length) >= CLEAR, up = LEVELS[LEVELS.findIndex(v => v.id === level) + 1], name = LEVELS.find(v => v.id === level)!.name;
      return <>{Back}<section className={`gm-stage end ${hell ? 'hell' : ''}`} role="status">{won && <Confetti n={60} />}<h2>{won ? (hell ? 'You beat Hell!' : `${name} cleared!`) : dead ? 'No hearts left' : 'Nearly there'}</h2>{won && hell && <span className="gm-prize"><Flame /></span>}<p className="gm-big">{good} of {whole.length} right</p>{!won && !dead && <p>{Math.ceil(whole.length * 0.8)} right answers clear this level.</p>}
        <div className="gm-row">{won && up && <a className="gm-go" href={`#${home.id}-${up.id}`}>Go to {up.name}</a>}{missed.length > 0 && <button className={won && up ? 'gm-soft' : 'gm-go'} onClick={() => start(missed)}>Try my {missed.length === 1 ? 'mistake' : `${missed.length} mistakes`} again</button>}<button className="gm-soft" onClick={() => start(whole)}>Play {name} again</button><a className="gm-soft" href="#">All lessons</a></div></section></>;
    }
    return <>{Back}<section className="gm-stage end" role="status">{n > 1 && <Confetti n={60} />}<h2>{begin ? 'Your starting place' : again || !lesson ? 'Mistakes checked' : n === 3 ? 'Brilliant!' : n === 2 ? 'Well done!' : 'Good start!'}</h2>{!again && lesson && <Stars n={n} />}<p className="gm-big">{good} of {items.length} right</p>
      {begin ? <><p>{missed.length ? `Begin with lesson ${lessons.indexOf(begin) + 1}: “${begin.title}”. You can open any lesson you like.` : 'You know the basics. Play the lessons to win all the stars.'}</p><div className="gm-row"><a className="gm-go" href={`#${begin.id}`}>Start lesson {lessons.indexOf(begin) + 1}</a></div></>
        : <div className="gm-row">{missed.length > 0 && <button className="gm-go" onClick={() => start(missed)}>Try my {missed.length === 1 ? 'mistake' : `${missed.length} mistakes`} again</button>}{lesson ? <><button className="gm-soft" onClick={() => start(whole)}>Play the lesson again</button><Link className="gm-soft" href={practiceHref(lesson.practice)}>Practise {lesson.practiceName}</Link></> : <a className="gm-soft" href="#">All lessons</a>}</div>}{lesson && levels[lesson.id] && <Levels id={lesson.id} best={best} />}</section></>;
  }
  const { item, tag } = items[at];
  return <>{Back}<div className="gm-bar" ref={top} tabIndex={-1} aria-label={`Question ${at + 1} of ${items.length}`}><span>{at + 1}/{items.length}</span><div><i className={level} style={{ width: `${(marks.length / items.length) * 100}%` }} /></div>{hell ? <Hearts n={lives(marks)} /> : level && <b className={`gm-lv ${level}`}>{LEVELS.find(v => v.id === level)!.name}</b>}</div>
    {hell && <Fuse key={at} item={item} hold={item.k === 'hear' && quiet !== at} stop={over} onEnd={() => done(false, true)} />}
    <section className={`gm-stage ${hell ? 'hell' : ''} ${over ? (last ? 'yes' : 'no') : ''}`} key={`${take}-${at}`}>{tag && <p className="gm-pte">Like the real test: {tag}</p>}
      <Play item={item} done={right => done(right)} over={over} hint={!level || level === 'easy' || level === 'medium'} fall={level ? FALL[level] : undefined} onSound={busy => setQuiet(busy ? -1 : at)} />{over && last && <Confetti n={18} />}
      {!over && canRule && (ruleAt.includes(at) ? <ul className="gm-points">{lesson!.points.map(([rule, example]) => <li key={rule}>{rule}<b>{example}</b></li>)}</ul> : <button className="gm-hintgo" onClick={() => setRuleAt([...ruleAt, at])}>{level === 'medium' ? 'Use my one hint' : 'Show a hint'}</button>)}</section>
    <Foot over={over} right={last} late={late} n={at} why={item.why} next={dead || at + 1 === items.length ? 'See my result' : 'Next'} onNext={() => setAt(dead ? items.length : at + 1)} /></>;
}

/** All the games mixed. It goes on until the third wrong answer. */
function HellRun({ best, onAnswer, onEnd }: { best: number; onAnswer: (key: string, right: boolean) => void; onEnd: (right: number) => void }) {
  const [before, setBefore] = useState(best), [sound, setSound] = useState(true), [items, setItems] = useState<Asked[]>([]), [at, setAt] = useState(0), [marks, setMarks] = useState<boolean[]>([]), [late, setLate] = useState(false), [wait, setWait] = useState(true), [quiet, setQuiet] = useState(-1), top = useRef<HTMLDivElement>(null);
  const good = marks.filter(Boolean).length, lives = HEARTS - (marks.length - good), over = marks.length > at, last = marks[at], round = Math.floor(at / 5) + 1;
  const more = useMemo(() => (wait && lives > 0 ? runRound(round, items.map(q => q.key), sound) : []), [wait, round, sound]); // eslint-disable-line react-hooks/exhaustive-deps
  const Back = <a className="gm-back" href="#">← All lessons</a>, ended = lives < 1 || (wait && !more.length);
  useEffect(() => { if (!wait) { top.current?.focus({ preventScroll: true }); scrollTo({ top: 0 }); } }, [at, wait]);
  const done = (right: boolean, clock = false) => { if (over) return; const next = [...marks, right], ok = next.filter(Boolean).length; setLate(clock); setMarks(next); onAnswer(items[at].key, right); if (next.length - ok >= HEARTS) onEnd(ok); };
  const begin = (withSound = sound) => { setItems([...items, ...(withSound === sound ? more : runRound(round, [], withSound))]); setSound(withSound); setWait(false); };
  const again = () => { setBefore(Math.max(before, good)); setItems([]); setMarks([]); setAt(0); setQuiet(-1); setWait(true); };
  if (wait && ended) return <>{Back}<section className="gm-stage end hell" role="status">{good > before && <Confetti n={60} />}<h2>{good > before ? 'New best!' : 'Run over'}</h2>{good > before && <span className="gm-prize"><Flame /></span>}<p className="gm-big">{good} right, round {Math.ceil(marks.length / 5)}</p>{before > 0 && <p>{good > before ? `Your old best was ${before}.` : `Your best is ${before}.`}</p>}<p>The questions you missed come back tomorrow in My mistakes.</p><div className="gm-row"><button className="gm-go" onClick={again}>Run again</button><a className="gm-soft" href="#">All lessons</a></div></section></>;
  if (wait) return <>{Back}<section className="gm-stage hell" key={round}><h2>{at ? `Round ${round}` : <>Hell Run <Flame /></>}</h2><Hearts n={lives} /><p className="gm-big">{at ? `${good} right so far.` : 'All games mixed. 5 questions in each round.'}</p><p>{at ? `The clock is now ${(round - 1) * 5} seconds shorter. Big questions still get more time.` : `You get time to read, then 60 to 120 seconds to answer. Every round is harder and has a shorter clock. The third wrong answer ends the run.`}</p><div className="gm-row"><button className="gm-go" onClick={() => begin(at ? sound : true)}>{at ? 'Go' : 'Start'}</button>{!at && <button className="gm-soft" onClick={() => begin(false)}>Start with no sound</button>}</div></section></>;
  const { item } = items[at];
  return <>{Back}<div className="gm-bar" ref={top} tabIndex={-1} aria-label={`Round ${round}, question ${(at % 5) + 1} of 5, ${good} right`}><span>Round {round}</span><div><i className="hell" style={{ width: `${((marks.length - (round - 1) * 5) / 5) * 100}%` }} /></div><Hearts n={lives} /></div>
    <Fuse key={at} item={item} hold={item.k === 'hear' && quiet !== at} secs={runSeconds(round, item)} stop={over} onEnd={() => done(false, true)} />
    <section className={`gm-stage hell ${over ? (last ? 'yes' : 'no') : ''}`} key={`q${at}`}><Play item={item} done={right => done(right)} over={over} hint={false} fall={FALL.hell} onSound={busy => setQuiet(busy ? -1 : at)} />{over && last && <Confetti n={18} />}</section>
    <Foot over={over} right={last} late={late} n={at} why={item.why} next={lives < 1 ? 'See my result' : 'Next'} onNext={() => { if (lives < 1 || (at + 1) % 5 === 0) setWait(true); if (lives > 0) setAt(at + 1); }} /></>;
}
