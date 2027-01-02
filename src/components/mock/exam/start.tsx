'use client';
import { useEffect, useRef, useState } from 'react';
import { startTone, wakeTone } from '@/lib/start-tone';
import { Frame, Ic, RecBox, type IconName } from './parts';
import { minutes, sections, type ExamPart, type ExamTask } from './rules';

const Row = ({ i, children }: { i: IconName; children: React.ReactNode }) => <div><Ic n={i} /><span>{children}</span></div>;
const browser = () => { const b = navigator.userAgent, name = ([['Edge', /Edg\w*\/(\d+)/], ['Opera', /OPR\/(\d+)/], ['Firefox', /Firefox\/(\d+)/], ['Chrome', /Chrome\/(\d+)/], ['Safari', /Version\/(\d+).*Safari/]] as const).map(([n, r]) => [n, b.match(r)?.[1]]).find(x => x[1]); return name ? name.join(' ') : 'Your browser'; };

/** The table before each part. */
export function Overview({ part, tasks, parts }: { part: number; tasks: ExamTask[]; parts: ExamPart[] }) {
  const rows: [string[], string][] = sections(tasks, part).map(s => { const m = minutes(tasks, parts, part, s); return [[...new Set(s.map(t => t.label))], `${m} minutes${s[0].respond && s[0].count > 1 && s.length === 1 && part === 0 ? ` (${m / s[0].count} minutes each)` : ''}`]; });
  if (part === 0) rows.unshift([['Personal Introduction'], '1 minute']);
  return <div className="col"><div className="card"><h2 style={{ marginBottom: 16 }}>Part {part + 1}: {parts[part].label}</h2><table><thead><tr><th className="ov" colSpan={3}>Overview</th></tr><tr><th>Section</th><th>Item Type</th><th>Time allowed</th></tr></thead><tbody>{rows.map(([types, time], i) => <tr key={i}><td>{i + 1}</td><td><ul>{types.map(t => <li key={t}>{t}</li>)}</ul></td><td>{time}</td></tr>)}</tbody></table></div></div>;
}

/**
 * Everything before the first marked question: five steps, the overview of part 1 and the introduction.
 * Nothing here uses a credit or reaches the server. `onStart` opens the test and its clock.
 */
export function StartScreens({ title, tasks, parts, first, credit, canStart, busy, problem, onExit, onStart }: { title: string; tasks: ExamTask[]; parts: ExamPart[]; /** shown on step 1: open attempts, credits, old reports */ first?: React.ReactNode; credit: string; canStart: boolean; busy: boolean; problem?: React.ReactNode; onExit: () => void; onStart: () => void }) {
  const [step, setStep] = useState(1), [micOk, setMicOk] = useState(false), [ready, setReady] = useState(false);
  const total = Math.round(parts.reduce((n, p) => n + p.seconds, 0) / 3600 * 2) / 2;
  const next = () => { wakeTone(); if (step < 7) setStep(step + 1); else onStart(); };
  const stop = step === 5 && !canStart || step === 7 && (!ready || busy);
  return <Frame title={title} page={step} sub={step > 5 && <><b>Part 1 of 3</b> <span>{step === 7 && parts[0].label}</span></>} segs={step > 5 ? [0] : [step * 20]} right={step > 5 ? step === 7 && <div className="qcount"><div>Section 1</div><div><b>1</b> of 1</div></div> : <div className="qcount"><b>{step}</b> of 5</div>}
    left={<button className="xbtn" onClick={onExit}>Exit</button>} next={<>{step > 1 && <button className="xbtn" disabled={busy} onClick={() => setStep(step - 1)}><Ic n="left" />Back</button>}<button className={`xbtn ${stop || (step === 3 && !micOk) ? '' : 'fill'}`} disabled={stop} onClick={next}>{busy ? 'Starting…' : step === 5 ? 'Start test' : 'Next'}<Ic n="right" /></button></>}>
    <div className={step === 6 ? '' : 'col'}>{problem}
      {step === 1 && <><div className="card"><h2>See your strengths and areas to improve</h2><p style={{ marginTop: 8 }}>Complete this test as if you were taking a real PTE test. This way, your results will tell you more about your English.</p>
        <div className="rows" style={{ marginTop: 8 }}><Row i="okc">No AI tools, translation tools, dictionaries, or help from other people</Row><Row i="okc">Use your own ideas and words, not memorised templates</Row><Row i="okc">Complete the test in one sitting</Row></div></div>{first}</>}
      {step === 2 && <div className="card"><h2>Test Checklist</h2><div className="rows"><Row i="clip">Use pen and paper to take notes. You get a whiteboard and a pen in the real test.</Row><Row i="head">We recommend a headset, as in the real test. You can also do this test without one.</Row><Row i="key">We recommend a QWERTY keyboard, as in the real test. You can also do this test without one.</Row><Row i="mute">Choose a quiet place where nobody will interrupt you.</Row><Row i="wifi">Make sure your internet connection is strong and steady.</Row></div></div>}
      {step === 3 && <Checks onOk={setMicOk} />}
      {step === 4 && <div className="card"><h2>Test Format</h2><p style={{ margin: '8px 0 16px' }}>Each part has its own timer. When the timer reaches zero, the test moves to the next part.</p>
        <table className="t3"><thead><tr><th>Part</th><th>Content</th><th>Time Allowed</th></tr></thead><tbody><tr><td>Intro</td><td>Introduction</td><td>Not timed</td></tr>{parts.map((p, i) => <tr key={p.label}><td>Part {i + 1}</td><td>{p.label}</td><td>{Math.round(p.seconds / 60)} minutes</td></tr>)}</tbody></table>
        <div className="split-row" style={{ marginTop: 24 }}><span><Ic n="clock" />Timer</span><span>up to {total} hours</span></div></div>}
      {step === 5 && <div className="card"><h2>Ready to start the test?</h2><div className="rows"><Row i="timer">The timer starts after your introduction. You will have up to {total} hours.</Row><Row i="save">Your answers are saved. You can use “Save &amp; exit” and come back, but the timer keeps running.</Row><Row i="star">{credit}</Row></div></div>}
      {step === 6 && <Overview part={0} tasks={tasks} parts={parts} />}
      {step === 7 && <Introduction onReady={setReady} />}</div></Frame>;
}

const micProblem = 'The microphone is not available. Allow it in your browser, then try again.';
function Checks({ onOk }: { onOk: (v: boolean) => void }) {
  const rec = useRef<MediaRecorder | null>(null), audio = useRef<HTMLAudioElement | null>(null), [on, setOn] = useState(false), [url, setUrl] = useState(''), [note, setNote] = useState(''), [name, setName] = useState('');
  useEffect(() => { setName(browser()); return () => { const r = rec.current; if (r) { r.onstop = null; if (r.state === 'recording') r.stop(); r.stream.getTracks().forEach(t => t.stop()); } audio.current?.pause(); }; }, []);
  useEffect(() => () => { if (url) URL.revokeObjectURL(url); }, [url]);
  const record = async () => {
    if (on) return rec.current?.stop();
    audio.current?.pause();
    try {
      const s = await navigator.mediaDevices.getUserMedia({ audio: true }), r = new MediaRecorder(s), parts: Blob[] = []; rec.current = r;
      r.ondataavailable = e => parts.push(e.data);
      r.onstop = () => { s.getTracks().forEach(t => t.stop()); setOn(false); setUrl(URL.createObjectURL(new Blob(parts, { type: r.mimeType }))); setNote('Recorded. Click Playback to listen.'); onOk(true); };
      r.start(); setOn(true); setNote('Recording…');
    } catch { setNote(micProblem); }
  };
  const play = () => { const a = audio.current = new Audio(url); void a.play(); setNote('Playing your recording.'); a.onended = () => setNote('You should have heard yourself clearly.'); };
  return <><div className="card"><h2>Browser check</h2><div className="split-row">You are using:<span><Ic n="globe" />{name}</span></div><div className="split-row">This beep means “start speaking”:<span><button className="xbtn" onClick={() => void startTone()}><Ic n="vol" />Play the beep</button></span></div></div>
    <div className="card" style={{ marginTop: 24 }}><h2>Microphone check</h2><p style={{ marginTop: 12 }}>Check your microphone before you continue with the test.</p>
      <ol className="steps"><li>Allow microphone access if your browser asks for it.</li><li>Click <b>Record</b> and say this sentence: <b>The train was late, so we walked home along the river.</b></li><li>Click <b>Stop</b> when you finish speaking.</li><li>Click <b>Playback</b>. You should hear yourself clearly.</li><li>If your voice isn’t clear, move somewhere quieter or adjust your microphone, then record again.</li></ol>
      <div className="mic"><button className={`xbtn ${on ? 'red' : 'fill'}`} onClick={() => void record()}><Ic n={on ? 'stop' : 'mic'} />{on ? 'Stop' : 'Record'}</button><button className="xbtn" disabled={!url || on} onClick={play}><Ic n="play" />Playback</button></div><p className="note" role="status">{note}</p></div></>;
}

/** As in the real exam: 25 seconds to prepare, 30 seconds to speak, never marked. Here it is not even kept. */
function Introduction({ onReady }: { onReady: (v: boolean) => void }) {
  const [t, setT] = useState(0), [stream, setStream] = useState<MediaStream | null>(null), [note, setNote] = useState(''), phase = t < 25 ? 'prepare' : t < 55 ? 'record' : 'done';
  useEffect(() => {
    let live: MediaStream | null = null, gone = false; const from = Date.now(), tick = setInterval(() => setT((Date.now() - from) / 1000), 250);
    navigator.mediaDevices?.getUserMedia({ audio: true }).then(s => { if (gone) return s.getTracks().forEach(x => x.stop()); live = s; setStream(s); }, () => setNote(micProblem));
    return () => { gone = true; clearInterval(tick); live?.getTracks().forEach(x => x.stop()); };
  }, []);
  useEffect(() => { onReady(phase !== 'prepare'); if (phase === 'record') void startTone(); return () => onReady(false); }, [phase, onReady]);
  return <><p className="instr">Read the prompt below. In 25 seconds, reply in your own words as naturally and clearly as you can. You have 30 seconds to speak. This introduction is not scored and not saved.</p>
    <div className="box"><p>Please introduce yourself. For example, you could talk about one or more of the following:</p><ul><li>Your interests</li><li>Your plans for future study</li><li>Why you want to study abroad</li><li>Why you need to learn English</li><li>Why you chose this test</li></ul></div>
    <RecBox phase={phase} left={phase === 'prepare' ? 25 - t : Math.max(0, 55 - t)} total={30} stream={stream} /><p className="hint" role="status">{note || (phase === 'prepare' ? '' : 'The test timer starts when you click Next.')}</p></>;
}
