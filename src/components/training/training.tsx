'use client';
// The training parts: the map, a part, a level, Daily 10 and old mistakes. No AI. PTE Studio and smartlabs.lk have the same files in this folder.
import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { score90 } from '@/lib/grammar';
import { LEVELS, type LevelId } from '@/lib/grammar-levels';
import { askedFor, CLEAR, cleared, daily, PARTS, ready as comeBack, remember, type Ask, type Best, type Heard, type Memory, type Part } from '@/lib/training';
import { Confetti, Flame, Foot, Hearts, HEARTS } from '../grammar/grammar';
import { Meet, StepPlay, type Extra, type Kept } from './games';
import '../grammar/grammar.css';
import './training.css';

interface Props { uid: string; /** Best score of each level, 0 to 90. */ best: Best; onDone: (id: string, score: number) => void; practiceHref: (task: string) => string }
interface Store extends Kept { memory: Memory; /** Words with a wrong ending or spelling, and what was typed. */ slips: Record<string, string>; daily: string }
const EMPTY: Store = { memory: {}, slips: {}, daily: '', wpm: 140, drafts: {} };
const today = () => new Date().toLocaleDateString('en-CA');
const Pic = ({ name }: { name: string }) => <img className="tr-pic" src={`/studio/${name}.webp`} alt="" />; // eslint-disable-line @next/next/no-img-element

export function Training({ uid, best, onDone, practiceHref }: Props) {
  // The part is in the address (#words-easy), so the phone's Back button works.
  const [id, setId] = useState(''), [store, setStore] = useState(EMPTY), latest = useRef(store), key = `training-${uid}`;
  useEffect(() => { const read = () => { setId(location.hash.slice(1)); scrollTo(0, 0); }; read(); addEventListener('hashchange', read); return () => removeEventListener('hashchange', read); }, []);
  useEffect(() => { try { latest.current = { ...EMPTY, ...JSON.parse(localStorage.getItem(key) ?? '{}') }; } catch { latest.current = EMPTY; } setStore(latest.current); }, [key]);
  // shortcut: mistakes, speed and drafts stay in this browser, save them to the account when students use a second device
  const keep = (s: Partial<Store>) => { latest.current = { ...latest.current, ...s }; setStore(latest.current); try { localStorage.setItem(key, JSON.stringify(latest.current)); } catch { /* storage is off or full: kept until the page closes */ } };
  const onAnswer = (k: string, right: boolean) => keep({ memory: remember(latest.current.memory, k, right, today()) });
  const onHeard = (list: Heard[]) => { const slips = { ...latest.current.slips }; for (const h of list) { const w = h.word.toLowerCase(); if (h.slip === 'ending' || h.slip === 'spelling') slips[w] = h.typed!; else if (w && !h.slip) delete slips[w]; } keep({ slips: Object.fromEntries(Object.entries(slips).slice(-40)) }); };
  const extra: Extra = { kept: store, keep, onHeard }, old = comeBack(store.memory, today()), [name, level] = id.split('-'), part = PARTS.find(p => p.id === name), run = { onAnswer, extra, practiceHref };
  const score = (marks: boolean[], of: number) => onDone(id, score90(marks.filter(Boolean).length, of));
  return <div className="gm tr">{part && askedFor(id).length ? <Run key={id} make={() => askedFor(id)} part={part} level={level as LevelId} onEnd={score} {...run} />
    : part && level === 'try' ? <Run key={id} make={() => askedFor(`${name}-easy`).slice(0, 1)} part={part} {...run} />
    : part ? <Home part={part} best={best} slips={store.slips} practiceHref={practiceHref} />
    : id === 'daily' ? <Run key={id} make={() => daily(best, latest.current.memory)} title="Daily 10" onEnd={(marks, of) => { keep({ daily: today() }); score(marks, of); }} {...run} />
    : id === 'mistakes' ? <Old key={id} list={old} {...run} />
    : <Map best={best} store={store} old={old.length} />}</div>;
}
/** The list gets shorter while it is played, so this keeps the one that was opened. */
function Old({ list, ...run }: { list: Ask[]; onAnswer: (key: string, right: boolean) => void; extra: Extra; practiceHref: Props['practiceHref'] }) {
  const [open, setOpen] = useState(list); // empty for a moment: the browser's list is read after the page opens
  useEffect(() => { if (!open.length && list.length) setOpen(list); }, [open, list]);
  return open.length ? <Run make={() => open} title="My mistakes" {...run} /> : <><a className="gm-back" href="#">← All parts</a><section className="gm-stage"><Pic name="pip/finished" /><h2>Nothing to repeat today</h2><a className="gm-go" href="#">All parts</a></section></>;
}

const Pips = ({ id, best }: { id: string; best: Best }) => { const won = LEVELS.filter(v => cleared(best, id, v.id)); return <span className="gm-pips" role="img" aria-label={`${won.length} of 4 levels cleared`}>{LEVELS.map(v => <i key={v.id} className={won.includes(v) ? v.id : ''} />)}{cleared(best, id, 'hell') && <Flame />}</span>; };

function Map({ best, store, old }: { best: Best; store: Store; old: number }) {
  const later = Object.keys(store.memory).length - old;
  return <><header className="gm-hero tr-hero"><div><h1>Training <em>for PTE</em></h1><p>{store.daily === today() ? 'Today’s 10 is done. You can play it again with new questions.' : 'Ten short questions from all parts. The parts with your mistakes come more often. Free.'}</p><div className="gm-start"><a className="gm-go" href="#daily">{store.daily === today() ? 'Play another 10' : 'Start Daily 10'}</a></div></div><Pic name={store.daily === today() ? 'pip/finished' : 'pip/plan'} /></header>
    {old + later > 0 && <section className="gm-review"><div><h2>My mistakes</h2><p>{old ? `${old} ${old === 1 ? 'question is' : 'questions are'} back today.` : `${later} ${later === 1 ? 'question comes' : 'questions come'} back later.`} They come back after 1, 3 and 7 days.</p></div>{old > 0 && <a className="gm-go" href="#mistakes">Train them</a>}</section>}
    <ol className="tr-map">{PARTS.map(p => <li key={p.id}><a href={`#${p.id}`} style={{ background: p.colour }}><Pic name={`team/${p.who}-hello`} /><strong>{p.name}</strong><span>{p.line}</span><Pips id={p.id} best={best} /></a></li>)}</ol></>;
}

function Home({ part, best, slips, practiceHref }: { part: Part; best: Best; slips: Store['slips']; practiceHref: Props['practiceHref'] }) {
  const words = Object.entries(slips);
  return <><a className="gm-back" href="#">← All parts</a><section className="gm-stage"><Pic name={`team/${part.who}-work`} /><h2>{part.name}</h2><ol className="tr-how">{part.how.map(h => <li key={h}>{h}</li>)}</ol><p className="gm-order">Helps with: {part.helps}</p><a className="gm-go" href={`#${part.id}-try`}>Try one first</a>
    <nav className="gm-levels" aria-label="Levels"><p>Choose a level</p>{LEVELS.map(v => { const n = askedFor(`${part.id}-${v.id}`).length; return <a key={v.id} className={v.id} href={`#${part.id}-${v.id}`}><b>{v.name}{v.id === 'hell' && <Flame />}</b><span>{cleared(best, part.id, v.id) ? 'Cleared' : v.id === 'hell' ? `${n} tasks, 3 hearts` : `${n} tasks`}</span></a>; })}</nav>
    {part.id === 'ears' && words.length > 0 && <div className="tr-slips"><h3>My spelling list</h3><p>A word leaves when you type it right in a sentence.</p><ul>{words.map(([w, typed]) => <li key={w}><b>{w}</b> <s>{typed}</s></li>)}</ul></div>}
    <Link className="gm-hintgo tr-link" href={practiceHref(part.practice)}>Practise {part.practiceName} with real questions</Link></section></>;
}

/** A level, a first try, Daily 10 or old mistakes. */
function Run({ make, part, level, title, onAnswer, onEnd, extra, practiceHref }: { make: () => Ask[]; part?: Part; level?: LevelId; title?: string; onAnswer: (key: string, right: boolean) => void; onEnd?: (marks: boolean[], of: number) => void; extra: Extra; practiceHref: Props['practiceHref'] }) {
  const [whole, setWhole] = useState(make), [items, setItems] = useState(whole), [at, setAt] = useState(level === 'hell' ? -1 : 0), [take, setTake] = useState(0), [marks, setMarks] = useState<boolean[]>([]), [why, setWhy] = useState(''), [met, setMet] = useState(''), top = useRef<HTMLDivElement>(null);
  const again = items !== whole, over = at >= 0 && marks.length > at, last = marks[at], hell = level === 'hell' && !again, lives = (m: boolean[]) => HEARTS - m.filter(x => !x).length, dead = hell && lives(marks) < 1, first = !level && !title;
  const back = level || first ? `#${part!.id}` : '#', Back = <a className="gm-back" href={back}>← {part?.name ?? 'All parts'}</a>;
  useEffect(() => { if (at >= 0) { top.current?.focus({ preventScroll: true }); scrollTo({ top: 0 }); } }, [at]);
  const start = (list: Ask[], fresh = false) => { if (fresh) setWhole(list); setItems(list); setMarks([]); setAt(0); setMet(''); setTake(take + 1); };
  const done = (right: boolean, more = '') => { if (over) return; const next = [...marks, right], { step } = items[at]; setMarks(next); setWhy(more || (step.k === 'play' ? step.item.why : step.why)); if (!first) onAnswer(items[at].key, right); if (!again && (next.length === whole.length || (hell && lives(next) < 1))) onEnd?.(next, whole.length); };
  if (at < 0) return <>{Back}<section className="gm-stage hell"><h2>Hell <Flame /></h2><Hearts n={HEARTS} /><p className="gm-big">3 hearts. No hints.</p><p>The hardest words and the longest sentences. There is no clock here. A wrong answer costs one heart.</p><button className="gm-go" onClick={() => setAt(0)}>I’m ready</button></section></>;
  if (at >= items.length) {
    const good = marks.filter(Boolean).length, missed = items.filter((_, i) => marks[i] === false), won = score90(good, items.length) >= CLEAR && !dead, up = level && LEVELS[LEVELS.findIndex(v => v.id === level) + 1], name = LEVELS.find(v => v.id === level)?.name;
    return <>{Back}<section className={`gm-stage end ${hell ? 'hell' : ''}`} role="status">{won && <Confetti n={60} />}<Pic name={part ? `team/${part.who}-${won ? 'right' : 'think'}` : won ? 'pip/finished' : 'pip/tomorrow'} />
      <h2>{first ? 'That is how it works' : again ? 'Mistakes checked' : dead ? 'No hearts left' : level ? (won ? (hell ? 'You beat Hell!' : `${name} cleared!`) : 'Nearly there') : won ? 'Well done!' : 'Good work!'}</h2><p className="gm-big">{good} of {items.length} right</p>
      {level && !again && !won && !dead && <p>{Math.ceil(whole.length * CLEAR / 90)} right answers clear this level.</p>}{!first && missed.length > 0 && <p>What you missed comes back tomorrow.</p>}
      <div className="gm-row">{first ? <a className="gm-go" href={`#${part!.id}-easy`}>Start Easy</a> : <>{won && up && !again && <a className="gm-go" href={`#${part!.id}-${up.id}`}>Go to {up.name}</a>}{missed.length > 0 && <button className={won && up ? 'gm-soft' : 'gm-go'} onClick={() => start(missed)}>Try my {missed.length === 1 ? 'mistake' : `${missed.length} mistakes`} again</button>}{title === 'Daily 10' ? <button className="gm-soft" onClick={() => start(make(), true)}>Play another 10</button> : level && <button className="gm-soft" onClick={() => start(whole)}>Play {name} again</button>}</>}
        {part && <Link className="gm-soft" href={practiceHref(part.practice)}>Practise {part.practiceName}</Link>}<a className="gm-soft" href="#">All parts</a></div></section></>;
  }
  const { key, step } = items[at], animal = PARTS.find(p => key.startsWith(p.id + '-'))!, bar = <div className="gm-bar" ref={top} tabIndex={-1} aria-label={`Question ${at + 1} of ${items.length}`}><span>{at + 1}/{items.length}</span><div><i className={level} style={{ width: `${(marks.length / items.length) * 100}%` }} /></div>{hell ? <Hearts n={lives(marks)} /> : level ? <b className={`gm-lv ${level}`}>{LEVELS.find(v => v.id === level)!.name}</b> : !first && <b className="gm-lv" style={{ background: animal.colour }}>{animal.name}</b>}</div>;
  if (step.k === 'play' && step.meet && met !== key) return <>{Back}{bar}<Meet words={step.meet} onGo={() => setMet(key)} /></>;
  return <>{Back}{bar}<section className={`gm-stage ${hell ? 'hell' : ''} ${over ? (last ? 'yes' : 'no') : ''}`} key={`${take}-${at}`}><StepPlay step={step} done={done} over={over} hint={!hell && level !== 'hard'} extra={extra} />{over && last && <Confetti n={18} />}</section>
    <Foot over={over} right={last} late={false} n={at} why={why} next={dead || at + 1 === items.length ? 'See my result' : 'Next'} onNext={() => setAt(dead ? items.length : at + 1)} /></>;
}
