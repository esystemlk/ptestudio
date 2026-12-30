'use client';
// Word Rain, Keep It Going, Link Up, Mistake Hunt, Type It, Time Dial, Stack It and Squeeze It.
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { huntParts, TIMES, type Item } from '@/lib/grammar';
import { moved as moveTo, useOrderDrag } from '@/lib/use-order-drag';

/** done is called once, with whether the answer was right. over can also come from the clock, before the student has finished. */
export interface Props<K extends Item['k']> { item: Extract<Item, { k: K }>; done: (right: boolean) => void; over: boolean }
export const shuffle = <T,>(list: T[]) => { const a = [...list]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
export const Order = ({ text }: { text: string }) => <p className="gm-order">{text}</p>;
export const isCalm = () => matchMedia('(prefers-reduced-motion: reduce)').matches || document.body.classList.contains('motion-off');
/** The button that was pressed is gone, so the keyboard goes on with the next one. */
function useNextFocus(step: unknown, find: string) {
  const box = useRef<HTMLDivElement>(null), first = useRef(true);
  useEffect(() => { if (first.current) { first.current = false; return; } if (document.activeElement === document.body) box.current?.querySelector<HTMLElement>(find)?.focus({ preventScroll: true }); }, [step, find]);
  return box;
}

/** fall: seconds from the top to the ground. */
export function Rain({ item, done, over, fall }: Props<'rain'> & { fall: number }) {
  const [list] = useState(() => shuffle(item.words)), [on, setOn] = useState(false), [calm, setCalm] = useState(false), [hit, setHit] = useState<number[]>([]), [bad, setBad] = useState<number[]>([]);
  const state = useRef({ hit: [] as number[], bad: 0, lost: 0, ended: false }), good = list.filter(w => w[1]).length, gap = Math.max(fall * 0.15, (25 - fall) / (list.length - 1)); // the rain lasts 25 seconds or more
  const settle = (all = false) => { const s = state.current; if (s.ended || (!all && s.hit.length + s.lost < good)) return; s.ended = true; done(good - s.hit.length + s.bad < 2); };
  const tap = (i: number) => { const s = state.current; if (over || s.ended || s.hit.includes(i) || bad.includes(i)) return; if (list[i][1]) { s.hit.push(i); setHit([...s.hit]); } else { s.bad++; setBad([...bad, i]); } if (!calm) settle(); };
  if (over) return <><Order text={item.ask} /><div className="gm-tray" role="group" aria-label="The answers">{list.filter(w => w[1]).map(w => { const got = hit.includes(list.indexOf(w)); return <span key={w[0]} className={`gm-tile ${got ? 'is-right' : 'other'}`}>{w[0]}{!got && <small>missed</small>}</span>; })}</div>
    {bad.length > 0 && <p className="gm-small">Not these: {bad.map(i => list[i][0]).join(', ')}</p>}</>;
  if (!on) return <><Order text="Word Rain" /><p className="gm-big">{item.ask}</p><p className="gm-small">Catch {good} words before they land. You may miss one.</p><button className="gm-go" onClick={() => { setCalm(isCalm()); setOn(true); }}>I’m ready</button></>;
  return <><Order text={item.ask} />
    <div className={`gm-rain ${calm ? 'calm' : ''}`} role="group" aria-label="Words">{list.map(([w], i) => <button key={w} className={hit.includes(i) ? 'hit' : bad.includes(i) ? 'bad' : ''} style={{ '--fall': `${fall}s`, '--wait': `${i * gap}s` } as React.CSSProperties} onPointerDown={() => tap(i)} onClick={() => tap(i)}
      onAnimationEnd={e => { if (e.animationName === 'gm-rain' && list[i][1] && !state.current.hit.includes(i)) { state.current.lost++; settle(); } }}><span className={`gm-tile ${hit.includes(i) ? 'gm-lime' : 'other'}`}>{w}</span></button>)}</div>
    {calm ? <button className="gm-go" onClick={() => settle(true)}>Check</button> : <p className="gm-small" role="status">{hit.length} of {good} caught{bad.length ? `, ${bad.length} wrong` : ''}</p>}</>;
}

export function Chain({ item, done, over }: Props<'chain'>) {
  const spots = item.parts.flatMap((p, i) => (p.length > 1 ? [i] : [])), [choices] = useState(() => item.parts.map(p => shuffle(p))), [n, setN] = useState(0), [wrong, setWrong] = useState('');
  const won = n === spots.length, shown = item.parts.slice(0, won ? undefined : spots[n]), box = useNextFocus(n, '.gm-tray button'), end = item.end ?? '.';
  const say = (w: string) => { if (over || wrong) return; if (w !== item.parts[spots[n]][0]) { setWrong(w); done(false); } else { setN(n + 1); if (n + 1 === spots.length) done(true); } };
  return <div className="gm-build" ref={box}><Order text="Keep it going. Which words come next?" />
    <div className={`gm-line ${over ? (won ? 'is-right' : 'is-wrong') : ''}`} aria-live="polite">{shown.map((p, i) => <span key={i} className={`gm-tile ${p.length > 1 ? 'gm-lime' : 'other'}`}>{p[0]}</span>)}{won ? <b className="gm-end">{end}</b> : wrong ? <span className="gm-tile broken">{wrong}</span> : <span className="gm-next" aria-label="next words">?</span>}</div>
    <div className="gm-steps" aria-hidden="true">{spots.map((s, i) => <i key={s} className={i < n ? 'on' : ''} />)}</div>
    {over ? !won && <p className="gm-answer">{item.parts.map(p => p[0]).join(' ') + end}</p> : !won && <div className="gm-tray" key={n} role="group" aria-label="Next words">{choices[spots[n]].map(w => <button key={w} className="gm-tile gm-sky" onClick={() => say(w)}>{w}</button>)}</div>}</div>;
}

type End = { side: 0 | 1; i: number };
export function LinkUp({ item, done, over }: Props<'link'>) {
  const [cols] = useState(() => { const all = item.pairs.map((_, i) => i); return [shuffle(all), shuffle(all)]; }), [made, setMade] = useState<number[]>([]), [hand, setHand] = useState<End | null>(null), [bad, setBad] = useState<End[]>([]);
  const [lines, setLines] = useState<{ i: number; d: string }[]>([]), [pull, setPull] = useState(''), box = useRef<HTMLDivElement>(null), miss = useRef(0), moved = useRef(false), stop = useRef(() => {});
  const show = over ? item.pairs.map((_, i) => i) : made;
  const place = (side: number, i: number) => { const e = box.current!.querySelector<HTMLElement>(`[data-end="${side}-${i}"]`)!; return [e.offsetLeft + (side ? 0 : e.offsetWidth), e.offsetTop + e.offsetHeight / 2]; };
  const curve = ([x, y]: number[], [a, b]: number[]) => `M${x} ${y}C${(x + a) / 2} ${y} ${(x + a) / 2} ${b} ${a} ${b}`;
  useLayoutEffect(() => { const draw = () => setLines(show.map(i => ({ i, d: curve(place(0, i), place(1, i)) }))); draw(); const o = new ResizeObserver(draw); o.observe(box.current!); return () => o.disconnect(); }, [show.length]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => () => stop.current(), []);
  const join = (a: End, b: End) => {
    setHand(null); if (over || a.side === b.side || made.includes(a.i) || made.includes(b.i)) return;
    if (a.i !== b.i) { miss.current++; setBad([a, b]); return; }
    const next = [...made, a.i]; setMade(next); setBad([]); if (next.length === item.pairs.length) done(miss.current < 2);
  };
  const down = (me: End) => (e: React.PointerEvent) => {
    if (e.button || over || made.includes(me.i)) return;
    stop.current(); moved.current = false; const id = e.pointerId, x = e.clientX, y = e.clientY;
    const move = (m: PointerEvent) => { if (m.pointerId !== id || (!moved.current && Math.hypot(m.clientX - x, m.clientY - y) < 7)) return; moved.current = true; const r = box.current!.getBoundingClientRect(); setPull(curve(place(me.side, me.i), [m.clientX - r.left, m.clientY - r.top])); };
    const up = (m: PointerEvent) => { if (m.pointerId !== id) return; const to = moved.current && m.type === 'pointerup' ? document.elementFromPoint(m.clientX, m.clientY)?.closest<HTMLElement>('[data-end]')?.dataset.end : null; stop.current(); setPull(''); if (to) { const [s, i] = to.split('-').map(Number); join(me, { side: s as 0 | 1, i }); } };
    stop.current = () => { removeEventListener('pointermove', move); removeEventListener('pointerup', up); removeEventListener('pointercancel', up); stop.current = () => {}; };
    addEventListener('pointermove', move); addEventListener('pointerup', up); addEventListener('pointercancel', up);
  };
  const is = (list: End[], me: End) => list.some(b => b.side === me.side && b.i === me.i);
  return <><Order text="Draw a line between the partners. Or tap one, then tap the other." />
    <div className="gm-link" ref={box}><svg aria-hidden="true">{lines.map(l => <path key={l.i} d={l.d} pathLength={1} className={made.includes(l.i) ? 'on' : 'late'} />)}{pull && <path d={pull} className="pull" />}</svg>
      {cols.map((col, s) => <div key={s} role="group" aria-label={s ? 'Second part' : 'First part'}>{col.map(i => { const me: End = { side: s as 0 | 1, i }, ok = made.includes(i); return <button key={i} type="button" data-end={`${s}-${i}`} className={`${ok ? 'is-right' : ''} ${hand && is([hand], me) ? 'on' : ''} ${is(bad, me) ? 'shake' : ''}`} aria-pressed={!!hand && is([hand], me)} aria-label={ok ? `${item.pairs[i][s]}, joined with ${item.pairs[i][1 - s]}` : undefined} disabled={over} onPointerDown={down(me)}
        onClick={e => { if (moved.current && e.detail) { moved.current = false; return; } if (ok) return; setBad([]); if (hand && hand.side !== me.side) join(hand, me); else setHand(hand?.i === i ? null : me); }}>{item.pairs[i][s]}</button>; })}</div>)}</div>
    <p className="gm-small gm-hint" role="status">{!over && bad.length ? 'Those two are not partners. Try again.' : ''}</p></>;
}

export function Hunt({ item, done, over }: Props<'hunt'>) {
  const [parts] = useState(() => huntParts(item.text).map(p => ({ ...p, pick: shuffle(p.options.slice(1)) }))), total = parts.filter(p => p.options.length).length, [found, setFound] = useState<number[]>([]), [open, setOpen] = useState(-1), [bad, setBad] = useState(''), slips = useRef(0), box = useNextFocus(open, '.gm-tray button, .gm-word');
  const slip = (what: string) => { slips.current++; setBad(what); if (slips.current >= Math.max(total, 1)) done(false); };
  const tap = (i: number, w: string) => { if (over || found.includes(i)) return; if (parts[i].options.length) { setBad(''); setOpen(i); } else { setOpen(-1); slip(`“${w}” is right. Look again.`); } };
  const mend = (w: string) => { if (over) return; if (w !== parts[open].options[1]) { slip(`“${w}” does not fit here.`); return; } const next = [...found, open]; setFound(next); setOpen(-1); setBad(''); if (next.length === total) done(true); };
  return <div className="gm-build" ref={box}><Order text={total === 1 ? 'Mistake Hunt. Find the mistake and tap it.' : `Mistake Hunt. Find ${total} mistakes. Tap each one.`} />
    <p className="gm-text gm-paper">{parts.map((p, i) => { const ok = found.includes(i), fix = p.options[1]; return <span key={i}>{ok ? <b className="mended">{fix}</b> : over && fix ? <b className="late"><s>{p.options[0]}</s> {fix}</b>
      : (p.options[0] ?? p.text).split(' ').map((w, j) => <span key={j}>{j > 0 && ' '}<button className={`gm-word ${open === i ? 'open' : ''}`} disabled={over} onClick={() => tap(i, w.replace(/[.,;]/g, ''))}>{w}</button></span>)}{p.options.length > 0 && p.text}{' '}</span>; })}</p>
    {!over && <><div className="gm-steps" role="img" aria-label={`${found.length} of ${total} found`}>{Array.from({ length: total }, (_, i) => <i key={i} className={i < found.length ? 'on' : ''} />)}</div>
      <div className="gm-tray" key={open} role="group" aria-label="Choose the right word">{open >= 0 && parts[open].pick.map(w => <button key={w} className="gm-tile gm-sky" onClick={() => mend(w)}>{w}</button>)}</div>
      <p className="gm-small gm-hint" role="status">{bad}</p></>}</div>;
}

/** hint: the first letter is given. */
export function TypeIt({ item, done, over, hint }: Props<'type'> & { hint: boolean }) {
  const start = hint ? item.answer[0] : '', [text, setText] = useState(start), [tries, setTries] = useState(0), input = useRef<HTMLInputElement>(null), [a, b] = item.text.split('{}'), right = text === item.answer;
  useEffect(() => { if (matchMedia('(pointer: fine)').matches) input.current?.focus({ preventScroll: true }); }, []);
  const check = () => {
    if (over || text.length < item.answer.length) return;
    if (right || tries) { done(right); return; }
    let keep = 0; while (text[keep] === item.answer[keep]) keep++; // the letters after the first mistake fall out
    setText(text.slice(0, Math.max(keep, start.length))); setTries(1); input.current?.focus({ preventScroll: true });
  };
  return <form className="gm-build" onSubmit={e => { e.preventDefault(); check(); }}><Order text="Type the missing word." />
    <p className="gm-text">{a}<span className="gm-blank" aria-label="gap" />{b}</p>{item.from && <p className="gm-from">Use the word <b>{item.from}</b></p>}
    <label className={`gm-boxes ${over ? (right ? 'is-right' : 'is-wrong') : ''}`}><span className="sr-only">The missing word, {item.answer.length} letters</span>{Array.from({ length: item.answer.length }, (_, i) => <i key={`${tries}${i}${text[i] ?? ''}`} aria-hidden="true" className={text[i] ? 'on' : i === text.length ? 'now' : ''}>{text[i]}</i>)}
      <input ref={input} value={text} disabled={over} maxLength={item.answer.length} autoComplete="off" autoCorrect="off" autoCapitalize="none" spellCheck={false} onChange={e => { const v = e.target.value.toLowerCase().replace(/[^a-z]/g, ''); setText(v.startsWith(start) ? v : start); }} /></label>
    {over ? !right && <p className="gm-answer">{a}{item.answer}{b}</p> : <><p className="gm-small gm-hint" role="status">{tries ? 'The wrong letters fell out. One more try.' : ''}</p><button className="gm-go" disabled={text.length < item.answer.length}>Check</button></>}</form>;
}

/** First turn the dial to the right time, then choose the verb. The second slip ends the question. */
export function Dial({ item, done, over }: Props<'dial'>) {
  const [choices] = useState(() => item.turns.map(t => shuffle(t.options))), [n, setN] = useState(0), [at, setAt] = useState(-1), [set, setSet] = useState(false), [pull, setPull] = useState<number | null>(null), [bad, setBad] = useState(''), slips = useRef(0), box = useNextFocus(`${n}${set}`, '.gm-tray button, .gm-when button');
  const turn = item.turns[n], full = (t: typeof turn) => t.text.split('{}');
  const slip = (what: string) => { setBad(what); if (++slips.current > 1) done(false); };
  const point = (i: number) => { if (over || set) return; setAt(i); if (i === turn.when) { setSet(true); setBad(''); } else slip(`Not ${TIMES[i].toLowerCase()}. Look at the time words.`); };
  const say = (w: string) => { if (over) return; if (w !== turn.options[0]) { slip(`“${w}” does not fit here.`); return; } setBad(''); setN(n + 1); if (n + 1 === item.turns.length) done(true); else { setSet(false); setAt(-1); } };
  const angle = (e: React.PointerEvent) => { const r = e.currentTarget.getBoundingClientRect(); return Math.max(-89, Math.min(89, Math.atan2(e.clientX - r.left - r.width / 2, r.top + r.height * 0.9 - e.clientY) * 180 / Math.PI)); };
  if (over) return <><Order text="Time Dial" /><ul className="gm-turns">{item.turns.map((t, i) => <li key={t.text} className={i < n ? 'is-right' : 'is-wrong'}><small>{TIMES[t.when]}</small>{full(t)[0]}<b>{t.options[0]}</b>{full(t)[1]}</li>)}</ul></>;
  return <div className="gm-build" ref={box}><Order text={set ? 'Now choose the verb.' : 'When is it? Turn the dial, or tap a time.'} />
    <p className="gm-card turn" key={n} aria-live="polite"><span>{full(turn)[0]}<span className="gm-blank" aria-label="gap" />{full(turn)[1]}</span></p>
    <svg className="gm-dial" viewBox="0 0 300 160" aria-hidden="true" onPointerDown={e => { if (set || e.button) return; e.currentTarget.setPointerCapture(e.pointerId); setPull(angle(e)); }} onPointerMove={e => { if (pull !== null) setPull(angle(e)); }} onPointerUp={e => { if (pull === null) return; setPull(null); point(Math.floor((angle(e) + 90) / 60)); }} onPointerCancel={() => setPull(null)}>
      {['M30 144A120 120 0 0 1 90 40', 'M90 40A120 120 0 0 1 210 40', 'M210 40A120 120 0 0 1 270 144'].map((d, i) => <path key={d} d={d} className={at === i ? (set ? 'is-right' : 'is-wrong') : ''} />)}
      <g style={{ transform: `rotate(${pull ?? (at < 0 ? -84 : (at - 1) * 60)}deg)` }} className={pull === null ? '' : 'held'}><path d="M150 144V52" /><circle cx="150" cy="56" r="11" /></g><circle cx="150" cy="144" r="14" /></svg>
    <div className="gm-when" role="group" aria-label="Time">{TIMES.map((t, i) => <button key={t} disabled={set} className={at === i ? (set ? 'is-right' : 'is-wrong') : ''} onClick={() => point(i)}>{t}</button>)}</div>
    <div className="gm-tray dialled" key={`v${n}`} role="group" aria-label="Verbs">{set && choices[n].map(w => <button key={w} className="gm-tile gm-sky" onClick={() => say(w)}>{w}</button>)}</div>
    <p className="gm-small gm-hint" role="status">{bad || `Sentence ${n + 1} of ${item.turns.length}`}</p></div>;
}

export function Stack({ item, done, over }: Props<'stack'>) {
  const right = item.lines.map((_, i) => String(i)), [ids, setIds] = useState(() => { let s = shuffle(right); while (s.join() === right.join()) s = shuffle(right); return s; }), good = ids.join() === right.join();
  // When it is over the cards slide to their right places. The colours show which ones were right before.
  const d = useOrderDrag(over ? right : ids, setIds), go = (id: string, by: number) => { const from = ids.indexOf(id), to = from + by; if (!over && to >= 0 && to < ids.length) setIds(moveTo(ids, from, to)); };
  return <div className="gm-build"><Order text="Put the sentences in order. Drag them, or tap the arrows." />
    <div className="gm-stack" role="group" aria-label="Sentences to put in order">{d.dom.map(id => { const { onPointerDown, ...card } = d.item(id), plain = item.lines[Number(id)].replaceAll('*', ''); return <div key={id} className={over ? (ids[Number(id)] === id ? 'is-right' : 'is-wrong') : ''} {...card} onPointerDown={over ? undefined : onPointerDown}>
      <b>{d.place(id) + 1}</b><p>{over ? item.lines[Number(id)].split('*').map((t, i) => (i % 2 ? <mark key={i}>{t}</mark> : t)) : plain}</p>
      {!over && <><span className="gm-moves">{[-1, 1].map(by => <button key={by} type="button" aria-label={`Move ${by < 0 ? 'up' : 'down'}: ${plain}`} disabled={!d.place(id) ? by < 0 : d.place(id) === ids.length - 1 && by > 0} onClick={() => go(id, by)}><svg viewBox="0 0 24 24" aria-hidden="true"><path d={by < 0 ? 'M5 15l7-7 7 7' : 'M5 9l7 7 7-7'} /></svg></button>)}</span><span data-handle className="gm-grip" aria-hidden="true"><svg viewBox="0 0 16 24">{[5, 12, 19].flatMap(y => [4, 12].map(x => <circle key={`${x}-${y}`} cx={x} cy={y} r="1.9" />))}</svg></span></>}</div>; })}</div>
    <p className="sr-only" role="status">{d.said}</p>
    {!over ? <button className="gm-go" onClick={() => done(good)}>Check</button> : !good && <p className="gm-small">This is the right order. The bright words point back.</p>}</div>;
}

/** The second word that must stay ends the question. */
export function Squeeze({ item, done, over }: Props<'squeeze'>) {
  const parts = huntParts(item.text), extra = parts.filter(p => p.options.length).length, [cut, setCut] = useState<number[]>([]), [bad, setBad] = useState(''), slips = useRef(0), box = useNextFocus(cut.length, '.gm-word:not(:disabled)');
  const kept = parts.map((p, i) => (p.options.length ? (cut.includes(i) ? '' : p.options[0]) : p.text)), first = kept.findIndex(Boolean), words = kept.join(' ').split(' ').filter(Boolean).length, won = cut.length === extra;
  const tap = (i: number, w: string) => { if (over || cut.includes(i)) return; if (parts[i].options.length) { const next = [...cut, i]; setCut(next); setBad(''); if (next.length === extra) done(true); return; } setBad(`Keep “${w.replace(/[.,;]/g, '')}”. The sentence needs it.`); if (++slips.current > 1) done(false); };
  const cap = (w: string, on: boolean) => (on ? w[0].toUpperCase() + w.slice(1) : w);
  return <div className="gm-build" ref={box}><Order text="Squeeze It. Tap the words you can take out." />
    <p className={`gm-text gm-paper gm-squeeze ${over ? (won ? 'is-right' : 'is-wrong') : ''}`}>{parts.map((p, i) => { const gone = cut.includes(i), spare = p.options.length > 0;
      return <span key={i}>{(spare ? p.options[0] : p.text).split(' ').map((w, j) => <span key={j} className={gone ? 'gone' : ''} aria-hidden={gone || undefined}>{(i > 0 || j > 0) && ' '}{over ? (spare ? <s>{w}</s> : cap(w, i === first && !j)) : <button className="gm-word" disabled={gone} onClick={() => tap(i, w)}>{cap(w, i === first && !j)}</button>}</span>)}{spare && p.text}</span>; })}</p>
    <div className="gm-steps" role="img" aria-label={`${cut.length} of ${extra} cuts`}>{Array.from({ length: extra }, (_, i) => <i key={i} className={i < cut.length ? 'on' : ''} />)}</div>
    {over ? !won && <p className="gm-answer">{(t => cap(t, true))(parts.filter(p => !p.options.length || p.text).reduce((a, p) => (p.options.length ? a + p.text : `${a} ${p.text}`), '').trim())}</p> : <p className="gm-small gm-hint" role="status">{bad || `${words} words. Cut ${extra - cut.length} more ${extra - cut.length === 1 ? 'part' : 'parts'}.`}</p>}</div>;
}
