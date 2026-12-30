// What every grammar video uses: the times of the words, movement, sounds, word tiles and the camera.
// A video is only a function of time, so pause, back, slow and the MP4 files all show the same picture.
import type { CSSProperties, ReactNode } from 'react';
import type { Kind } from '@/lib/grammar';
import { videos } from '@/lib/grammar-video';
import { times } from '@/lib/grammar-video-times';

/* ---- time ---- */
const plain = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, '');
export interface Said { clip: string; say: string; words: string[]; starts: number[]; at: number; secs: number; step: number }
export function timeline(id: string) {
  let at = 0.5;
  const lines: Said[] = videos[id].flatMap((step, s) => step.map(([say, wait = 0.6], i) => ({ say, wait, s, first: s > 0 && i === 0 }))).map(({ say, wait, s, first }, n) => {
    const clip = `${id}-${n + 1}`, [secs, starts] = times[clip], line = { clip, say, words: say.split(' '), starts, at: at += first ? 0.4 : 0, secs, step: s };
    at += secs + wait;
    return line;
  });
  /** When the voice says this word. Lines count from 1. nth: 1 is the second time the word is in the line. */
  const cue = (line: number, word?: string, nth = 0) => {
    const l = lines[line - 1]; if (!word) return l.at;
    const found = l.words.flatMap((w, i) => (plain(w) === plain(word) ? [i] : []))[nth];
    if (found === undefined) throw new Error(`${l.clip} has no "${word}"`);
    return l.at + l.starts[found];
  };
  return { lines, cue, end: at };
}
export type Timeline = ReturnType<typeof timeline>;

/* ---- movement ---- */
type Ease = (x: number) => number;
export const out: Ease = x => 1 - (1 - x) ** 3;
export const inOut: Ease = x => (x < 0.5 ? 4 * x ** 3 : 1 - (2 - 2 * x) ** 3 / 2);
export const fall: Ease = x => x * x;
export const back: Ease = x => 1 + 2.7 * (x - 1) ** 3 + 1.7 * (x - 1) ** 2;
export const spring: Ease = x => 1 - Math.exp(-6.5 * x) * Math.cos(11 * x);
export const mix = (a: number, b: number, k: number) => a + (b - a) * k;

export interface Pose { x: number; y: number; s: number; r: number; o: number; sx: number; sy: number }
export type Move = [at: number, to: Partial<Pick<Pose, 'x' | 'y' | 's' | 'r' | 'o'>>, secs?: number, ease?: Ease];
/** Movement at the time t. calm: no movement, everything goes straight to its place. */
export function motion(t: number, calm: boolean) {
  const k = (at: number, secs = 0.5, ease: Ease = out) => (t < at ? 0 : calm || t >= at + secs ? 1 : ease((t - at) / secs));
  const place = (time: number, from: Partial<Pose>, moves: Move[]) => {
    const p = { x: 0, y: 0, s: 1, r: 0, o: 1, ...from };
    for (const [at, to, secs = 0.6, ease = back] of moves) {
      if (time < at) continue;
      const q = calm || time >= at + secs ? 1 : ease((time - at) / secs);
      for (const key of Object.keys(to) as (keyof typeof to)[]) p[key] = mix(p[key], to[key]!, q);
    }
    return p;
  };
  return {
    t, calm, k,
    /** Go from place to place. Fast moves stretch and lean by themselves. */
    path(from: Partial<Pose>, ...moves: Move[]): Pose {
      const p = place(t, from, moves), was = place(t - 0.03, from, moves), vx = calm ? 0 : (p.x - was.x) / 0.03, vy = calm ? 0 : (p.y - was.y) / 0.03;
      const pull = Math.min(0.22, Math.hypot(vx, vy) / 9000) * (Math.abs(vx) > Math.abs(vy) ? 1 : -1);
      return { ...p, r: p.r + Math.max(-11, Math.min(11, vx * 0.005)), sx: 1 + pull, sy: 1 - pull };
    },
    /** A soft body hits something: use as `squash` of a tile. */
    hit: (...ats: number[]) => (calm ? 0 : ats.reduce((n, at) => n + (t < at || t > at + 1 ? 0 : 0.24 * Math.exp(-6 * (t - at)) * Math.cos(20 * (t - at))), 0)),
    /** One jump, as a height. */
    hop: (at: number, high = 40, secs = 0.42) => (calm || t < at || t > at + secs ? 0 : -high * Math.sin((Math.PI * (t - at)) / secs)),
    shake: (at: number, secs = 0.6, far = 14) => (calm || t < at || t > at + secs ? 0 : far * Math.sin((t - at) * 48) * (1 - (t - at) / secs)),
    /** Slow floating, so a waiting thing is alive. */
    float: (far = 8, speed = 1, turn = 0) => (calm ? 0 : far * Math.sin(t * speed * 2 + turn)),
    between: (from: number, to: number) => t >= from && t < to,
  };
}
export type Motion = ReturnType<typeof motion>;

/* ---- drawing ---- */
/** The page of a video. Phones get a tall one. */
export const SIZE = { wide: { w: 1600, h: 900 }, tall: { w: 900, h: 1200 } };
export interface SceneProps { m: Motion; wide: boolean }
export interface VideoFile { Scene: (p: SceneProps) => ReactNode; sounds: [at: number, sound: Sound][] }

let ruler: CanvasRenderingContext2D | null = null;
const known: Record<string, number> = {};
/** Width of a word in the Grammar font. The font must be loaded first. */
export const textWidth = (text: string, size: number) => (known[text] ??= ((ruler ??= document.createElement('canvas').getContext('2d')!).font = "600 100px 'Grammar'", ruler.measureText(text).width / 100)) * size;
export const tileWidth = (text: string, size: number) => textWidth(text, size) + size * 1.24;
/** The middle of every tile when they stand in a row. */
export function row(words: string[], size: number, middle: number, gap = size * 0.3) {
  const all = words.map(w => tileWidth(w, size)); let x = middle - (all.reduce((a, b) => a + b, 0) + gap * (all.length - 1)) / 2;
  return all.map(w => { const at = x + w / 2; x += w + gap; return at; });
}
const put = (p: Partial<Pose>, squash = 0): CSSProperties => ({ opacity: p.o, transform: `translate(${p.x ?? 0}px,${p.y ?? 0}px) translate(-50%,-50%) rotate(${p.r ?? 0}deg) scale(${(p.s ?? 1) * (p.sx ?? 1) * (1 + squash)},${(p.s ?? 1) * (p.sy ?? 1) * (1 - squash)})` });

/** A word. mood: red when it is wrong, lime when it is right, dim when it is not important now. */
export const Tile = ({ p, kind = 'other', size = 66, squash, mood = '', children }: { p: Pose; kind?: Kind; size?: number; squash?: number; mood?: '' | 'bad' | 'good' | 'dim'; children: ReactNode }) => (p.o < 0.01 || p.s < 0.01 ? null : <span className={`gv-tile ${kind} ${mood}`} style={{ fontSize: size, ...put(p, squash) }}>{children}</span>);
/** Big words on the stage. */
export const Text = ({ p, size, colour = '#fff', stamp = false, children }: { p: Partial<Pose>; size: number; colour?: string; stamp?: boolean; children: ReactNode }) => ((p.o ?? 1) < 0.01 ? null : <b className={`gv-text ${stamp ? 'stamp' : ''}`} style={{ fontSize: size, color: colour, ...put(p) }}>{children}</b>);
/** Everything inside moves together. The camera looks at x, y; s is the zoom. */
export const Camera = ({ p, wide, children }: { p: Pose; wide: boolean; children: ReactNode }) => { const { w, h } = SIZE[wide ? 'wide' : 'tall']; return <div className="gv-layer" style={{ transform: `translate(${w / 2}px,${h / 2}px) scale(${p.s}) translate(${-p.x}px,${-p.y}px)` }}>{children}</div>; };
/** Lines and shapes. They can go outside the page. */
export const Draw = ({ children, o = 1 }: { children: ReactNode; o?: number }) => (o < 0.01 ? null : <svg className="gv-draw" width="1" height="1" style={{ opacity: o }}>{children}</svg>);
const FLOORS = ['#54175e', '#3a1583', '#4a1cab', '#1f2b8f', '#33107a'];
/** The ground. A new colour opens like a circle when a new step starts. */
export function Floor({ m, time, wide }: { m: Motion; time: Timeline; wide: boolean }) {
  const { w, h } = SIZE[wide ? 'wide' : 'tall'], starts = FLOORS.map((_, s) => (s ? time.lines.find(l => l.step === s)!.at - 0.45 : -9));
  return <Draw><rect x="-500" y="-500" width={w + 1000} height={h + 1000} fill={FLOORS[Math.max(0, starts.filter(at => m.t >= at).length - 2)]} />{starts.map((at, s) => (m.t < at || m.t > (starts[s + 1] ?? 999) + 0.9 ? null : <circle key={s} cx={w / 2} cy={h / 2} r={m.k(at, 0.8, inOut) * 1500} fill={FLOORS[s]} stroke="#1a1240" strokeWidth={m.k(at, 0.8, inOut) < 1 ? 26 : 0} />))}</Draw>;
}
/** The 5 second ring of "Your turn". */
export function Ring({ m, at, secs = 5, x, y, r = 78 }: { m: Motion; at: number; secs?: number; x: number; y: number; r?: number }) {
  const left = at + secs - m.t; if (m.t < at || left <= -0.3) return null;
  const n = Math.max(1, Math.ceil(left)), beat = m.calm ? 0 : Math.max(0, 1 - (n - left) * 5), s = Math.min(m.k(at, 0.35, back), left < 0 ? 1 + left / 0.3 : 1);
  return <><Draw><g transform={`translate(${x} ${y}) scale(${s}) rotate(-90)`}><circle r={r} fill="#1a1240" /><circle r={r} fill="none" stroke="#6b4bb0" strokeWidth="16" /><circle r={r} fill="none" stroke="#c5f04a" strokeWidth="16" strokeLinecap="round" pathLength="1" strokeDasharray={`${Math.max(0, left / secs)} 1`} /></g></Draw><Text p={{ x, y, s: s * (1 + beat * 0.35) }} size={r}>{n}</Text></>;
}

/* ---- sounds, made here ---- */
export type Sound = 'pop' | 'snap' | 'whoosh' | 'thud' | 'wrong' | 'tick' | 'chime';
let hiss: AudioBuffer | null = null;
export function play(ctx: BaseAudioContext, sound: Sound, when = ctx.currentTime) {
  const all = ctx.createGain(); all.gain.value = 0.5; all.connect(ctx.destination);
  const tone = (type: OscillatorType, from: number, to: number, start: number, secs: number, loud: number) => {
    const o = ctx.createOscillator(), g = ctx.createGain(), at = when + start; o.type = type;
    o.frequency.setValueAtTime(from, at); o.frequency.exponentialRampToValueAtTime(to, at + secs);
    g.gain.setValueAtTime(0.0001, at); g.gain.exponentialRampToValueAtTime(loud, at + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, at + secs);
    o.connect(g).connect(all); o.start(at); o.stop(at + secs + 0.02);
  };
  const air = (from: number, to: number, secs: number, loud: number, sharp: number) => {
    if (hiss?.sampleRate !== ctx.sampleRate) { hiss = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate); const d = hiss.getChannelData(0); let seed = 7; for (let i = 0; i < d.length; i++) { seed = (seed * 16807) % 2147483647; d[i] = seed / 1073741823 - 1; } }
    const n = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(); n.buffer = hiss; f.type = 'bandpass'; f.Q.value = sharp;
    f.frequency.setValueAtTime(from, when); f.frequency.exponentialRampToValueAtTime(to, when + secs);
    g.gain.setValueAtTime(0.0001, when); g.gain.exponentialRampToValueAtTime(loud, when + secs * 0.35); g.gain.exponentialRampToValueAtTime(0.0001, when + secs);
    n.connect(f).connect(g).connect(all); n.start(when); n.stop(when + secs);
  };
  if (sound === 'pop') tone('sine', 300, 760, 0, 0.09, 0.16);
  if (sound === 'snap') { tone('triangle', 1500, 420, 0, 0.05, 0.16); tone('sine', 210, 110, 0.01, 0.1, 0.2); }
  if (sound === 'whoosh') air(380, 2100, 0.34, 0.16, 1.1);
  if (sound === 'thud') tone('sine', 170, 52, 0, 0.17, 0.34);
  if (sound === 'wrong') { tone('triangle', 233, 208, 0, 0.17, 0.15); tone('triangle', 175, 147, 0.16, 0.26, 0.15); }
  if (sound === 'tick') tone('sine', 920, 860, 0, 0.05, 0.08);
  if (sound === 'chime') [784, 988, 1318].forEach((hz, i) => tone('sine', hz, hz, i * 0.075, 0.5, 0.1));
}
