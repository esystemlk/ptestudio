'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useStudio } from '../studio';
import { Icon } from '../ui';
import { closeTone, startTone, wakeTone } from '@/lib/start-tone';
import type { Prompt } from './audio';

/** Seconds to prepare and to speak, as in the real exam and on smartlabs.lk. */
export const TIMES: Record<string, [prep: number, record: number]> = {
  'read-aloud': [35, 40], 'repeat-sentence': [0, 15], 'describe-image': [25, 40], 'retell-lecture': [10, 40],
  'answer-short-question': [0, 10], 'summarize-group-discussion': [10, 120], 'respond-to-situation': [10, 40],
};
export interface Answer { blob: Blob; source: 'microphone' | 'upload' }
type Phase = 'idle' | 'listening' | 'prep' | 'recording';
const bars = Array.from({ length: 29 }, (_, i) => ({ '--h': `${12 + (i * 17) % 34}px`, '--d': `${i * 0.07}s` }) as React.CSSProperties);

export function Recorder({ task, prompt, answer, onAnswer, onBusy, disabled }: { task: string; prompt?: Prompt; answer: Answer | null; onAnswer: (a: Answer | null) => void; onBusy: (busy: boolean) => void; disabled: boolean }) {
  const { toast } = useStudio();
  const [prep, limit] = TIMES[task];
  const [phase, setPhase] = useState<Phase>('idle'), [left, setLeft] = useState(0), [volume, setVolume] = useState(''), [url, setUrl] = useState('');
  const run = useRef(0), timer = useRef<ReturnType<typeof setInterval>>(), stream = useRef<MediaStream | null>(null), media = useRef<MediaRecorder | null>(null), file = useRef<HTMLInputElement>(null);

  const release = useCallback(() => { clearInterval(timer.current); stream.current?.getTracks().forEach(t => t.stop()); stream.current = null; }, []);
  useEffect(() => () => { run.current++; if (media.current) media.current.onstop = null; release(); closeTone(); }, [release]);
  useEffect(() => { onBusy(phase !== 'idle'); }, [phase, onBusy]);
  useEffect(() => {
    if (!answer) { setUrl(''); return; }
    const u = URL.createObjectURL(answer.blob); setUrl(u);
    return () => URL.revokeObjectURL(u);
  }, [answer]);

  const countdown = (from: number, then: () => void) => {
    clearInterval(timer.current); setLeft(from);
    const end = Date.now() + from * 1000; // by the clock, so a slow or hidden tab cannot stretch it
    timer.current = setInterval(() => { const n = Math.max(0, Math.ceil((end - Date.now()) / 1000)); setLeft(n); if (!n) { clearInterval(timer.current); then(); } }, 250);
  };

  const record = () => {
    const s = stream.current;
    if (!s) return;
    const type = MediaRecorder.isTypeSupported('audio/webm;codecs=opus') ? 'audio/webm;codecs=opus' : '';
    const mr = new MediaRecorder(s, type ? { mimeType: type, audioBitsPerSecond: 32000 } : undefined), chunks: Blob[] = [];
    const closeMeter = meter(s, setVolume);
    mr.ondataavailable = e => { if (e.data.size) chunks.push(e.data); };
    mr.onstop = () => {
      closeMeter(); release(); setPhase('idle');
      const blob = new Blob(chunks, { type: mr.mimeType || 'audio/webm' });
      if (blob.size < 800) toast('That recording was empty. Check your microphone and try again.'); else onAnswer({ blob, source: 'microphone' });
    };
    media.current = mr; mr.start(); setPhase('recording'); countdown(limit, finish);
  };
  const finish = () => { if (media.current?.state === 'recording') media.current.stop(); };

  /** The beep that means "speak now", then the recording. */
  const open = async () => {
    const me = run.current;
    clearInterval(timer.current); setLeft(0); setPhase('prep');
    await startTone();
    if (me === run.current) record();
  };

  const start = async () => {
    const me = ++run.current;
    wakeTone(); // inside the tap: iPhones allow no beep later without it
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') return toast('This browser cannot record. Upload a recording instead.');
    try {
      const s = await navigator.mediaDevices.getUserMedia({ audio: true });
      if (me !== run.current) { s.getTracks().forEach(t => t.stop()); return; }
      stream.current = s;
    } catch { return toast('The microphone is blocked. Allow it in your browser, or upload a recording.'); }
    onAnswer(null);
    if (prompt && !prompt.played) {
      setPhase('listening');
      const heard = await prompt.play();
      if (me !== run.current) return;
      if (!heard) { release(); setPhase('idle'); return; }
    } else prompt?.stop();
    if (!prep) return void open();
    setPhase('prep'); countdown(prep, () => void open());
  };

  const cancel = () => { run.current++; prompt?.stop(); release(); setPhase('idle'); };
  const tap = () => { if (phase === 'recording') finish(); else if (phase === 'prep') { if (left) void open(); } else if (phase === 'idle') void start(); };

  const upload = async (f?: File) => {
    if (file.current) file.current.value = '';
    if (!f) return;
    if (f.size < 800 || f.size > 4 * 1024 * 1024) return toast('Choose an audio file smaller than 4 MB.');
    const src = URL.createObjectURL(f), a = new Audio();
    const seconds = await new Promise<number>(r => { a.onloadedmetadata = () => r(a.duration); a.onerror = () => r(0); setTimeout(() => r(0), 8000); a.src = src; });
    URL.revokeObjectURL(src);
    if (!seconds) return toast('This file could not be opened. Use MP3, M4A, WAV, OGG or WebM.');
    if (Number.isFinite(seconds) && seconds > limit + 1) return toast(`Your answer must be ${limit} seconds or shorter.`);
    onAnswer({ blob: f, source: 'upload' });
  };

  const status = phase === 'listening' ? 'Listen carefully…' : phase === 'prep' ? (left ? `Get ready. Recording starts in ${left} s. Tap to start now.` : 'Speak after the beep.')
    : phase === 'recording' ? `Recording, ${left} s left. Tap to finish.` : answer ? 'Your answer is ready. Listen to it, then check it, or tap to record again.'
      : `Ready when you are. Tap to start: ${prompt && !prompt.played ? 'the recording plays, then you get' : 'you get'} ${prep ? `${prep} s to prepare and ` : ''}${limit} s to speak after the beep.`;
  return <div className={`record-control ${phase === 'recording' ? 'is-recording' : ''}`}>
    <div className="waveform" aria-hidden="true">{bars.map((style, i) => <i key={i} style={style} />)}</div>
    <button className="record-button" onClick={tap} disabled={disabled || phase === 'listening'} aria-label={phase === 'recording' ? 'Stop recording' : phase === 'prep' ? 'Start recording now' : 'Start'}><Icon name={phase === 'recording' ? 'stop' : 'mic'} /></button>
    <p className="record-status">{status}</p>
    {phase === 'recording' && <p className="volume" role="status">{volume}</p>}
    {phase === 'listening' || phase === 'prep' ? <button className="text-button" onClick={cancel}>Cancel</button>
      : phase === 'idle' && <button className="text-button" disabled={disabled} onClick={() => file.current?.click()}><Icon name="upload" /> Upload a recorded answer</button>}
    <input type="file" ref={file} className="hidden-file" accept="audio/*" tabIndex={-1} aria-label="Upload a recorded answer" onChange={e => void upload(e.target.files?.[0])} />
    {url && phase === 'idle' && <audio controls src={url} aria-label="Your answer" />}
  </div>;
}

/** Tells the student if they are too quiet or too loud. A help only: recording works without it. */
export function meter(stream: MediaStream, say: (s: string) => void) {
  try {
    const ctx = new AudioContext(), an = ctx.createAnalyser(); an.fftSize = 1024;
    ctx.createMediaStreamSource(stream).connect(an);
    const data = new Uint8Array(an.fftSize);
    const t = setInterval(() => {
      an.getByteTimeDomainData(data);
      const rms = Math.sqrt(data.reduce((n, v) => n + ((v - 128) / 128) ** 2, 0) / data.length), db = 20 * Math.log10(rms || 0.0001);
      say(db < -42 ? 'Too quiet. Speak a little louder.' : db > -15 ? 'Too loud. Ease off a little.' : 'Good volume.');
    }, 500);
    return () => { clearInterval(t); say(''); void ctx.close(); };
  } catch { return () => {}; }
}
