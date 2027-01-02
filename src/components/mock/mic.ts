'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import { meter } from '../practice/recorder';

/** One microphone for a whole mock: connected once, then started and stopped for each question. */
export function useMic() {
  const stream = useRef<MediaStream | null>(null), rec = useRef<MediaRecorder | null>(null), result = useRef<Promise<Blob> | null>(null);
  const [recording, setRecording] = useState(false), [volume, setVolume] = useState('');
  useEffect(() => () => { if (rec.current?.state === 'recording') rec.current.stop(); stream.current?.getTracks().forEach(t => t.stop()); }, []);

  const connect = useCallback(async () => {
    if (stream.current?.getAudioTracks()[0]?.readyState === 'live') return stream.current;
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') throw new Error('This browser cannot record. Use an up-to-date Chrome, Edge or Safari.');
    try { return stream.current = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } }); }
    catch { throw new Error('The microphone is blocked. Allow it in your browser, then try again.'); }
  }, []);
  const start = useCallback(async () => {
    const s = await connect(), type = ['audio/webm;codecs=opus', 'audio/mp4', 'audio/ogg;codecs=opus'].find(t => MediaRecorder.isTypeSupported(t));
    const r = new MediaRecorder(s, { ...(type ? { mimeType: type } : {}), audioBitsPerSecond: 64000 }), chunks: Blob[] = [], closeMeter = meter(s, setVolume);
    r.ondataavailable = e => { if (e.data.size) chunks.push(e.data); };
    result.current = new Promise(resolve => { r.onstop = () => { closeMeter(); setRecording(false); resolve(new Blob(chunks, { type: r.mimeType || 'audio/webm' })); }; });
    rec.current = r; r.start(500); setRecording(true);
  }, [connect]);
  /** The finished recording, or null if nothing was recorded. Safe to call again after a failed upload. */
  const stop = useCallback(async () => { if (rec.current?.state === 'recording') rec.current.stop(); return result.current; }, []);
  const reset = useCallback(() => { result.current = null; }, []);
  return { stream, recording, volume, connect, start, stop, reset };
}
