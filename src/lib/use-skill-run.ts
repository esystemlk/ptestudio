'use client';
// Runs one question of a speaking or listening test like the exam: wait, recording once, prepare, beep, microphone. The same file is used on smartlabs.lk and PTE Studio.
import { useCallback, useEffect, useRef, useState } from 'react';
import { closeTone, startTone, wakeTone } from '@/lib/start-tone';

export type RunStage = 'idle' | 'look' | 'listening' | 'blocked' | 'prepare' | 'beep' | 'record' | 'mic' | 'answer';
export interface RunStep { audioUrl?: string; look: number; prep: number; record: number }
const SILENCE = 'data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQAAAAA=';

/** onAnswer gets the finished recording, or null when nothing was recorded. */
export function useSkillRun(onAnswer: (answer: Blob | null) => void) {
  const [stage, setStage] = useState<RunStage>('idle'), [left, setLeft] = useState(0);
  const player = useRef<HTMLAudioElement | null>(null), stream = useRef<MediaStream | null>(null), recorder = useRef<MediaRecorder | null>(null);
  const run = useRef(0), timer = useRef<ReturnType<typeof setInterval>>(), current = useRef<RunStep | null>(null), done = useRef(onAnswer);
  done.current = onAnswer;

  const close = useCallback(() => {
    run.current++; clearInterval(timer.current); player.current?.pause();
    if (recorder.current) { recorder.current.onstop = null; if (recorder.current.state !== 'inactive') recorder.current.stop(); recorder.current = null; }
    stream.current?.getTracks().forEach(t => t.stop()); stream.current = null; closeTone(); setStage('idle');
  }, []);
  useEffect(() => close, [close]);

  /** Call inside a tap: browsers allow later sound only from a player that a tap has started. Throws when the microphone is not available. */
  const begin = useCallback(async (speaking: boolean) => {
    const a = player.current ??= new Audio(); a.src = SILENCE; a.play().catch(() => {}); wakeTone();
    if (!speaking || stream.current?.getAudioTracks()[0]?.readyState === 'live') return;
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') throw new Error('This browser cannot record. Use an up-to-date Chrome, Edge or Safari.');
    try { stream.current = await navigator.mediaDevices.getUserMedia({ audio: true }); } catch { throw new Error('The microphone is blocked. Allow it in your browser, then try again.'); }
  }, []);

  /** By the clock, so a slow or hidden tab cannot stretch it. */
  const count = (seconds: number, then: () => void) => {
    clearInterval(timer.current); setLeft(seconds);
    const end = Date.now() + seconds * 1000;
    timer.current = setInterval(() => { const n = Math.max(0, Math.ceil((end - Date.now()) / 1000)); setLeft(n); if (!n) { clearInterval(timer.current); then(); } }, 250);
  };
  const speak = async () => {
    const me = run.current;
    clearInterval(timer.current); setStage('beep');
    await startTone();
    if (me !== run.current) return;
    try {
      const type = ['audio/webm;codecs=opus', 'audio/mp4'].find(t => MediaRecorder.isTypeSupported(t)), chunks: Blob[] = [];
      const r = new MediaRecorder(stream.current!, { ...(type ? { mimeType: type } : {}), audioBitsPerSecond: 32000 });
      r.ondataavailable = e => { if (e.data.size) chunks.push(e.data); };
      r.onstop = () => { if (me !== run.current) return; const b = new Blob(chunks, { type: r.mimeType || 'audio/webm' }); done.current(b.size < 800 ? null : b); };
      recorder.current = r; r.start(500); setStage('record'); count(current.current!.record, () => { if (r.state !== 'inactive') r.stop(); });
    } catch { setStage('mic'); }
  };
  const prepare = () => { const s = current.current!; if (!s.prep) return void speak(); setStage('prepare'); count(s.prep, () => void speak()); };
  const play = async () => {
    const me = run.current, a = player.current ??= new Audio(), s = current.current!;
    setStage('listening');
    a.onended = () => { if (me !== run.current) return; if (s.record) prepare(); else void startTone().then(() => { if (me === run.current) setStage('answer'); }); };
    a.onerror = () => { if (me === run.current) setStage('blocked'); };
    a.src = s.audioUrl!;
    try { await a.play(); } catch { if (me === run.current) setStage('blocked'); }
  };

  /** Starts a question. Whatever the question before was doing stops. */
  const open = (s: RunStep) => {
    run.current++; clearInterval(timer.current); player.current?.pause(); current.current = s;
    if (s.audioUrl && s.look) { setStage('look'); count(s.look, () => void play()); } else prepare();
  };
  /** The student is finished before the time is up. */
  const finish = () => {
    clearInterval(timer.current);
    if (stage === 'record') { if (recorder.current?.state === 'recording') recorder.current.stop(); return; } // a second tap must not throw the answer away
    run.current++; player.current?.pause(); done.current(null);
  };
  /** Again after the browser stopped the sound, or after the microphone was lost. */
  const retry = () => { if (stage === 'mic') void begin(true).then(() => speak(), () => setStage('mic')); else { wakeTone(); void play(); } };
  return { stage, left, begin, open, finish, retry, close };
}

export const stageText = (stage: RunStage, left: number, speaking: boolean) => ({
  idle: '', look: `The recording starts in ${left} s`, listening: 'Listen. The recording plays once.', blocked: 'Your browser stopped the sound. Press “Play it now”. If this keeps happening, use Chrome, Edge, Opera or Opera GX.',
  prepare: `Get ready. Speak after the beep, in ${left} s`, beep: 'Speak after the beep.', record: `Speak now. ${left} s left`, mic: 'The microphone stopped. Allow it in your browser, then try again.', answer: speaking ? '' : 'The recording has finished. Complete your answer.',
}[stage]);
