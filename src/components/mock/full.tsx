'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { api, ApiError } from '@/lib/api';
import { clock, HOW, questionTime, type Answer, type FullExam, type FullMeta } from '@/lib/mock';
import { report } from '@/lib/report';
import { findTask } from '@/lib/tasks';
import { closeTone, startTone, wakeTone } from '@/lib/start-tone';
import { beep, SILENCE } from '../practice/audio';
import { useStudio } from '../studio';
import { Heading, Icon, Loading } from '../ui';
import { useMic } from './mic';
import { MockAnswer, RunHeader, Written } from './parts';
import { Report } from './report';

const PATH = '/api/full-mock';
const TYPED = ['swt', 'write-essay', 'summarize-spoken-text', 'write-from-dictation'];
const spoken = (type = '') => findTask(type)?.section === 'speaking';
type Screen = 'loading' | 'details' | 'check' | 'intro' | 'exam' | 'marking' | 'report';
type Stage = '' | 'look' | 'listening' | 'blocked' | 'interrupted' | 'prepare' | 'record' | 'mic';

/** Full mock: the server owns the questions, the clock, the credit and the marking. This page shows its state and sends answers. */
export function FullMock({ no }: { no: string }) {
  const { pte, save, open, close, toast } = useStudio();
  const router = useRouter(), wanted = useSearchParams().get('attempt'), mic = useMic();
  const [screen, setScreen] = useState<Screen>('loading'), [meta, setMeta] = useState<FullMeta | null>(null), [exam, setExam] = useState<FullExam | null>(null);
  const [answer, setAnswer] = useState<Answer>(''), [stage, setStage] = useState<Stage>(''), [now, setNow] = useState(0), [saved, setSaved] = useState(true);
  const [busy, setBusy] = useState(false), [error, setError] = useState(''), [marked, setMarked] = useState(0);
  const ref = useRef<FullExam | null>(null), draft = useRef<Answer>(''), dirty = useRef(false), shown = useRef(-1), skew = useRef(0), audio = useRef<HTMLAudioElement | null>(null);
  const started = useRef(false), recorded = useRef(false), toned = useRef<'' | 'playing' | 'done'>(''), moving = useRef(false), retryAt = useRef(0), queue = useRef<number[]>([]), leaving = useRef(false);
  const { reset, stop, start, connect } = mic;

  const apply = useCallback((d: FullExam) => {
    skew.current = d.serverNow - Date.now(); setNow(d.serverNow);
    ref.current = d; setExam(d); queue.current = d.pending; setMarked(d.scored);
    if (shown.current !== d.current) {
      shown.current = d.current; draft.current = d.question?.answer ?? ''; setAnswer(draft.current); dirty.current = false; setSaved(true);
      started.current = recorded.current = false; toned.current = ''; reset(); setStage(''); scrollTo(0, 0);
    }
    setScreen(d.status === 'scored' ? 'report' : d.status === 'submitted' ? 'marking' : 'exam');
  }, [reset]);
  const post = useCallback((body: object) => api<FullExam>(PATH, body), []);
  const get = useCallback((id: string) => api<FullExam>(`${PATH}?attemptId=${encodeURIComponent(id)}`), []);

  const load = useCallback(async () => {
    setError('');
    try {
      const m = await api<FullMeta>(`${PATH}?mock=${no}`); setMeta(m);
      // A running exam opens from its own button: browsers only allow sound and recording after a tap.
      if (wanted && m.history.find(h => h.id === wanted)?.status !== 'in_progress') apply(await get(wanted)); else setScreen('details');
    } catch (e) { setError((e as Error).message); setScreen('details'); }
  }, [no, wanted, apply, get]);
  useEffect(() => { void load(); }, [load]);

  useEffect(() => {
    if (screen !== 'exam') return;
    const warn = (e: BeforeUnloadEvent) => { e.preventDefault(); e.returnValue = ''; }, t = setInterval(() => setNow(Date.now() + skew.current), 250);
    document.body.classList.add('focus-mode'); addEventListener('beforeunload', warn);
    return () => { clearInterval(t); document.body.classList.remove('focus-mode'); removeEventListener('beforeunload', warn); };
  }, [screen]);
  useEffect(() => { leaving.current = false; return () => { leaving.current = true; audio.current?.pause(); closeTone(); }; }, []);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { const n = Math.max(meta?.history.filter(h => h.status === 'scored').length ?? 0, exam?.status === 'scored' ? 1 : 0); if (n > (pte.mocks ?? 0)) void save({}, { mocks: n }); }, [exam?.status, meta]);

  useEffect(() => { const ex = ref.current; if (error) report('mock', error, ex?.question ? `question ${ex.current + 1}, ${ex.question.type}` : 'before the test'); }, [error]);
  const [askRestart, setAskRestart] = useState(false);
  const begin = async (restart?: string) => {
    setBusy(true); setError('');
    // Unlocks this one audio player for the whole exam (iPhones need a tap first).
    audio.current ??= new Audio(); audio.current.src = SILENCE; audio.current.play().catch(() => {}); wakeTone();
    // The microphone comes first, so a blocked one never costs a credit.
    try { await connect(); apply(await post({ action: 'start', mock: no, restart })); } catch (e) { setError((e as Error).message); } finally { setBusy(false); }
  };

  const upload = useCallback(async (ex: FullExam) => {
    const blob = await stop();
    if (!blob?.size) return;
    const form = new FormData(); form.set('attemptId', ex.id); form.set('index', String(ex.current)); form.set('audio', blob, 'response');
    try { await api(PATH, form); } catch (e) { if (!(e instanceof ApiError && e.status === 409)) throw e; } // 409: too late for this question, so move on
  }, [stop]);
  const advance = useCallback(async () => {
    const ex = ref.current;
    if (moving.current || !ex?.question) return;
    moving.current = true; setBusy(true); setError(''); audio.current?.pause();
    try {
      if (spoken(ex.question.type)) await upload(ex);
      const d = await post({ action: 'save', attemptId: ex.id, index: ex.current, answer: draft.current, advance: true });
      if (!leaving.current) apply(d);
    } catch (e) { setError(`${(e as Error).message} Your answer is still here.`); retryAt.current = Date.now() + 5000; }
    finally { moving.current = false; setBusy(false); }
  }, [apply, post, upload]);

  const respond = useCallback(async () => {
    const ex = ref.current!;
    if (!spoken(ex.question!.type)) return setStage('');
    try { const d = await post({ action: 'respond', attemptId: ex.id, index: ex.current }); if (!leaving.current) apply(d); } catch (e) { setError((e as Error).message); setStage('interrupted'); }
  }, [apply, post]);
  /** The beep that means "start speaking now". */
  const speakTone = useCallback(async () => {
    const at = ref.current!.current; toned.current = 'playing';
    await startTone();
    if (ref.current?.current === at) toned.current = 'done';
  }, []);
  const playPrompt = useCallback(async () => {
    const ex = ref.current!, a = audio.current ??= new Audio(), same = () => ref.current?.current === ex.current && !leaving.current;
    started.current = true; setStage('listening');
    try {
      await post({ action: 'play', attemptId: ex.id, index: ex.current });
      if (!same()) return;
      a.onended = async () => {
        const type = ex.question!.type, prepares = spoken(type) && !!meta?.tasks.find(t => t.type === type)?.prepare; // with preparation time, the beep waits until the microphone opens
        if (same() && !prepares) await (spoken(type) ? speakTone() : beep(a));
        if (same()) void respond();
      };
      a.src = ex.question!.audioUrl; await a.play(); setError('');
    } catch { if (same()) setStage('blocked'); }
  }, [post, respond, meta, speakTone]);

  // Runs four times a second: starts the audio, then the recording, and moves on when the time is up.
  useEffect(() => {
    const q = exam?.question;
    if (screen !== 'exam' || !exam || !q || !meta || moving.current) return;
    if (q.audioUrl && !q.played && !started.current) return now < exam.questionStartedAt + (meta.tasks.find(t => t.type === q.type)?.look ?? 0) * 1000 ? setStage('look') : void playPrompt();
    if (spoken(q.type)) {
      if (q.audioUrl && !q.responseStartsAt) { if (q.played && !started.current) setStage('interrupted'); }
      else {
        const starts = q.responseStartsAt || exam.questionStartedAt + (meta.tasks.find(t => t.type === q.type)?.prepare ?? 0) * 1000;
        if (now >= starts - 500 && !toned.current) void speakTone(); // the end of the preparation, so it takes no answer time and is not recorded
        if (now < starts) setStage('prepare');
        else if (!recorded.current && toned.current === 'done') { recorded.current = true; setStage('record'); start().catch(e => { setError(e.message); setStage('mic'); }); }
      }
    }
    if (now >= Math.min(exam.questionEndsAt, exam.partEndsAt) && Date.now() >= retryAt.current) void advance();
  }, [now, exam, screen, meta, playPrompt, start, advance, speakTone]);

  // Typed and chosen answers are saved every 3 seconds.
  useEffect(() => {
    if (screen !== 'exam') return;
    const t = setInterval(async () => {
      const ex = ref.current;
      if (!dirty.current || moving.current || !ex?.question) return;
      dirty.current = false;
      try {
        const d = await post({ action: 'save', attemptId: ex.id, index: ex.current, answer: draft.current });
        if (ref.current?.current !== ex.current || moving.current) return;
        if (d.current !== ex.current) apply(d); else if (!dirty.current) setSaved(true);
      } catch { dirty.current = true; }
    }, 3000);
    return () => clearInterval(t);
  }, [screen, post, apply]);

  // Marking goes one answer at a time, during the exam and after it, and continues from any later visit.
  const id = exam?.id, running = screen === 'exam' || screen === 'marking';
  useEffect(() => {
    if (!id || !running) return;
    let on = true, working = false;
    const tick = async () => {
      if (working || !on) return;
      working = true;
      try {
        const index = queue.current[0];
        if (index !== undefined) {
          await api(PATH, { action: 'score', attemptId: id, index });
          const d = await get(id);
          if (!on) return;
          queue.current = d.pending; setMarked(d.scored);
          if (!moving.current && (d.current > ref.current!.current || d.status !== ref.current!.status)) apply(d);
        } else if (ref.current?.status === 'submitted') { const d = await post({ action: 'finish', attemptId: id }); if (on) apply(d); }
      } catch { queue.current = [...queue.current.slice(1), ...queue.current.slice(0, 1)]; /* try another one, then come back to this */ }
      finally { working = false; }
    };
    void tick(); const t = setInterval(() => void tick(), 4000);
    return () => { on = false; clearInterval(t); };
  }, [id, running, apply, get, post]);

  const change = (v: Answer) => { draft.current = v; dirty.current = true; setAnswer(v); setSaved(false); };
  const leave = async () => {
    const ex = ref.current!; leaving.current = moving.current = true; audio.current?.pause(); close();
    try { if (spoken(ex.question?.type)) await upload(ex); else await post({ action: 'save', attemptId: ex.id, index: ex.current, answer: draft.current }); } catch { /* autosave already sent all but the last seconds */ }
    router.push('/mocks');
  };
  const askLeave = () => open('Leave the mock test?', <><p>The clock keeps running while you are away. You can come back to this attempt from Mock tests without using another credit.</p><div className="modal-actions"><button className="button secondary" onClick={close}>Keep going</button><button className="button" onClick={() => void leave()}>Save and leave</button></div></>);

  const problem = error && <div className="notice problem" role="alert"><span>{error}</span>{!meta && <button className="button small" onClick={() => void load()}>Try again</button>}</div>;
  if (!meta) return error ? <div className="page">{problem}</div> : <Loading text="Opening your mock test…" />;
  if (screen === 'loading') return <Loading text="Opening your mock test…" />;

  if (screen === 'report' && exam?.results) return <Report exam={exam} meta={meta} busy={busy} problem={problem} onRemark={async part => {
    setBusy(true); setError('');
    try { apply(await post({ action: 'rescore', attemptId: exam.id, part })); } catch (e) { setError((e as Error).message); scrollTo(0, 0); } finally { setBusy(false); }
  }} />;
  if (screen === 'marking' && exam) return <div className="page"><section className="panel soon"><h1>Your answers are saved.</h1><p>We’re marking them now. This takes a few minutes. Your report opens here when it is ready.</p>
    <strong className="big-score">{marked} / {exam.total}</strong><progress max={exam.total} value={marked} aria-label="Answers marked" /><p>You can leave and come back. Marking continues when you open this page again.</p><Link className="button secondary" href="/mocks">Back to mock tests</Link></section></div>;

  if (screen === 'exam' && exam?.question) {
    const q = exam.question, spec = meta.tasks.find(t => t.type === q.type)!, talk = spoken(q.type), typed = TYPED.includes(q.type), part = meta.parts[q.part];
    const time = questionTime(exam, meta.tasks, now);
    const startsAt = q.responseStartsAt || exam.questionStartedAt + spec.prepare * 1000;
    const status = { '': '', look: `The recording starts in ${clock(exam.questionStartedAt + (spec.look ?? 0) * 1000 - now)}`, listening: 'Listen. The recording plays once.', blocked: 'Your browser stopped the sound from starting by itself. Press “Play it now”. Next time, use Chrome, Edge, Opera or Opera GX.', interrupted: 'The recording has already played. It cannot play again.', prepare: `Prepare. Speak after the beep, in ${clock(startsAt - now)}`, record: `Speak now. ${clock(exam.questionEndsAt - now)} left`, mic: 'The microphone stopped.' }[stage];
    return <div className={`page ${findTask(q.type)?.section}`}>
      <RunHeader text={`Question ${exam.current + 1} of ${exam.total}`} done={exam.current} total={exam.total} label="Section time" left={exam.partEndsAt - now} share={(exam.partEndsAt - now) / 1000 / part.seconds} onExit={askLeave} />
      {problem}
      <div className="page-heading"><div><h1>{spec.label}</h1><p>Part {q.part + 1} of {meta.parts.length} · {part.label}</p></div></div>
      {time && <div className={`question-time ${!talk && time.left <= Math.min(60000, time.total / 4) ? 'low' : ''}`}><Icon name="clock" /><span>{talk ? 'Time to speak' : time.shared ? 'Suggested time for this question' : 'Time for this question'}<small>{talk ? `${spec.prepare ? `First you have ${spec.prepare} seconds to prepare. ` : ''}Start speaking after the beep.` : time.shared ? 'You can take longer, but it uses time from the other questions in this section.' : ''}</small></span><strong>{talk ? clock(time.total) : time.shared && !time.left ? 'Time to move on' : clock(time.left)}</strong></div>}
      <section className="panel practice-card" key={exam.current}>
        <p className="instruction">{HOW[q.type] ?? 'Choose the one best answer.'}</p>
        {status && <div className={`mock-stage ${stage}`} role="status"><Icon name={stage === 'listening' ? 'headphones' : stage === 'prepare' || stage === 'look' ? 'clock' : 'mic'} /><strong>{status}</strong>{stage === 'record' && <small>{mic.volume}</small>}
          {stage === 'blocked' && <button className="button small" onClick={() => void playPrompt()}>Play it now</button>}{stage === 'interrupted' && talk && <button className="button small" onClick={() => void respond()}>Continue to my answer</button>}{stage === 'mic' && <button className="button small" onClick={() => { setError(''); recorded.current = false; }}>Try again</button>}</div>}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {q.imageUrl && <img className="question-image" src={q.imageUrl} alt={q.type === 'describe-image' ? 'Describe what this image shows' : 'Picture for this question'} />}
        {talk || typed ? <>{q.text && <div className="passage">{q.text}</div>}{q.question && <p>{q.question}</p>}{typed && <Written value={String(answer)} onChange={change} rows={q.type === 'write-essay' ? 14 : q.type === 'write-from-dictation' ? 3 : 6} status={saved ? 'Saved' : 'Saving…'} onPaste={() => toast('Pasting is off in a mock test. Please type your answer.')} />}</>
          : <MockAnswer q={q} value={answer} onChange={change} />}
        <div className="practice-actions"><small>You can’t come back to this question.</small><button className="button" disabled={busy || (talk && !mic.recording && !error)} onClick={() => void advance()}>{busy ? 'Saving…' : exam.current === exam.total - 1 ? 'Finish the test' : 'Next question'}</button></div>
      </section></div>;
  }
  if (screen === 'check') return <Check mic={mic} back={() => setScreen('details')} next={() => setScreen('intro')} />;
  if (screen === 'intro') return <Intro mic={mic} back={() => setScreen('check')} begin={() => void begin()} busy={busy} problem={problem} free={meta.credits.unlimited} />;

  const last = meta.history.find(h => h.id === meta.attemptId && h.status !== 'scored'), none = !meta.credits.unlimited && meta.credits.remaining < 1;
  return <div className="page"><Link className="back-button" href="/mocks"><Icon name="back" />Mock tests</Link>
    <Heading title={`PTE Academic · Mock 0${no}`} text="Three parts, four skills, one clear report." />{problem}
    <div className="practice-layout"><section className="panel practice-card"><h2>{meta.total} questions, about 2 hours 40 minutes</h2>
      {meta.parts.map((p, i) => <details className="mock-part" key={p.label} open={!i}><summary><b>{p.label}</b><span>{meta.tasks.filter(t => t.part === i).reduce((n, t) => n + t.count, 0)} questions · up to {p.seconds / 60} min</span></summary><ul>{meta.tasks.filter(t => t.part === i).map(t => <li key={t.type}>{t.label} <b>×{t.count}</b></li>)}</ul></details>)}</section>
      <aside className="practice-side"><section className="panel"><h3>Before you start</h3><ul><li>Answer in order. You can’t go back.</li><li>Each recording plays once.</li><li>The clock keeps running if you leave.</li><li>Use headphones in a quiet place.</li></ul></section>
        <section className="panel"><h3>{last ? 'You have an open attempt' : meta.credits.unlimited ? 'Your plan covers this' : `${meta.credits.remaining} mock credit${meta.credits.remaining === 1 ? '' : 's'}`}</h3>
          <p>{last ? 'Continue it. No extra credit is used.' : meta.credits.unlimited ? 'AI marking is included.' : 'Starting uses 1 mock credit. AI marking is included.'}</p>
          {last ? <button className="button" disabled={busy} onClick={() => (last.status === 'submitted' ? void get(last.id).then(apply, e => setError(e.message)) : void begin())}>{last.status === 'submitted' ? 'See my marking' : busy ? 'Opening…' : 'Continue my test'}</button>
            : !meta.aiReady ? <p>AI marking is not available right now. Please come back later. No credit is used.</p>
              : none ? <Link className="button" href="/credits">Get a mock credit</Link> : <button className="button" onClick={() => setScreen('check')}>Get ready</button>}</section>
        {last?.status === 'in_progress' && <section className="panel"><h3>Start again from question 1</h3>
          {none ? <><p>You need 1 mock credit to start again.</p><Link className="button secondary" href="/credits">Get a mock credit</Link></>
            : !meta.aiReady ? <p>AI marking is not available right now. Please come back later.</p>
              : !askRestart ? <><p>{meta.credits.unlimited ? 'Your plan covers a new test.' : 'A new test uses 1 mock credit.'}</p><button className="button secondary" disabled={busy} onClick={() => setAskRestart(true)}>Start again{meta.credits.unlimited ? '' : ' · 1 credit'}</button></>
                : <div role="alert"><p>Your unfinished test will close and you cannot go back to it. {meta.credits.unlimited ? '' : `This uses 1 of your ${meta.credits.remaining} mock credits. `}The clock starts now.</p><button className="button" disabled={busy} onClick={() => void begin(last.id)}>{busy ? 'Starting…' : 'Yes, start again'}</button> <button className="button secondary" disabled={busy} onClick={() => setAskRestart(false)}>Keep my test</button></div>}</section>}</aside></div></div>;
}

type Mic = ReturnType<typeof useMic>;
function Check({ mic, back, next }: { mic: Mic; back: () => void; next: () => void }) {
  const [heard, setHeard] = useState(false), [url, setUrl] = useState(''), [error, setError] = useState('');
  useEffect(() => () => { if (url) URL.revokeObjectURL(url); }, [url]);
  const record = async () => {
    setError('');
    if (mic.recording) { const b = await mic.stop(); mic.reset(); if (b?.size) setUrl(URL.createObjectURL(b)); } else await mic.start().catch(e => setError(e.message));
  };
  return <div className="page"><Heading title="Check your sound" text="Nothing starts yet and no credit is used." />
    <div className="two-up"><section className="panel practice-card"><h2>1. Headphones</h2><p className="instruction">Play the test sound and set a comfortable volume. In speaking questions, this same beep tells you to start speaking.</p><button className="button secondary" onClick={() => void startTone()}><Icon name="headphones" />Play test sound</button><label className="model-choice"><input type="checkbox" checked={heard} onChange={e => setHeard(e.target.checked)} /> I can hear it clearly</label></section>
      <section className="panel practice-card"><h2>2. Microphone</h2><p className="instruction">Record a few words, then listen back.</p><button className="button secondary" onClick={() => void record()}><Icon name={mic.recording ? 'stop' : 'mic'} />{mic.recording ? 'Stop' : 'Record a sample'}</button><p role="status">{mic.recording ? mic.volume || 'Recording…' : ''}</p>{url && <audio controls src={url} aria-label="Your sample" />}{error && <div className="notice problem" role="alert"><span>{error}</span></div>}</section></div>
    <div className="practice-actions"><button className="button secondary" onClick={back}>Back</button><button className="button" disabled={!heard || !url || mic.recording} onClick={next}>Continue</button></div></div>;
}

/** The real exam opens with an introduction that is not scored. Practising it is optional and it is never sent. */
function Intro({ mic, back, begin, busy, problem, free }: { mic: Mic; back: () => void; begin: () => void; busy: boolean; problem: React.ReactNode; free: boolean }) {
  const [left, setLeft] = useState(30000), { recording, start, stop, reset } = mic;
  useEffect(() => {
    if (!recording) return setLeft(30000);
    const end = Date.now() + 30000, t = setInterval(() => { const ms = end - Date.now(); setLeft(ms); if (ms <= 0) void stop(); }, 250);
    return () => clearInterval(t);
  }, [recording, stop]);
  return <div className="page"><Heading title="Introduce yourself" text="The real exam starts with this. It is not scored, and here it is not saved." />{problem}
    <section className="panel practice-card"><p className="instruction">Talk for up to 30 seconds about your interests, your study plans, or why you are learning English.</p><button className="button secondary" onClick={() => void (recording ? stop() : start().catch(() => {}))}><Icon name={recording ? 'stop' : 'mic'} />{recording ? `Stop · ${clock(left)}` : 'Practise my introduction'}</button></section>
    <div className="notice"><Icon name="clock" />Ready? The clock starts when you press Start.{free ? '' : ' This uses 1 mock credit.'}</div>
    <div className="practice-actions"><button className="button secondary" onClick={back} disabled={busy || recording}>Back</button><button className="button" disabled={busy || recording} onClick={() => { reset(); begin(); }}>{busy ? 'Starting…' : `Start the test${free ? '' : ' · 1 credit'}`}</button></div></div>;
}
