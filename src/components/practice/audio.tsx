'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import { api } from '@/lib/api';
import { script, type Question } from '@/lib/questions';
import { speechParts } from '@/lib/speech';
import type { Task } from '@/lib/tasks';
import { Icon } from '../ui';

export const SILENCE = 'data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQAAAAA=';
type State = 'idle' | 'loading' | 'playing' | 'paused' | 'failed';

/** Plays a question's recording: the uploaded file, or the smartlabs.lk voice, or the browser's own voice as a last resort. */
export function usePrompt(task: Task, q: Question) {
  const [state, setState] = useState<State>('idle'), [progress, setProgress] = useState(0), [played, setPlayed] = useState(false), [blocked, setBlocked] = useState(false);
  const el = useRef<HTMLAudioElement | null>(null), voice = useRef<string[] | null>(null), run = useRef(0), bySpeech = useRef(false);

  const stop = useCallback(() => { run.current++; el.current?.pause(); window.speechSynthesis?.cancel(); setState('idle'); }, []);
  useEffect(() => stop, [stop]);

  /** Resolves true when the recording has finished, false if it was stopped or could not play. */
  const play = useCallback(async (): Promise<boolean> => {
    const me = ++run.current, live = () => me === run.current;
    const audio = el.current ??= new Audio();
    window.speechSynthesis?.cancel(); bySpeech.current = false;
    setState('loading'); setProgress(0); setBlocked(false);
    audio.onended = audio.onerror = audio.ontimeupdate = null;
    audio.src = SILENCE; audio.play().catch(() => {}); // iPhones only allow sound that starts inside the tap itself

    const one = (src: string, i: number, n: number) => new Promise<void>((resolve, reject) => {
      audio.ontimeupdate = () => { if (live() && audio.duration) setProgress((i + audio.currentTime / audio.duration) / n); };
      audio.onended = () => resolve(); audio.onerror = () => reject(new Error('audio'));
      audio.src = src; audio.play().then(() => { if (live()) setState('playing'); else audio.pause(); }, reject);
    });
    const all = async (list: string[]) => { for (let i = 0; i < list.length; i++) { if (!live()) return; await one(list[i], i, list.length); } };
    const parts = speechParts(script(task, q), task.id === 'summarize-group-discussion');
    const spoken = async () => {
      voice.current ??= await Promise.all(parts.map(async p => `data:audio/mp3;base64,${(await api<{ audio: string }>('/api/tts', p)).audio}`));
      await all(voice.current);
    };
    const browser = () => new Promise<void>((resolve, reject) => {
      if (!window.speechSynthesis) return reject(new Error('speech'));
      bySpeech.current = true; setState('playing');
      const u = new SpeechSynthesisUtterance(parts.map(p => p.text).join(' '));
      u.lang = 'en-US'; u.rate = 0.95; u.onend = () => resolve(); u.onerror = () => reject(new Error('speech'));
      u.onboundary = e => { if (live()) setProgress(e.charIndex / u.text.length); };
      window.speechSynthesis.speak(u);
    });
    try {
      for (const way of [...(q.audioUrl ? [() => all([q.audioUrl!])] : []), spoken, browser]) {
        try { await way(); break; } catch (e) {
          if (!live()) return false;
          if ((e as Error).name === 'NotAllowedError' || way === browser) throw e;
        }
      }
      if (!live()) return false;
      setProgress(1);
      if (task.section === 'listening') await beep(audio); // in speaking, a beep means "speak now", so only the recorder makes it
      if (!live()) return false;
      setState('idle'); setPlayed(true);
      return true;
    } catch (e) { if (live()) { setState('failed'); setBlocked((e as Error).name === 'NotAllowedError'); } return false; }
  }, [task, q]);

  const toggle = () => {
    const speech = bySpeech.current ? window.speechSynthesis : null;
    if (state === 'playing') { if (speech) speech.pause(); else el.current?.pause(); setState('paused'); }
    else if (state === 'paused') { if (speech) speech.resume(); else void el.current?.play(); setState('playing'); }
    else if (state !== 'loading') void play();
  };
  return { state, progress, played, blocked, play, stop, toggle };
}
/** Shown when a browser refuses to start sound by itself. */
export const BLOCKED = 'Your browser stopped the sound from starting by itself. Press play to listen. If this keeps happening, use Chrome, Edge, Opera or Opera GX.';
export type Prompt = ReturnType<typeof usePrompt>;

let tone = '';
/** The short beep that tells the student a recording has ended. It uses the player that just finished, because iPhones block sound from a new one. */
export function beep(player: HTMLAudioElement) {
  if (!tone) {
    const rate = 8000, n = 2800, header = new DataView(new ArrayBuffer(44)), text = (at: number, s: string) => [...s].forEach((c, i) => header.setUint8(at + i, c.charCodeAt(0)));
    text(0, 'RIFF'); header.setUint32(4, 36 + n, true); text(8, 'WAVEfmt '); header.setUint32(16, 16, true); header.setUint16(20, 1, true); header.setUint16(22, 1, true);
    header.setUint32(24, rate, true); header.setUint32(28, rate, true); header.setUint16(32, 1, true); header.setUint16(34, 8, true); text(36, 'data'); header.setUint32(40, n, true);
    const wave = Array.from({ length: n }, (_, i) => 128 + Math.round(40 * Math.min(1, i / 80, (n - i) / 80) * Math.sin((2 * Math.PI * 880 * i) / rate))); // soft edges, so it does not click
    tone = `data:audio/wav;base64,${btoa(String.fromCharCode(...new Uint8Array(header.buffer), ...wave))}`;
  }
  return new Promise<void>(resolve => {
    player.ontimeupdate = null; player.onended = player.onerror = () => resolve(); setTimeout(resolve, 900); // a beep that cannot play never holds up the question
    player.src = tone; player.play().catch(() => resolve());
  });
}

export function AudioControl({ prompt, disabled, wait = 0 }: { prompt: Prompt; disabled?: boolean; wait?: number }) {
  const { state, progress, played, blocked } = prompt;
  const text = { idle: wait ? `Starts in ${wait} s` : played ? 'Play again' : 'Play the recording', loading: 'Getting the recording…', playing: 'Playing…', paused: 'Paused', failed: 'It did not play. Tap to try again.' }[state];
  return <><div className="audio-demo">
    <button className="button" onClick={prompt.toggle} disabled={disabled || state === 'loading'} aria-label={state === 'playing' ? 'Pause the recording' : state === 'paused' ? 'Continue the recording' : 'Play the recording'}><Icon name={state === 'playing' ? 'pause' : 'play'} /></button>
    <div className="audio-track" aria-hidden="true"><i style={{ width: `${progress * 100}%` }} /></div><small role={wait ? undefined : 'status'}>{text}</small>
  </div>{blocked && <p className="notice" role="alert">{BLOCKED}</p>}</>;
}
