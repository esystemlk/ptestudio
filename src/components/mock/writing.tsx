'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { api, ApiError } from '@/lib/api';
import { clock, HOW } from '@/lib/mock';
import { beep, SILENCE } from '../practice/audio';
import { useStudio } from '../studio';
import { Heading, Icon, Loading, Says } from '../ui';
import { RunHeader, Written } from './parts';
import { Bar, Marking, Ring } from './report';

interface Score { taskType: string; raw: number; max: number; percent: number; detail?: unknown; scoreFailed?: boolean }
interface Overall { band: number; label: string; partial: boolean; scoredTasks: number; totalTasks: number }
interface Attempt { id: string; mockTitle: string; status: string; taskScores?: Score[]; overall?: Overall }
interface Current { index: number; total: number; taskType: string; label: string; instructions: string; deadlineAt: number; answer: string; content: string; audioUrl: string; playsUsed: number }
interface View { attempt: Attempt; current: Current | null; serverNow: number }
interface Info { id: string; title: string; description?: string; totalQuestions: number; totalSeconds: number; complete: boolean }
const NAMES: Record<string, string> = { swt: 'Summarize Written Text', 'write-essay': 'Write Essay', 'summarize-spoken-text': 'Summarize Spoken Text', 'write-from-dictation': 'Write from Dictation' };
const SECONDS: Record<string, number> = { 'write-essay': 1200, 'write-from-dictation': 60 }; // the rest have 600; only for the ring around the clock

/** Writing mock (smartlabs.lk /api/mock/*): typed questions, each with its own clock on the server. */
export function WritingMock({ id }: { id: string }) {
  const { credits, open, close, toast } = useStudio(), router = useRouter(), past = useSearchParams().get('attempt'), credit = credits.find(c => c.id === 'mock')!;
  const [info, setInfo] = useState<Info | null>(null), [state, setState] = useState<'loading' | 'ready' | 'resume' | 'exam' | 'marking' | 'report'>('loading');
  const [attempt, setAttempt] = useState<Attempt | null>(null), [q, setQ] = useState<Current | null>(null), [text, setText] = useState(''), [left, setLeft] = useState(0);
  const [busy, setBusy] = useState(false), [error, setError] = useState(''), [sound, setSound] = useState<'idle' | 'playing' | 'done'>('idle');
  const aid = useRef(''), skew = useRef(0), draft = useRef(''), dirty = useRef(false), moving = useRef(false), retryAt = useRef(0), blur = useRef(0), paste = useRef(0), audio = useRef<HTMLAudioElement | null>(null);

  const submit = useCallback(async () => {
    setState('marking'); setError('');
    try { setAttempt((await api<{ attempt: Attempt }>('/api/mock/submit', { attemptId: aid.current })).attempt); setState('report'); scrollTo(0, 0); }
    catch (e) { setError((e as Error).message); } // the attempt stays submitted: trying again never uses another credit
  }, []);
  const view = useCallback(async () => {
    const v = await api<View>(`/api/mock/attempt/${aid.current}`);
    skew.current = v.serverNow - Date.now(); setAttempt(v.attempt);
    if (v.attempt.status === 'scored') return setState('report');
    if (!v.current) return void submit();
    setQ(v.current); draft.current = v.current.answer ?? ''; setText(draft.current); dirty.current = false; blur.current = paste.current = 0;
    setLeft(v.current.deadlineAt - v.serverNow); setSound(v.current.playsUsed ? 'done' : 'idle'); setState('exam'); scrollTo(0, 0);
  }, [submit]);
  const load = useCallback(async () => {
    setError('');
    try {
      const [l, r] = await Promise.all([api<{ mocks: Info[] }>('/api/mock/list'), api<{ state: string; attemptId?: string }>(`/api/mock/resolve?mockId=${encodeURIComponent(id)}`)]);
      setInfo(l.mocks.find(m => m.id === id) ?? null);
      aid.current = r.attemptId ?? '';
      if (past) { aid.current = past; return await view(); } // an older report, opened from My attempts
      if (r.state === 'scored') await view(); else if (r.state === 'submitted') void submit(); else setState(r.state === 'in_progress' ? 'resume' : 'ready');
    } catch (e) { setError((e as Error).message); }
  }, [id, past, view, submit]);
  useEffect(() => { void load(); return () => audio.current?.pause(); }, [load]);

  const start = async () => {
    setBusy(true); setError('');
    audio.current ??= new Audio(); audio.current.src = SILENCE; audio.current.play().catch(() => {});
    try { if (state !== 'resume') aid.current = (await api<{ attemptId: string }>('/api/mock/start', { mockId: id })).attemptId; await view(); }
    catch (e) { setError((e as Error).message); scrollTo(0, 0); } finally { setBusy(false); }
  };
  const next = useCallback(async () => {
    if (moving.current || !q) return;
    moving.current = true; setBusy(true); setError(''); audio.current?.pause();
    try {
      const r = await api<{ finished: boolean }>('/api/mock/save', { attemptId: aid.current, index: q.index, answer: draft.current, advance: true, blurCount: blur.current, pasteCount: paste.current });
      if (r.finished) void submit(); else await view();
    } catch (e) {
      // 4xx: this question already closed on the server, so show where the exam is now.
      if (e instanceof ApiError && e.status < 500 && e.status !== 401) await view().catch(x => setError(x.message)); else setError(`${(e as Error).message} Your answer is still here.`);
      retryAt.current = Date.now() + 5000;
    } finally { moving.current = false; setBusy(false); }
  }, [q, view, submit]);

  useEffect(() => {
    if (state !== 'exam' || !q) return;
    const t = setInterval(() => { const ms = q.deadlineAt - Date.now() - skew.current; setLeft(ms); if (ms <= 0 && Date.now() >= retryAt.current) void next(); }, 250);
    const s = setInterval(async () => { if (!dirty.current || moving.current) return; dirty.current = false; await api('/api/mock/save', { attemptId: aid.current, index: q.index, answer: draft.current }).catch(() => { dirty.current = true; }); }, 5000);
    return () => { clearInterval(t); clearInterval(s); };
  }, [state, q, next]);
  useEffect(() => {
    if (state !== 'exam') return;
    const warn = (e: BeforeUnloadEvent) => { e.preventDefault(); e.returnValue = ''; }, away = () => { blur.current++; };
    document.body.classList.add('focus-mode'); addEventListener('beforeunload', warn); addEventListener('blur', away);
    return () => { document.body.classList.remove('focus-mode'); removeEventListener('beforeunload', warn); removeEventListener('blur', away); };
  }, [state]);

  const play = async () => {
    const a = audio.current ??= new Audio(); setSound('playing'); setError('');
    try { await api('/api/mock/play', { attemptId: aid.current, index: q!.index }); a.onended = async () => { await beep(a); setSound('done'); }; a.src = q!.audioUrl; await a.play(); }
    catch (e) { const used = e instanceof ApiError && e.status < 500; setSound(used ? 'done' : 'idle'); setError(used ? e.message : 'The recording could not play. Check your connection and try again.'); }
  };
  const leave = async () => { close(); audio.current?.pause(); moving.current = true; await api('/api/mock/save', { attemptId: aid.current, index: q!.index, answer: draft.current }).catch(() => {}); router.push('/mocks'); };

  const problem = error && <div className="notice problem" role="alert"><span>{error}</span>{state === 'loading' && <button className="button small" onClick={() => void load()}>Try again</button>}{state === 'marking' && <button className="button small" onClick={() => void submit()}>Try marking again</button>}</div>;
  const back = <Link className="back-button" href="/mocks"><Icon name="back" />Mock tests</Link>;
  if (state === 'loading') return error ? <div className="page">{back}{problem}</div> : <Loading text="Opening your mock test…" />;
  if (state === 'marking') return <div className="page">{back}{problem}<section className="panel soon" role="status"><h1>Your answers are saved.</h1><p>{error ? 'The marking did not finish. No extra credit is needed to try again.' : 'We’re marking them now. This can take up to 5 minutes. Please keep this page open.'}</p>{!error && <progress aria-label="Marking" />}</section></div>;

  if (state === 'exam' && q) {
    const listen = ['summarize-spoken-text', 'write-from-dictation'].includes(q.taskType);
    const ask = () => open('Leave the mock test?', <><p>The clock keeps running while you are away. Your answer is saved, and you can come back without using another credit.</p><div className="modal-actions"><button className="button secondary" onClick={close}>Keep going</button><button className="button" onClick={() => void leave()}>Save and leave</button></div></>);
    return <div className="page writing"><RunHeader text={`Question ${q.index + 1} of ${q.total}`} done={q.index} total={q.total} left={left} share={left / 1000 / (SECONDS[q.taskType] ?? 600)} onExit={ask} />
      {problem}<Heading title={q.label} text={attempt?.mockTitle ?? ''} />
      <section className="panel practice-card" key={q.index}><p className="instruction">{q.instructions || HOW[q.taskType]}</p>
        {listen && <div className="mock-stage" role="status"><Icon name="headphones" /><strong>{{ idle: 'The recording plays once.', playing: 'Listen carefully.', done: 'The recording has played.' }[sound]}</strong>{sound === 'idle' && <button className="button small" disabled={!q.audioUrl} onClick={() => void play()}>Play the recording</button>}</div>}
        {q.content && <div className="passage">{q.content}</div>}
        <Written value={text} rows={q.taskType === 'write-essay' ? 14 : q.taskType === 'write-from-dictation' ? 3 : 6} onChange={v => { draft.current = v; dirty.current = true; setText(v); }} status={left < 120000 ? `${clock(left)} left` : undefined} onPaste={() => { paste.current++; toast('Pasting is off in a mock test. Please type your answer.'); }} />
        <div className="practice-actions"><small>You can’t come back to this question.</small><button className="button" disabled={busy} onClick={() => void next()}>{busy ? 'Saving…' : q.index + 1 === q.total ? 'Finish the test' : 'Next question'}</button></div></section></div>;
  }

  const can = credit.unlimited || credit.paid > 0, balance = credit.unlimited ? 'Your plan covers this.' : `You have ${credit.paid} mock credit${credit.paid === 1 ? '' : 's'}.`;
  const go = () => can ? open(`Start ${info?.title ?? 'this mock'}?`, <><p>The clock starts now. {credit.unlimited ? '' : 'This uses 1 mock credit. '}{balance}</p><div className="modal-actions"><button className="button secondary" onClick={close}>Not now</button><button className="button" onClick={() => { close(); void start(); }}>Start the test</button></div></>) : router.push('/credits');
  if (state === 'report' && attempt?.overall) {
    const { overall, taskScores = [] } = attempt;
    return <div className="page mock-report">{back}{problem}<Heading title="Your writing mock report" text={attempt.mockTitle} />
      <Says pic="pip/finished" title="You finished the test.">Take a break, then open each answer below to see its feedback.</Says>
      <div className="progress-summary"><section className="panel score-overview"><h3>Writing score</h3><Ring value={overall.band} /><p>{overall.label}</p></section>
        <section className="panel trend-panel"><h3>By question type</h3><div className="score-rows">{Object.keys(NAMES).map(t => { const mine = taskScores.filter(s => s.taskType === t && !s.scoreFailed), v = mine.reduce((n, s) => n + s.percent, 0) / (mine.length || 1); return <Bar key={t} name={NAMES[t]} value={v}>{mine.length ? `${Math.round(v)}%` : '–'}</Bar>; })}</div></section></div>
      {overall.partial && <div className="notice"><Icon name="help" />Some answers could not be marked. Your score uses the {overall.scoredTasks} of {overall.totalTasks} that were.</div>}
      <div className="panel">{taskScores.map((s, i) => <details className="mock-row" key={i}><summary><small>Q{i + 1}</small><b>{NAMES[s.taskType]}</b><strong className={s.percent < 65 ? 'wrong' : 'right'}>{s.scoreFailed ? '–' : `${Math.round(s.percent)}%`}</strong></summary><div>{s.scoreFailed ? <p>This answer could not be marked.</p> : (s.detail as { skipped?: boolean })?.skipped ? <p>No answer.</p> : <Marking type={s.taskType} detail={s.detail} />}</div></details>)}</div>
      <div className="notice"><Icon name="help" />This is a SmartLabs practice estimate, not an official Pearson score.</div>
      {info && <div className="quick"><button className="button secondary" disabled={busy} onClick={go}>Take it again{credit.unlimited ? '' : ' · 1 credit'}</button></div>}</div>;
  }
  if (!info) return <div className="page">{back}<section className="panel empty-state"><h3>This mock test is not available</h3><p>Choose another one from Mock tests.</p></section></div>;
  return <div className="page">{back}<Heading title={info.title} text={info.description || 'Four writing tasks, marked by AI.'} />{problem}
    <section className="panel practice-card"><h2>{info.totalQuestions} questions, {Math.round(info.totalSeconds / 60)} minutes</h2><ul className="plain"><li>Answer in order. You can’t go back.</li><li>Each recording plays once, so put your headphones on.</li><li>Pasting is off. Type every answer.</li><li>The clock keeps running if you leave.</li></ul>
      <div className="practice-actions"><small>{state === 'resume' ? 'You have an open attempt. No extra credit is used.' : balance}</small><button className="button" disabled={busy || !info.complete} onClick={() => (state === 'resume' ? void start() : go())}>{busy ? 'Opening…' : state === 'resume' ? 'Continue my test' : can ? 'Start the test' : 'Get a mock credit'}</button></div></section></div>;
}
