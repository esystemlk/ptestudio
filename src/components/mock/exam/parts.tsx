'use client';
import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import './exam.css';

// Shared pieces of the mock exam screens. PTE Studio and smartlabs.lk have the same files in this folder.
const PATHS = {
  check: 'M5 12l5 5L20 7', okc: 'M12 3a9 9 0 100 18 9 9 0 000-18M8 12l3 3 5-6', xc: 'M12 3a9 9 0 100 18 9 9 0 000-18M9 9l6 6M15 9l-6 6', x: 'M6 6l12 12M18 6L6 18',
  minus: 'M12 3a9 9 0 100 18 9 9 0 000-18M8 12h8', dots: 'M12 3a9 9 0 100 18 9 9 0 000-18M8 12h.01M12 12h.01M16 12h.01', info: 'M12 3a9 9 0 100 18 9 9 0 000-18M12 8v5M12 16h.01',
  clock: 'M12 3a9 9 0 100 18 9 9 0 000-18M12 7v5l3 2', timer: 'M12 6a8 8 0 100 16 8 8 0 000-16M12 10v4M9 2h6', right: 'M9 6l6 6-6 6', left: 'M15 6l-6 6 6 6', up: 'M6 15l6-6 6 6', down: 'M6 9l6 6 6-6',
  clip: 'M8 5H6v16h12V5h-2M9 3h6v4H9z', head: 'M4 15v-3a8 8 0 0116 0v3M4 15h3v6H5a1 1 0 01-1-1zM20 15h-3v6h2a1 1 0 001-1z', key: 'M3 6h18v12H3zM7 10h.01M11 10h.01M15 10h.01M7 14h10',
  mute: 'M4 9v6h4l5 4V5L8 9zM17 9l4 6M21 9l-4 6', wifi: 'M3 9a14 14 0 0118 0M6 13a9 9 0 0112 0M9 16.500a4 4 0 016 0M12 20h.01', globe: 'M12 3a9 9 0 100 18 9 9 0 000-18M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18',
  save: 'M5 3h11l3 3v15H5zM8 3v6h7V3M8 21v-7h8v7', vol: 'M4 9v6h4l5 4V5L8 9zM16 9a4 4 0 010 6M18.500 6.500a8 8 0 010 11', spk: 'M4 9v6h4l5 4V5L8 9z', play: 'M8 5l11 7-11 7z', stop: 'M6 6h12v12H6z',
  copy: 'M9 9h11v12H9zM5 15H4V3h11v2', cut: 'M6 3l12 14M18 3L6 17M6 17a2.500 2.500 0 100 5 2.500 2.500 0 000-5M18 17a2.500 2.500 0 100 5 2.500 2.500 0 000-5', skip: 'M6 5l9 7-9 7zM18 5v14', flag: 'M5 21V4h13l-3 5 3 5H5', edit: 'M5 3h14v10M5 3v18h7M9 8h6M9 12h4M15 20l5-5',
  grip: 'M9 5h.01M15 5h.01M9 10h.01M15 10h.01M9 15h.01M15 15h.01M9 20h.01M15 20h.01', mic: 'M12 3a3 3 0 013 3v5a3 3 0 01-6 0V6a3 3 0 013-3M6 11a6 6 0 0012 0M12 17v4', book: 'M12 6c-3-2-6-2-9-1v14c3-1 6-1 9 1 3-2 6-2 9-1V5c-3-1-6-1-9 1zM12 6v14',
  ear: 'M7 9a5 5 0 0110 0c0 4-4 4-4 8a3 3 0 01-5 2M10 9a2 2 0 014 0', bulb: 'M9 18h6M10 21h4M12 3a6 6 0 00-4 10c1 1 1 2 1 3h6c0-1 0-2 1-3a6 6 0 00-4-10', list: 'M4 6l1 1 2-2M10 6h10M4 12l1 1 2-2M10 12h10M10 18h10M4 18h2',
  home: 'M4 11l8-7 8 7v10h-6v-6h-4v6H4z', star: 'M12 3l3 6 6 1-4.500 4.500L18 21l-6-3-6 3 1.500-6.500L3 10l6-1z',
};
export type IconName = keyof typeof PATHS;
export const Ic = ({ n, c = '' }: { n: IconName; c?: string }) => <svg className={`i ${c}`} viewBox="0 0 24 24" aria-hidden="true"><path d={PATHS[n]} /></svg>;

const two = (n: number) => String(n).padStart(2, '0');
/** Seconds as 0:31:07. */
export const hms = (s: number) => { s = Math.max(0, Math.ceil(s)); return `${Math.floor(s / 3600)}:${two(Math.floor(s / 60) % 60)}:${two(s % 60)}`; };
/** Seconds as 00:07. */
export const mms = (s: number) => { s = Math.max(0, Math.floor(s)); return `${two(Math.floor(s / 60))}:${two(s % 60)}`; };
export const words = (s: string) => (s.trim().match(/\S+/g) ?? []).length;

/** The exam covers the whole window, so it is drawn outside the website's own page. */
export const Layer = ({ cls = '', box, children }: { cls?: string; box?: React.Ref<HTMLDivElement>; children: React.ReactNode }) => createPortal(<div className={`xm ${cls}`} ref={box}>{children}</div>, document.body);

/** The page frame: bar on top with the progress line, page, bar below. It starts at the top again when `page` changes. */
export function Frame({ title, sub, right, segs, left, next, side, cls = '', page, children }: { title: string; sub?: React.ReactNode; right?: React.ReactNode; segs?: number[]; left?: React.ReactNode; next?: React.ReactNode; side?: React.ReactNode; cls?: string; page?: string | number; children: React.ReactNode }) {
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => { box.current?.scrollTo(0, 0); }, [page]);
  return <Layer cls={cls} box={box}>{side}
    <header className={`top ${segs ? '' : 'rtop'}`}><div><h1>{title}</h1>{sub && <div className="sub">{sub}</div>}</div><div className="tright">{right}</div></header>
    {segs && <div className="segs" aria-hidden="true">{segs.map((p, i) => <i key={i}><b style={{ width: `${p}%` }} /></i>)}</div>}
    <main>{children}</main>
    <footer className={`foot ${segs ? '' : 'rfoot'}`}><div>{left}</div><div>{next}</div></footer></Layer>;
}

/** A window over the page. Escape closes it. */
export function Dialog({ onClose, id, children }: { onClose: () => void; id?: string; children: React.ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => { const d = ref.current; d?.showModal(); return () => d?.close(); }, []);
  return <dialog ref={ref} id={id} onCancel={e => { e.preventDefault(); onClose(); }}>{children}</dialog>;
}
export const Ask = ({ icon, title, children, no, yes, onNo, onYes }: { icon: IconName; title: string; children: React.ReactNode; no: string; yes: string; onNo: () => void; onYes: () => void }) =>
  <Dialog onClose={onNo}><Ic n={icon} c="dlg-ic" /><h2>{title}</h2><p>{children}</p><div className="act"><button onClick={onNo}>{no}</button><button className="go" onClick={onYes}>{yes}</button></div></Dialog>;

/** Bars of sound. `pos` is the part already played or recorded, from 0 to 1. */
export function Wave({ peaks, pos }: { peaks: number[]; pos: number }) {
  return <div className="wbars"><svg className="wsvg" viewBox={`0 0 ${peaks.length * 4} 100`} preserveAspectRatio="none" aria-hidden="true">{peaks.map((p, i) => <rect key={i} className={i / peaks.length < pos ? '' : 'off'} x={i * 4} y={50 - Math.max(6, p) / 2} width="2" height={Math.max(6, p)} />)}</svg></div>;
}
// The sound files carry no wave data, so this shape is a picture. Only the coloured part, the progress, is real.
const SHAPE = Array.from({ length: 130 }, (_, i) => 14 + 70 * Math.abs(Math.sin(i * 1.7) * Math.sin(i * 0.31 + 1)) * (i % 17 > 14 ? 0.2 : 1));

/** The recording of a question. It plays once by itself; the button only works when the browser blocked the start. */
export function Player({ audio, state, onPlay }: { audio: HTMLAudioElement | null; state: 'soon' | 'playing' | 'done' | 'blocked'; onPlay: () => void }) {
  const len = audio && isFinite(audio.duration) ? audio.duration : 0, at = state === 'playing' ? audio?.currentTime ?? 0 : state === 'done' ? len : 0;
  return <div className="player"><button className={`round ${state === 'blocked' ? 'play' : ''}`} disabled={state !== 'blocked'} aria-label="Play the recording" onClick={onPlay}><Ic n={state === 'blocked' ? 'play' : state === 'playing' ? 'vol' : state === 'done' ? 'check' : 'spk'} /></button>
    <Wave peaks={SHAPE} pos={state === 'done' ? 1 : len ? at / len : 0} /><span className="tm" role="status">{state === 'blocked' ? 'Click to play' : state === 'done' && !len ? 'Played' : `${mms(at)} / ${mms(len)}`}</span></div>;
}

/** The recording box under a speaking question: get ready, recording with a live sound wave, complete. */
export function RecBox({ phase, left, total, stream, children }: { phase: 'wait' | 'prepare' | 'record' | 'done'; left: number; total: number; stream?: MediaStream | null; children?: React.ReactNode }) {
  const [peaks, setPeaks] = useState<number[]>([]), on = phase === 'record', slots = Math.min(130, Math.max(60, total * 4));
  useEffect(() => {
    if (!on) return;
    setPeaks([]);
    let ctx: AudioContext | undefined, an: AnalyserNode | undefined; const data = new Uint8Array(1024);
    try { if (stream) { ctx = new AudioContext(); an = ctx.createAnalyser(); an.fftSize = 1024; ctx.createMediaStreamSource(stream).connect(an); } } catch { /* the recording itself does not need this picture */ }
    const t = setInterval(() => { an?.getByteTimeDomainData(data); const loud = an ? data.reduce((m, v) => Math.max(m, Math.abs(v - 128)), 0) / 128 : 0; setPeaks(p => [...p, Math.min(100, Math.round(loud * 180))]); }, (total * 1000) / slots);
    return () => { clearInterval(t); void ctx?.close(); };
  }, [on, stream, total, slots]);
  if (children) return <div className="rec">{children}</div>;
  if (phase === 'wait' || phase === 'prepare') return <div className="rec"><span className="lbl">Get ready</span><span className="badge" role="status">{phase === 'wait' ? `${total}s` : `Recording in ${Math.max(0, Math.ceil(left))}s`}</span></div>;
  const shown = [...peaks, ...Array(Math.max(0, slots - peaks.length)).fill(4)];
  return <div className={`rec ${on ? '' : 'done'}`}><span className="lbl" role="status">{on ? <i className="dot" /> : <Ic n="check" />}{on ? 'Recording' : 'Recording complete'}</span><Wave peaks={shown} pos={peaks.length / shown.length} /><span className="tm"><Ic n="clock" />{mms(total - left)}/{mms(total)}</span></div>;
}

/** The picture of a question. A click makes it large. */
export function Thumb({ src, alt }: { src: string; alt: string }) {
  const [open, setOpen] = useState(false), [z, setZ] = useState(1), [at, setAt] = useState([0, 0]), from = useRef<[number, number] | null>(null);
  const zoom = (by: number) => { const n = by ? Math.min(4, Math.max(1, z + by)) : 1; setZ(n); if (n === 1) setAt([0, 0]); };
  /* eslint-disable @next/next/no-img-element */
  return <><button className="thumb" aria-label="Make the image larger" onClick={() => { zoom(0); setOpen(true); }}><img src={src} alt={alt} /></button>
    {open && <Dialog id="viewer" onClose={() => setOpen(false)}><div className="vt"><button aria-label="Close" onClick={() => setOpen(false)}><Ic n="x" /></button></div>
      <div className="stage" onPointerDown={e => { from.current = [e.clientX - at[0], e.clientY - at[1]]; e.currentTarget.setPointerCapture(e.pointerId); }} onPointerMove={e => { if (from.current && z > 1) setAt([e.clientX - from.current[0], e.clientY - from.current[1]]); }} onPointerUp={() => { from.current = null; }}><img src={src} alt={alt} draggable={false} style={{ transform: `translate(${at[0]}px,${at[1]}px) scale(${z})` }} /></div>
      <div className="vb"><div className="zoom"><button aria-label="Zoom out" onClick={() => zoom(-0.5)}>−</button><span>{Math.round(z * 100)}%</span><button aria-label="Zoom in" onClick={() => zoom(0.5)}>+</button><button onClick={() => zoom(0)}>Fit</button></div></div></Dialog>}</>;
}
