'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { api, ApiError } from '@/lib/api';
import type { Answer, FullExam, FullMeta } from '@/lib/mock';
import { report } from '@/lib/report';
import { findTask } from '@/lib/tasks';
import { closeTone, startTone, wakeTone } from '@/lib/start-tone';
import { beep, SILENCE } from '../practice/audio';
import { useStudio } from '../studio';
import { Loading } from '../ui';
import { AdminStart, ExamScreen, Grading, StaffFill, type Stage } from './exam/exam';
import { Ask, Ic, Layer } from './exam/parts';
import { StartScreens } from './exam/start';
import { useMic } from './mic';
import { Report } from './report';

const PATH = '/api/full-mock';
const spoken = (type = '') => findTask(type)?.section === 'speaking';
type Screen = 'loading' | 'details' | 'exam' | 'marking' | 'report';

/** Full mock: the server owns the questions, the clock, the credit and the marking. This page shows its state and sends answers. */
export function FullMock({ no }: { no: string }) {
  const { pte, save } = useStudio();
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
    if (screen !== 'exam' || !exam || !q || !meta || moving.current || exam.current !== ref.current?.current) return; // the last check: an old render must not act on the next question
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

  /** Admin test: fill this answer, or all empty ones, without waiting for any timer. Before the test it also starts it. */
  const fill = async (all: boolean) => {
    if (moving.current) return;
    moving.current = true; setBusy(true); setError(''); audio.current?.pause();
    try {
      await stop();
      const ex = ref.current?.question ? ref.current : await post({ action: 'start', mock: no });
      apply(await post({ action: 'autofill', attemptId: ex.id, index: ex.current, all }));
    } catch (e) { setError((e as Error).message); } finally { moving.current = false; setBusy(false); }
  };
  const change = (v: Answer) => { draft.current = v; dirty.current = true; setAnswer(v); setSaved(false); };
  const leave = async () => {
    const ex = ref.current!, talk = spoken(ex.question?.type); leaving.current = moving.current = true; setBusy(true); audio.current?.pause();
    try {
      if (talk) await upload(ex);
      if (!talk || recorded.current) await post({ action: 'save', attemptId: ex.id, index: ex.current, answer: draft.current, advance: talk }); // a recorded question is finished, so coming back cannot record over it
    } catch (e) {
      if (talk && recorded.current) { leaving.current = moving.current = false; setBusy(false); return setError(`${(e as Error).message} Your answer is still here.`); } // typed answers were autosaved
    }
    router.push('/mocks');
  };

  const problem = error && <div className="alert" role="alert"><Ic n="info" />{error}{!meta && <button className="xbtn" onClick={() => void load()}>Try again</button>}</div>, title = `PTE Academic Full Mock Test ${no}`;
  if (!meta) return error ? <Layer><div className="center"><div className="card">{problem}<Link className="xbtn" href="/mocks">Back to mock tests</Link></div></div></Layer> : <Loading text="Opening your mock test…" />;
  if (screen === 'loading') return <Loading text="Opening your mock test…" />;

  if (screen === 'report' && exam?.results) return <Report exam={exam} meta={meta} busy={busy} problem={problem} onRemark={async part => {
    setBusy(true); setError('');
    try { apply(await post({ action: 'rescore', attemptId: exam.id, part })); } catch (e) { setError((e as Error).message); } finally { setBusy(false); }
  }} />;
  if (screen === 'marking' && exam) return <Grading marked={marked} total={exam.total}><Link className="xbtn" href="/mocks">Back to mock tests</Link></Grading>;

  if (screen === 'exam' && exam?.question) {
    const q = exam.question, spec = meta.tasks.find(t => t.type === q.type)!;
    return <ExamScreen key={exam.current} {...{ title, answer, stage, busy, problem }} tasks={meta.tasks} parts={meta.parts} current={exam.current} total={exam.total} q={{ ...q, played: q.played || started.current }} onChange={change} audio={audio.current} stream={mic.stream.current}
      left={{ part: exam.partEndsAt - now, question: exam.questionEndsAt - now, look: exam.questionStartedAt + (spec.look ?? 0) * 1000 - now, prepare: (q.responseStartsAt || exam.questionStartedAt + spec.prepare * 1000) - now }}
      onNext={() => void advance()} onExit={() => void leave()} onPlay={() => void playPrompt()} onContinue={() => void respond()} onMic={() => { setError(''); recorded.current = false; }} extra={meta.admin && <StaffFill busy={busy} onNext={() => void fill(false)} onAll={() => void fill(true)} />} />;
  }

  const last = meta.history.find(h => h.id === meta.attemptId && h.status !== 'scored'), none = !meta.credits.unlimited && meta.credits.remaining < 1, left = `${meta.credits.remaining} mock credit${meta.credits.remaining === 1 ? '' : 's'}`;
  const first = <><div className="tip" style={{ marginTop: 24 }}><Ic n={last ? 'save' : 'info'} /><div>{last ? <><h3>{last.status === 'submitted' ? 'Your last test is being marked' : 'You have a test in progress'}</h3>{last.status === 'submitted' ? 'Your results open when they are ready.' : 'Your answers are saved. Continuing uses no extra credit. The timer kept running.'}<br /><button className="txtbtn" disabled={busy} onClick={() => (last.status === 'submitted' ? void get(last.id).then(apply, e => setError(e.message)) : void begin())}>{busy ? 'Opening…' : last.status === 'submitted' ? 'See my marking' : 'Continue my test'}</button>
    {last.status === 'in_progress' && !none && meta.aiReady && <> · <button className="txtbtn" disabled={busy} onClick={() => setAskRestart(true)}>Start again{meta.credits.unlimited ? '' : ' (1 credit)'}</button></>}</>
    : !meta.aiReady ? <><h3>AI marking is not available right now</h3>Please come back later. No credit is used.</> : none ? <><h3>You need 1 mock credit</h3>You can look at the steps, but you cannot start yet.<br /><Link className="txtbtn" href="/credits">Get a mock credit</Link></> : <><h3>{meta.credits.unlimited ? 'Your plan covers this test' : `You have ${left}`}</h3>{meta.credits.unlimited ? 'AI marking is included.' : 'Starting uses 1 mock credit. AI marking is included.'}</>}</div></div>
    {meta.admin && last?.status !== 'submitted' && meta.aiReady && !none && <AdminStart busy={busy} onAll={() => void fill(true)} onStart={() => void begin()} />}</>;
  return <><StartScreens {...{ title, first, busy, problem }} tasks={meta.tasks} parts={meta.parts} canStart={!!last || (meta.aiReady && !none)} credit={last ? 'This opens your unfinished test. No extra credit is used.' : meta.credits.unlimited ? 'Your plan covers this test.' : 'The test uses 1 mock credit when the timer starts.'} onExit={() => router.push('/mocks')} onStart={() => void begin()} />
    {askRestart && last && <Layer cls="only"><Ask icon="info" title="Start again from question 1?" no="Keep my test" yes="Yes, start again" onNo={() => setAskRestart(false)} onYes={() => { setAskRestart(false); void begin(last.id); }}>Your unfinished test will close and you cannot go back to it. {meta.credits.unlimited ? '' : `This uses 1 of your ${left}. `}The timer starts now.</Ask></Layer>}</>;
}
