'use client';
import { useEffect, useRef, useState } from 'react';
import { buildText, isBuilt, TIMES, type Item, type Kind } from '@/lib/grammar';
import { Chain, Dial, Hunt, LinkUp, Order, Rain, shuffle, Squeeze, Stack, TypeIt, type Props } from './more-games';
import { useTiles } from './use-tiles';

const KINDS: Kind[] = ['noun', 'verb', 'adjective', 'adverb'];
/** A basket for a kind of word has the colour of that kind. Any other basket has a colour that means nothing. */
const paint = (name: string, i: number) => KINDS.find(k => k === name.toLowerCase()) ?? ['gm-sky', 'gm-lime'][i % 2];

/** hint: Type It gives the first letter. fall: seconds a word needs to land in Word Rain. */
export function Play({ item, done, over, hint = true, fall = 7, onSound }: { item: Item; done: (right: boolean) => void; over: boolean; hint?: boolean; fall?: number; onSound?: (busy: boolean) => void }) {
  const p = { done, over };
  switch (item.k) {
    case 'build': return <Build item={item} {...p} />;
    case 'drop': case 'bridge': return <Drop item={item} {...p} />;
    case 'pick': return <Pick item={item} {...p} />;
    case 'fix': return <Fix item={item} {...p} />;
    case 'sort': return <Sort item={item} {...p} />;
    case 'time': return <Time item={item} {...p} />;
    case 'speed': return <Speed item={item} {...p} />;
    case 'rain': return <Rain item={item} {...p} fall={fall} />;
    case 'chain': return <Chain item={item} {...p} />;
    case 'link': return <LinkUp item={item} {...p} />;
    case 'hunt': return <Hunt item={item} {...p} />;
    case 'type': return <TypeIt item={item} {...p} hint={hint} />;
    case 'hear': return <Hear item={item} {...p} onSound={onSound} />;
    case 'dial': return <Dial item={item} {...p} />;
    case 'stack': return <Stack item={item} {...p} />;
    case 'squeeze': return <Squeeze item={item} {...p} />;
  }
}

/** need: how many tiles make the sentence, when some of them do not belong. */
function Build({ item, done, over, need = item.tiles.length, ok = line => isBuilt(item, line), order = 'Build the sentence. Tap the tiles in order, or drag them.', answer = buildText(item.tiles.map(t => t[0]), item.end), children }: Props<'build'> & { need?: number; ok?: (line: number[]) => boolean; order?: string; answer?: string; children?: React.ReactNode }) {
  const all = item.tiles.map((_, i) => i);
  const [tray] = useState(() => { let s = shuffle(all); while (isBuilt(item, s)) s = shuffle(all); return s; }), [line, setLine] = useState<number[]>([]), right = ok(line), box = useRef<HTMLDivElement>(null);
  // The tile that was pressed is gone, so the keyboard goes on with the next one.
  useEffect(() => { if (line.length && document.activeElement === document.body) box.current?.querySelector<HTMLElement>('.gm-tray button, .gm-go')?.focus({ preventScroll: true }); }, [line]);
  const put = (t: number, at = line.length) => { if (over || (!line.includes(t) && line.length === need)) return; const rest = line.filter(x => x !== t), was = line.indexOf(t); setLine([...rest.slice(0, was >= 0 && was < at ? at - 1 : at), t, ...rest.slice(was >= 0 && was < at ? at - 1 : at)]); };
  const tile = useTiles((t, place) => { if (place === 'tray') { if (!over) setLine(line.filter(x => x !== t)); } else put(t, place === 'line' ? line.length : Number(place)); });
  const show = (t: number) => <><i aria-hidden="true" />{item.tiles[t][0]}</>;
  return <div className="gm-build" ref={box}><Order text={order} />{children}
    <div className={`gm-line ${over ? (right ? 'is-right' : 'is-wrong') : ''}`} data-drop="line" role="group" aria-label="Your sentence">{line.map((t, i) => <button key={t} className={`gm-tile ${item.tiles[t][1]}`} data-drop={i} disabled={over} aria-label={`${item.tiles[t][0]}. Take it out`} {...tile(t, () => !over && setLine(line.filter(x => x !== t)))}>{show(t)}</button>)}{!line.length && <span>Your sentence starts here</span>}{line.length > 0 && <b className="gm-end">{item.end ?? '.'}</b>}</div>
    {over ? !right && <p className="gm-answer">{answer}</p> : <><div className="gm-tray" data-drop="tray" role="group" aria-label="Words to use">{tray.map(t => line.includes(t) ? <span key={t} className="gm-tile hole" aria-hidden="true">{item.tiles[t][0]}</span> : <button key={t} className={`gm-tile ${item.tiles[t][1]}`} {...tile(t, () => put(t))}>{show(t)}</button>)}</div>
      <button className="gm-go" disabled={line.length < need} onClick={() => done(right)}>Check</button></>}</div>;
}

/** Listen and Build: the same tiles, but the sentence is heard. */
function Hear({ item, done, over, onSound }: Props<'hear'> & { onSound?: (busy: boolean) => void }) {
  const heard = item.text.split(' '), tiles = [...heard, ...item.extra].map((w, i): [string, Kind] => [i || w === 'I' ? w : w.toLowerCase(), 'other']);
  return <Build item={{ k: 'build', tiles, why: item.why }} done={done} over={over} need={heard.length} ok={line => line.map(t => tiles[t][0]).join(' ') === tiles.slice(0, heard.length).map(t => t[0]).join(' ')} answer={`${item.text}.`}
    order={`Listen. Then build the sentence with ${heard.length} words.${item.extra.length ? ` ${item.extra.length} words do not belong.` : ''}`}><Player clip={item.clip} plays={over ? 0 : item.plays} onSound={onSound} /></Build>;
}
/** plays: 0 is no limit. onSound: true while the sound loads or plays, so a clock can wait. */
export function Player({ clip, plays, onSound, folder = 'grammar' }: { clip: string; plays: number; folder?: string; onSound?: (busy: boolean) => void }) {
  const audio = useRef<HTMLAudioElement>(null), [on, setOn] = useState(false), [used, setUsed] = useState(0), [note, setNote] = useState(''), left = plays ? plays - used : 1;
  const play = (rate: number) => {
    const a = audio.current; if (!a) return;
    if (a.error) a.load();
    onSound?.(true); a.currentTime = 0; a.playbackRate = rate;
    a.play().then(() => { setNote(''); setUsed(n => n + 1); }).catch((e: Error) => { if (e.name === 'AbortError') return; if (used) onSound?.(false); setNote(e.name === 'NotAllowedError' ? 'Tap the button to hear the sentence.' : 'The sound did not load. Check your internet, then tap the button again.'); });
  };
  useEffect(() => { const a = audio.current, t = setTimeout(() => play(1), 700); return () => { clearTimeout(t); a?.pause(); }; }, []); // eslint-disable-line react-hooks/exhaustive-deps
  return <div className="gm-player"><audio ref={audio} src={`/${folder}/audio/${clip}.mp3`} preload="auto" onPlaying={() => setOn(true)} onPause={() => setOn(false)} onEnded={() => { setOn(false); onSound?.(false); }} />
    <span className={`gm-bars ${on ? 'on' : ''}`} aria-hidden="true">{Array.from({ length: 13 }, (_, i) => <i key={i} style={{ '--i': (i * 5) % 7 } as React.CSSProperties} />)}</span>
    <div className="gm-row"><button type="button" className="gm-soft" disabled={on || left < 1} onClick={() => play(1)}>{used ? 'Hear it again' : 'Hear it'}</button>{!plays && <button type="button" className="gm-soft" disabled={on} onClick={() => play(0.7)}>Slowly</button>}</div>
    <p className="gm-small gm-hint" role="status">{note || (plays ? (left > 0 ? `You can hear it ${left} more ${left === 1 ? 'time' : 'times'}.` : 'No more plays. Trust your ear.') : '')}</p></div>;
}

/** Drop the word, and Bridge: the same game with a different picture. */
function Drop({ item, done, over }: Props<'drop' | 'bridge'>) {
  const [words] = useState(() => shuffle(item.options)), [pick, setPick] = useState(-1), [a, b] = item.text.split('{}'), right = words[pick] === item.options[0], bridge = item.k === 'bridge';
  const choose = (i: number) => { if (over || pick >= 0) return; setPick(i); done(words[i] === item.options[0]); };
  const tile = useTiles((t, place) => place === 'gap' && choose(t));
  const gap = <span className={`gm-gap ${over ? (right ? 'is-right' : 'is-wrong') : ''}`} data-drop="gap" aria-label={over ? undefined : 'gap'}>{over ? <>{!right && pick >= 0 && <s>{words[pick]}</s>}<b>{item.options[0]}</b></> : bridge ? '?' : ' '}</span>;
  return <><Order text={bridge ? 'Which word joins the two ideas?' : 'Drag the right word into the gap, or tap it.'} />
    {bridge ? <div className="gm-bridge"><span>{a.trim()}</span>{gap}<span>{b.trim()}</span></div> : <p className="gm-text">{a}{gap}{b}</p>}
    <div className="gm-tray" role="group" aria-label="Words to choose from">{words.map((w, i) => <button key={w} className={`gm-tile ${bridge ? 'link' : 'gm-sky'} ${i === pick ? 'hole' : ''}`} disabled={over} {...tile(i, () => choose(i))}>{w}</button>)}</div></>;
}

function Pick({ item, done, over }: Props<'pick'>) {
  const [words] = useState(() => shuffle(item.options)), [pick, setPick] = useState(-1);
  return <><Order text={item.ask} /><div className="gm-picks">{words.map((w, i) => <button key={w} className={`gm-pick ${over ? (w === item.options[0] ? 'is-right' : i === pick ? 'is-wrong' : 'off') : ''}`} disabled={over} onClick={() => { setPick(i); done(w === item.options[0]); }}><b aria-hidden="true">{'ABCD'[i]}</b>{w}</button>)}</div></>;
}

function Fix({ item, done, over }: Props<'fix'>) {
  const [pick, setPick] = useState(-1);
  return <><Order text="One word is wrong. Tap it." />
    <p className="gm-text">{item.text.split(' ').map((w, i) => <span key={i}><button className={`gm-word ${over ? (i === item.wrong ? 'found' : i === pick ? 'is-wrong' : '') : ''}`} disabled={over} onClick={() => { setPick(i); done(i === item.wrong); }}>{w}</button>{' '}</span>)}</p>
    {over && <p className="gm-answer flip">{item.right}</p>}</>;
}

function Sort({ item, done, over }: Props<'sort'>) {
  const [words] = useState(() => shuffle(item.words.map((_, i) => i))), [home, setHome] = useState<number[]>([]), [hand, setHand] = useState(-1), [bad, setBad] = useState(-1), miss = useRef(0);
  const throwIn = (t: number, basket: number) => {
    if (over || t < 0 || home.includes(t)) return;
    setHand(-1);
    if (item.words[t][1] !== basket) { miss.current++; setBad(t); return; }
    const next = [...home, t]; setHome(next); setBad(-1); if (next.length === item.words.length) done(miss.current < 2);
  };
  const tile = useTiles((t, place) => throwIn(t, Number(place)));
  return <><Order text="Drag each word into the right basket. Or tap a word, then tap its basket." />
    <div className="gm-tray" role="group" aria-label="Words to sort">{words.filter(t => !home.includes(t)).map(t => <button key={t} className={`gm-tile other ${hand === t ? 'on' : ''} ${bad === t ? 'shake' : ''}`} aria-pressed={hand === t} {...tile(t, () => { setHand(hand === t ? -1 : t); setBad(-1); })}>{item.words[t][0]}</button>)}{over && <span className="gm-small">All sorted{miss.current ? `, with ${miss.current} wrong ${miss.current === 1 ? 'throw' : 'throws'}` : ' at the first try'}.</span>}</div>
    <p className="gm-small gm-hint" role="status">{bad >= 0 ? `${item.words[bad][0]} does not go there. Try another basket.` : ''}</p>
    <div className="gm-baskets">{item.baskets.map((name, b) => <button key={name} className={`gm-basket ${paint(name, b)} ${hand >= 0 ? 'ready' : ''}`} data-drop={b} disabled={over} onClick={() => throwIn(hand, b)}><b>{name}</b><span>{home.filter(t => item.words[t][1] === b).map(t => <em key={t}>{item.words[t][0]}</em>)}</span></button>)}</div></>;
}

function Time({ item, done, over }: Props<'time'>) {
  const [pick, setPick] = useState(-1);
  const choose = (i: number) => { if (over || pick >= 0) return; setPick(i); done(i === item.when); };
  const tile = useTiles((_, place) => choose(Number(place)));
  return <><Order text="When is it? Drag the sentence onto the time line, or tap a time." />
    <div className="gm-tray one"><button className="gm-tile verb" disabled={over} {...tile(0, () => {})}>{item.text}</button></div>
    <div className="gm-time">{TIMES.map((t, i) => <button key={t} data-drop={i} disabled={over} className={over ? (i === item.when ? 'is-right' : i === pick ? 'is-wrong' : '') : ''} onClick={() => choose(i)}><i aria-hidden="true" />{t}</button>)}</div></>;
}

const SECONDS = 90;
function Speed({ item, done, over }: Props<'speed'>) {
  const [cards] = useState(() => shuffle(item.cards)), [at, setAt] = useState(-1), [left, setLeft] = useState(SECONDS), [combo, setCombo] = useState(0), [best, setBest] = useState(0), [said, setSaid] = useState<boolean[]>([]), good = said.filter(Boolean).length, ended = useRef(false);
  const finish = (n: number) => { if (!ended.current) { ended.current = true; done(n >= 7); } };
  const running = at >= 0 && !over;
  useEffect(() => { if (!running) return; const end = Date.now() + SECONDS * 1000, t = setInterval(() => setLeft(Math.max(0, Math.ceil((end - Date.now()) / 1000))), 200); return () => clearInterval(t); }, [running]);
  useEffect(() => { if (running && left === 0) finish(good); }); // the clock ran out
  const say = (yes: boolean) => {
    const ok = yes === !cards[at][1], next = [...said, ok], run = ok ? combo + 1 : 0;
    setSaid(next); setCombo(run); setBest(Math.max(best, run)); if (next.length === cards.length) finish(next.filter(Boolean).length); else setAt(at + 1);
  };
  if (over) { const missed = cards.filter((_, i) => !said[i]);
    return <><Order text="Speed round finished" /><p className="gm-count"><b>{good}</b> of {cards.length} right<span>Best run: {best}</span></p>{missed.length > 0 && <ul className="gm-missed">{missed.map(([t, r]) => <li key={t}>{r ? <><s>{t}</s> <b>{r}</b></> : <><b>{t}</b> This one is right.</>}</li>)}</ul>}</>; }
  if (at < 0) return <><Order text="Speed round" /><p className="gm-big">10 sentences. {SECONDS} seconds. Right or wrong?</p><button className="gm-go" onClick={() => setAt(0)}>I’m ready</button></>;
  return <><div className="gm-clock"><span style={{ transform: `scaleX(${left / SECONDS})` }} /><b role="timer">{left}</b></div>
    <p className={`gm-combo ${combo > 1 ? 'on' : ''}`} key={`c${combo}`}>{combo > 1 ? `${combo} in a row!` : `Card ${at + 1} of ${cards.length}`}</p>
    <p className="gm-card" key={at} aria-live="polite">{cards[at][0]}</p>
    <div className="gm-two"><button className="no" onClick={() => say(false)}>Wrong</button><button className="yes" onClick={() => say(true)}>Right</button></div></>;
}
