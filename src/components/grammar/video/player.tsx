'use client';
// The player of all grammar videos. The voice is the clock: the picture follows the sound, so they stay together.
import { Fragment, useEffect, useRef, useState } from 'react';
import { STEPS } from '@/lib/grammar-video';
import { isCalm } from '../more-games';
import { Floor, motion, play, SIZE, timeline, type Said, type Timeline, type VideoFile } from './kit';

/** One small file for each video, loaded when it is opened. */
const FILES: Record<string, () => Promise<{ default: VideoFile }>> = { order: () => import('./order') };
export const hasVideo = (id: string) => id in FILES;
const WAIT = 8, SLOW = 0.75; // WAIT: seconds a clip may load before the video goes on without it
let muted = false, slow = false; // the student's choice stays for the next video

/** What the voice says, word by word. */
export function Caption({ line, t }: { line?: Said; t: number }) {
  const now = line ? line.starts.filter(s => line.at + s <= t).length - 1 : -1;
  return <p className="gv-say">{line?.words.map((w, i) => <Fragment key={i}><span className={i === now && t < line.at + line.secs ? 'now' : i <= now ? 'said' : ''}>{w}</span> </Fragment>)}</p>;
}
/** The line that is spoken, or the last one during a quiet moment. */
export const lineAt = (lines: Said[], t: number) => lines.filter(l => l.at <= t).pop();

const ICONS = { play: 'M7 4.500v15l12-7.500z', pause: 'M7 5v14M17 5v14', back: 'M11 5L5 11l6 6M5.500 11H14a5 5 0 0 1 0 10h-2', again: 'M19 12a7 7 0 1 1-2.300-5.200M17 2.500v4.800h-4.800', sound: 'M4 9.500v5h4l5 4v-13l-5 4zM16.500 9a4.500 4.500 0 0 1 0 6M19 6.500a8 8 0 0 1 0 11', quiet: 'M4 9.500v5h4l5 4v-13l-5 4zM17 9.500l5 5M22 9.500l-5 5', skip: 'M5 5v14l9-7zM18 5v14' };
const Icon = ({ name }: { name: keyof typeof ICONS }) => <svg viewBox="0 0 24 24" aria-hidden="true" className={name === 'play' ? 'full' : ''}><path d={ICONS[name]} /></svg>;

export function Video({ id, title, auto, onEnd }: { id: string; title: string; /** Start by itself. */ auto: boolean; onEnd: () => void }) {
  const [file, setFile] = useState<(VideoFile & { time: Timeline }) | null>(null), [t, setT] = useState(0), [mode, setMode] = useState<'load' | 'ready' | 'play' | 'pause' | 'end'>('load');
  const [wide, setWide] = useState(() => matchMedia('(min-width:700px)').matches), [zoom, setZoom] = useState(0), [calm] = useState(isCalm), [stuck, setStuck] = useState(false), [lost, setLost] = useState(false), [quiet, setQuiet] = useState(muted), [slowly, setSlowly] = useState(slow);
  const cover = useRef(0), stage = useRef<HTMLDivElement>(null), go = useRef<HTMLButtonElement>(null), done = useRef(onEnd); done.current = onEnd;
  /** Everything the clock needs between two pictures. urls: '' did not load. */
  const run = useRef({ t: 0, on: false, clip: -1, held: 0, last: 0, urls: [] as (string | undefined)[], audio: null as HTMLAudioElement | null, ctx: null as AudioContext | null });

  useEffect(() => {
    const q = matchMedia('(min-width:700px)'), turn = () => setWide(q.matches), size = new ResizeObserver(([e]) => setZoom(e.contentRect.width));
    q.addEventListener('change', turn); size.observe(stage.current!); return () => { q.removeEventListener('change', turn); size.disconnect(); };
  }, []);
  useEffect(() => {
    const r = run.current, stop = new AbortController(), time = timeline(id); r.audio = new Audio(); r.audio.preload = 'auto'; r.audio.muted = muted;
    (async () => { // the clips come one after the other, so the first ones are fast on slow internet
      for (const [n, l] of time.lines.entries()) for (let tries = 0; tries < 2 && !r.urls[n]; tries++) {
        try { const got = await fetch(`/grammar/video/${l.clip}.mp3`, { signal: stop.signal }); if (!got.ok) throw new Error(String(got.status)); const url = URL.createObjectURL(await got.blob()); if (stop.signal.aborted) return URL.revokeObjectURL(url); r.urls[n] = url; } catch { if (stop.signal.aborted) return; r.urls[n] = tries ? '' : undefined; }
      }
    })();
    Promise.all([FILES[id](), document.fonts.load("600 40px 'Grammar'")]).then(([f]) => { if (stop.signal.aborted) return; setFile({ ...f.default, time }); cover.current = time.lines[1].at + 0.3; setT(cover.current); if (auto && !calm) start(true); else setMode('ready'); }, () => { if (!stop.signal.aborted) setLost(true); });
    return () => { stop.abort(); r.on = false; r.audio?.pause(); r.urls.forEach(u => u && URL.revokeObjectURL(u)); r.urls = []; void r.ctx?.close(); r.ctx = null; };
  }, [id]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { const hide = () => { if (document.hidden && run.current.on) pause(); }; document.addEventListener('visibilitychange', hide); return () => document.removeEventListener('visibilitychange', hide); }, []);

  useEffect(() => { // the clock
    if (mode !== 'play' || !file) return;
    const r = run.current, { lines, end } = file.time; let frame = 0; r.last = performance.now();
    const tick = (now: number) => {
      if (!r.on) return;
      const real = Math.min(0.1, (now - r.last) / 1000), step = real * (slow ? SLOW : 1); r.last = now;
      const n = lines.findIndex(l => r.t >= l.at && r.t < l.at + l.secs), line = lines[n], a = r.audio!; let next = r.t + step, hold = false;
      if (line) {
        if (r.clip !== n) {
          if (r.urls[n] === undefined && r.held < WAIT) hold = true;
          else { r.clip = n; r.held = 0; if (r.urls[n]) { const from = r.t - line.at; a.src = r.urls[n]!; a.defaultPlaybackRate = a.playbackRate = slow ? SLOW : 1; a.onloadedmetadata = () => { if (from > 0.05) a.currentTime = from; }; speak(); hold = true; } else setLost(true); }
        } else if (r.urls[n] && !a.ended && !a.error && r.held < WAIT) {
          const heard = line.at + a.currentTime;
          if (a.seeking || !a.currentTime || a.currentTime === 0) hold = true;
          else { r.held = 0; next = Math.abs(heard - next) > 0.15 ? heard : next + (heard - next) * 0.15; }
        }
      }
      if (hold) { r.held += real; next = r.t; }
      setStuck(hold && r.held > 0.5);
      if (r.ctx?.state === 'running' && !muted) for (const [at, sound] of file.sounds) if (at > r.t && at <= next) play(r.ctx, sound);
      r.t = next; setT(next);
      if (next >= end) return finish();
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick); return () => cancelAnimationFrame(frame);
  }, [mode, file]); // eslint-disable-line react-hooks/exhaustive-deps

  /** Play the clip. A browser that blocks sound sends us back to the start button. */
  const speak = () => run.current.audio!.play().catch((e: Error) => { if (e.name === 'NotAllowedError' && run.current.on) { stopAll(); setT(cover.current); setMode('ready'); } });
  const stopAll = () => { const r = run.current; r.on = false; r.audio?.pause(); setStuck(false); };
  const start = (again = false) => { const r = run.current; if (again) { r.t = 0; r.clip = -1; } r.held = 0; r.on = true; r.ctx ??= new AudioContext(); void r.ctx.resume(); if (r.clip >= 0 && r.urls[r.clip] && !r.audio!.ended) void speak(); setMode('play'); };
  const pause = () => { stopAll(); setMode('pause'); };
  const finish = () => { stopAll(); setMode('end'); done.current(); };
  const back5 = () => { const r = run.current, { lines } = file!.time, to = Math.max(0, r.t - 5), l = lineAt(lines, to), word = l && l.starts.filter(s => l.at + s <= to).pop(); // never in the middle of a word
    r.audio!.pause(); r.clip = -1; r.held = 0; r.t = l && to < l.at + l.secs ? l.at + (word ?? 0) : to; setT(r.t); if (mode === 'end') start(); };
  const skip = () => { const r = run.current; r.t = file!.time.end; setT(r.t); finish(); };
  const mute = () => { muted = !muted; run.current.audio!.muted = muted; setQuiet(muted); };
  const slower = () => { slow = !slow; const a = run.current.audio!; a.defaultPlaybackRate = a.playbackRate = slow ? SLOW : 1; setSlowly(slow); };
  const first = () => { start(true); go.current?.focus({ preventScroll: true }); };

  const { w, h } = SIZE[wide ? 'wide' : 'tall'], line = file && mode !== 'ready' ? lineAt(file.time.lines, t) : undefined, step = mode === 'end' ? 5 : line?.step ?? 0, busy = mode === 'load' || mode === 'ready';
  return <div className={`gv ${mode}`} role="group" aria-label={`Video: ${title}`}>
    <ol className="gv-steps" aria-hidden="true">{STEPS.map((name, i) => <li key={name} className={i < step ? 'done' : i === step && !busy ? 'now' : ''}><span>{name}</span></li>)}</ol>
    <div className="gv-stage" ref={stage}><div className="gv-page" aria-hidden="true" style={{ width: w, height: h, transform: `scale(${zoom / w})` }}>{file && zoom > 0 && <><Floor m={motion(t, calm)} time={file.time} wide={wide} /><file.Scene m={motion(t, calm)} wide={wide} /></>}</div>
      {mode === 'ready' && <button className="gv-start" onClick={first}><i><Icon name="play" /></i><b>Tap to start</b><span>{Math.round((file?.time.end ?? 60) / 5) * 5} seconds, with voice</span></button>}
      {(stuck || (mode === 'load' && !lost)) && <span className="gv-wait" role="status">Loading…</span>}</div>
    <Caption line={line} t={t} />
    {lost && <p className="gv-lost" role="status">{file ? 'The voice did not load. You can read the words.' : 'The video did not load. Read the rule below, then press Play.'}</p>}
    <div className="gv-keys"><button ref={go} className="main" disabled={busy} onClick={() => (mode === 'play' ? pause() : start(mode === 'end'))} aria-label={mode === 'play' ? 'Pause' : mode === 'end' ? 'Watch again' : 'Play the video'}><Icon name={mode === 'play' ? 'pause' : mode === 'end' ? 'again' : 'play'} /></button>
      <button disabled={busy} onClick={back5} aria-label="Go back 5 seconds"><Icon name="back" />5 s</button><button aria-pressed={slowly} onClick={slower}>Slow</button><button aria-pressed={quiet} onClick={mute} aria-label={quiet ? 'Turn the sound on' : 'Turn the sound off'}><Icon name={quiet ? 'quiet' : 'sound'} /></button>
      <button className="end" disabled={!file || mode === 'end'} onClick={skip}>Skip<Icon name="skip" /></button></div></div>;
}
