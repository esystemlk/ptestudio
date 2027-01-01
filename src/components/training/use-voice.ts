'use client';
import { useCallback, useEffect, useRef, useState } from 'react';

/** A recording that stays on the page. It measures loudness, so long stops can be found without AI. */
export interface Take { url: string; loud: number[]; step: number }
const LIMIT = 120_000;
export function useVoice() {
  const [state, setState] = useState<'idle' | 'asking' | 'on'>('idle'), [take, setTake] = useState<Take | null>(null), [problem, setProblem] = useState('');
  const live = useRef(true), end = useRef<() => void>(() => {}), url = useRef('');
  useEffect(() => { live.current = true; return () => { live.current = false; end.current(); URL.revokeObjectURL(url.current); }; }, []);
  const start = useCallback(async () => {
    setProblem(''); setTake(null);
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') return setProblem('This browser cannot record.');
    setState('asking');
    const ctx = typeof AudioContext === 'undefined' ? null : new AudioContext(); // made inside the tap: iPhones keep it silent if it is made later
    void ctx?.resume().catch(() => {});
    let stream: MediaStream;
    try { stream = await navigator.mediaDevices.getUserMedia({ audio: true }); } catch { void ctx?.close(); if (live.current) { setState('idle'); setProblem('The microphone is blocked. Allow it in your browser, then try again.'); } return; }
    const free = () => { stream.getTracks().forEach(t => t.stop()); void ctx?.close(); };
    if (!live.current) return free();
    const loud: number[] = [], chunks: Blob[] = [], mr = new MediaRecorder(stream), from = Date.now(), ear = ctx?.createAnalyser();
    if (ctx && ear) { ear.fftSize = 2048; ctx.createMediaStreamSource(stream).connect(ear); }
    const data = new Float32Array(2048), meter = setInterval(() => { if (!ear) return; ear.getFloatTimeDomainData(data); loud.push(Math.sqrt(data.reduce((n, v) => n + v * v, 0) / data.length)); }, 50);
    let seconds = 0;
    const stop = () => { clearInterval(meter); clearTimeout(limit); if (mr.state === 'inactive') return; seconds = (Date.now() - from) / 1000; mr.stop(); }, limit = setTimeout(stop, LIMIT);
    mr.ondataavailable = e => { if (e.data.size) chunks.push(e.data); };
    mr.onstop = () => { clearInterval(meter); clearTimeout(limit); free(); if (!live.current) return; URL.revokeObjectURL(url.current); url.current = URL.createObjectURL(new Blob(chunks, { type: mr.mimeType })); setTake({ url: url.current, loud, step: seconds / Math.max(1, loud.length) }); setState('idle'); };
    end.current = stop; mr.start(); setState('on');
  }, []);
  return { state, take, problem, start, stop: () => end.current() };
}
