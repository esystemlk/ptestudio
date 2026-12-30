'use client';
import { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { ApiError } from '@/lib/api';
import { poolsFor } from '@/lib/credits';
import type { Feedback } from '@/lib/feedback';
import { recordAttempt } from '@/lib/history';
import type { Mark } from '@/lib/mark';
import { earn } from '@/lib/progress';
import { script, useQuestions, type Question } from '@/lib/questions';
import { average, outOf, pickTest, SKILL_PLAN, skillCount, to90, type SkillKind, type Step } from '@/lib/skill-test';
import { markRecording } from '@/lib/speaking';
import { findTask, type Task } from '@/lib/tasks';
import { stageText, useSkillRun } from '@/lib/use-skill-run';
import { scoreWfd } from '@/lib/wfd';
import { LeoLock } from '../leo';
import { AutoAnswer } from '../practice/answers';
import { FeedbackPanel, Panel, Words } from '../practice/feedback';
import { HELP } from '../practice/runner';
import { useStudio } from '../studio';
import { Heading, Icon, Loading } from '../ui';

interface Item { step: Step; q: Question; task: Task }
const DICTATION = 'write-from-dictation';
const useBanks = (kind: SkillKind) => SKILL_PLAN[kind].map(s => useQuestions(s.type)); // eslint-disable-line react-hooks/rules-of-hooks -- the list for a kind never changes

/** Loads the questions of one test. Every question comes from the live question bank. */
function useTest(kind: SkillKind, no: string) {
  const banks = useBanks(kind), ready = banks.every(b => b.list), lists = banks.map(b => b.list);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const items = useMemo<Item[] | null>(() => (ready ? pickTest(kind, no, Object.fromEntries(SKILL_PLAN[kind].map((s, i) => [s.type, lists[i]!]))).map(x => ({ ...x, task: findTask(x.step.type)! })) : null), [ready, kind, no]);
  return { items, error: banks.find(b => b.error)?.error, reload: () => banks.forEach(b => b.error && b.reload()) };
}
/** Saves the scores the same way practice does. */
function useSaveScores() {
  const { user, pte, paid, save, toast } = useStudio();
  return async (kind: SkillKind, no: string, score: number, answers: { item: Item; score: number }[]) => {
    let next = pte;
    for (const { item, score: s } of answers) { const key = `${item.task.id}:${item.q.id}`; next = { ...next, ...earn(next, key), scores: { ...next.scores, [key]: s } }; }
    const id = `${kind}-test-${no}`;
    if (paid) recordAttempt(user.uid, { id, type: id, name: `${kind === 'speaking' ? 'Speaking' : 'Listening'} test ${no}`, section: kind, ai: false }, id, score);
    const xp = (next.xp ?? 0) - (pte.xp ?? 0);
    if (await save({}, { xp: next.xp, streak: next.streak, best: next.best, lastDay: next.lastDay, days: next.days, done: next.done, scores: next.scores }) && xp) toast(`+${xp} XP. Nice work!`);
  };
}
/** Asks the browser to confirm before the page closes, while answers would be lost. */
function useGuard(on: boolean) {
  useEffect(() => { if (!on) return; const stop = (e: BeforeUnloadEvent) => e.preventDefault(); addEventListener('beforeunload', stop); return () => removeEventListener('beforeunload', stop); }, [on]);
}

const Back = () => <Link className="back-button" href="/mocks"><Icon name="back" />Mock tests</Link>;
const Head = ({ kind, no, text }: { kind: SkillKind; no: string; text: string }) => <Heading title={`${kind === 'speaking' ? 'Speaking' : 'Listening'} test ${no}`} text={text} />;
const Parts = ({ kind }: { kind: SkillKind }) => <ul className="plain">{SKILL_PLAN[kind].map(s => <li key={s.type}>{findTask(s.type)!.name} <b>×{s.count}</b></li>)}</ul>;
const Bar = ({ i, count }: { i: number; count: number }) => <div className="skill-run"><strong>Question {i + 1} of {count}</strong><progress max={count} value={i} aria-label="Questions finished" /></div>;

function Stage({ run, speaking }: { run: ReturnType<typeof useSkillRun>; speaking: boolean }) {
  const text = stageText(run.stage, run.left, speaking);
  // The seconds change all the time, so a screen reader hears only the change of stage.
  return text ? <div className={`mock-stage ${run.stage}`} aria-live="off"><Icon name={run.stage === 'listening' ? 'headphones' : ['look', 'prepare'].includes(run.stage) ? 'clock' : run.stage === 'answer' ? 'check' : 'mic'} /><strong>{text}</strong>
    {(run.stage === 'blocked' || run.stage === 'mic') && <button className="button small" onClick={run.retry}>{run.stage === 'mic' ? 'Try again' : 'Play it now'}</button>}</div> : null;
}
function Problem({ test }: { test: ReturnType<typeof useTest> }) {
  if (test.error) return <div className="page"><Back /><div className="notice problem" role="alert"><span>{test.error}</span><button className="button small" onClick={test.reload}>Try again</button></div></div>;
  return test.items ? <div className="page"><Back /><div className="panel empty-state"><p>This test has no questions right now. Please try again later.</p></div></div> : <Loading text="Opening your test…" />;
}

/* ── Listening: free, checked at once, no AI ── */
const Heard = memo(function Heard({ item: { task, q }, n, graded, show, status, onMark, onText }: { item: Item; n: number; graded: boolean; show: boolean; status?: React.ReactNode; onMark: (id: string, m: Mark | null) => void; onText: (id: string, t: string) => void }) {
  const mark = useCallback((m: Mark | null) => onMark(q.id, m), [onMark, q.id]), [text, setText] = useState('');
  // Every question stays on the page, hidden, so its answer is still there for the review.
  return <section className="panel practice-card reading-item" style={show ? undefined : { display: 'none' }}><div className="practice-top"><span className="pill">Question {n}</span><span className="pill">{task.name}</span></div>
    <p className="instruction">{HELP[task.id]}</p>{status}
    {task.id === DICTATION ? graded ? <Words list={scoreWfd(String(q.text), text).analysis} /> : <div className="practice-answer"><label htmlFor={`wfd-${q.id}`}>Your answer</label><textarea className="answer-area" id={`wfd-${q.id}`} rows={3} value={text} spellCheck={false} autoCorrect="off" autoCapitalize="off" placeholder="Type the sentence here…" onChange={e => { setText(e.target.value); onText(q.id, e.target.value); }} /></div>
      : <AutoAnswer task={task} q={q} graded={graded} onMark={mark} />}
    {graded && task.id !== DICTATION && <details className="script"><summary>What the recording says</summary><p>{script(task, q)}{task.id === 'select-missing-word' ? ` ${q.correctAnswer}.` : ''}</p></details>}</section>;
});

export function ListeningTest({ no }: { no: string }) {
  const test = useTest('listening', no), saveScores = useSaveScores(), run = useSkillRun(() => {});
  const [at, setAt] = useState(-1), [take, setTake] = useState(0), [marks, setMarks] = useState<Record<string, Mark | null>>({}), [texts, setTexts] = useState<Record<string, string>>({}), [result, setResult] = useState<Mark | null>(null);
  const onMark = useCallback((id: string, m: Mark | null) => setMarks(all => ({ ...all, [id]: m })), []), onText = useCallback((id: string, t: string) => setTexts(all => ({ ...all, [id]: t })), []);
  useGuard(at >= 0 && !result);
  const { items } = test;
  if (!items?.length || test.error) return <Problem test={test} />;

  const open = (i: number) => { setAt(i); scrollTo(0, 0); run.open({ audioUrl: items[i].q.audioUrl, look: items[i].step.look, prep: 0, record: 0 }); };
  const start = () => { setMarks({}); setTexts({}); setResult(null); setTake(t => t + 1); void run.begin(false); open(0); };
  const finish = () => {
    run.close();
    const all = items.map(item => {
      if (item.task.id === DICTATION) { const r = scoreWfd(String(item.q.text), texts[item.q.id] ?? ''); return { item, tried: !!texts[item.q.id]?.trim(), got: r.correctWords, of: r.totalWords }; }
      const m = marks[item.q.id]; return { item, tried: !!m, got: m?.got ?? 0, of: m?.of ?? outOf(item.q) };
    });
    const sum = { got: all.reduce((n, a) => n + a.got, 0), of: all.reduce((n, a) => n + a.of, 0) };
    setResult(sum); setAt(-1); scrollTo(0, 0);
    void saveScores('listening', no, to90(sum.got, sum.of), all.filter(a => a.tried).map(a => ({ item: a.item, score: to90(a.got, a.of) })));
  };

  if (at < 0 && !result) return <div className="page listening"><Back /><Head kind="listening" no={no} text={`${items.length} questions, about 15 minutes. Free, and checked at once.`} />
    <div className="practice-layout"><section className="panel practice-card"><h2>What is in this test</h2><Parts kind="listening" /></section>
      <aside className="practice-side"><section className="panel"><h3>Before you start</h3><ul><li>Use headphones in a quiet place.</li><li>Each recording starts by itself after 3 seconds and plays once.</li><li>You can’t go back to a question.</li><li>You see every right answer at the end.</li></ul><button className="button" onClick={start}>Start the test</button></section></aside></div></div>;
  return <div className="page listening">{result && <Back />}<Head kind="listening" no={no} text={result ? 'Your result, with every right answer below.' : 'Each recording plays once.'} />
    {result ? <div aria-live="polite"><Panel good={to90(result.got, result.of) >= 63} title={result.got === result.of ? 'All correct!' : `You got ${result.got} of ${result.of} marks.`} score={`${to90(result.got, result.of)}/90`}><p>A SmartLabs practice estimate. Summarize Spoken Text is not in this test, because it needs AI marking.</p></Panel>
      <div className="practice-actions"><Link className="button secondary" href="/mocks">Mock tests</Link><button className="button secondary" onClick={start}>Take it again</button></div></div> : <Bar i={at} count={items.length} />}
    {items.map((item, i) => <Heard key={item.q.id + take} item={item} n={i + 1} graded={!!result} show={!!result || i === at} status={i === at ? <Stage run={run} speaking={false} /> : undefined} onMark={onMark} onText={onText} />)}
    {!result && <div className="practice-actions"><small>You can’t come back to this question.</small><button className="button" onClick={() => (at === items.length - 1 ? finish() : open(at + 1))}>{at === items.length - 1 ? 'Finish and see my score' : 'Next question'}</button></div>}</div>;
}

/* ── Speaking: recorded first, then marked by AI, 1 credit for each answer ── */
interface Said { id: string; blob: Blob | null; url: string; f?: Feedback; error?: string }

export function SpeakingTest({ no }: { no: string }) {
  const test = useTest('speaking', no), saveScores = useSaveScores(), { credits } = useStudio(), count = skillCount('speaking');
  const pools = poolsFor(credits, { id: '', section: 'speaking' }), plan = pools.some(p => p.unlimited), left = pools.reduce((n, p) => n + p.paid, 0);
  const [at, setAt] = useState(-1), [said, setSaid] = useState<Said[]>([]), [phase, setPhase] = useState<'intro' | 'run' | 'mark' | 'report'>('intro'), [error, setError] = useState(''), [busy, setBusy] = useState(false);
  const answers = useRef<Said[]>([]), unlocked = useRef(false); // using the last credit must not hide the result it paid for
  if (plan || left) unlocked.current = true;
  useGuard(phase === 'run' || phase === 'mark');
  const { items } = test;
  const run = useSkillRun(blob => {
    answers.current[at] = { id: crypto.randomUUID(), blob, url: blob ? URL.createObjectURL(blob) : '' };
    if (at + 1 < items!.length) open(at + 1); else { run.close(); setSaid([...answers.current]); void mark(); }
  });
  useEffect(() => () => answers.current.forEach(a => a.url && URL.revokeObjectURL(a.url)), []);
  if (!unlocked.current) return <LeoLock name={`Speaking test ${no}`} section="speaking" />;
  if (!items?.length || test.error) return <Problem test={test} />;

  const open = (i: number) => { const { q, step } = items[i]; setAt(i); scrollTo(0, 0); run.open({ audioUrl: q.audioUrl, look: step.look, prep: step.prep, record: step.record }); };
  const start = async () => {
    setBusy(true); setError('');
    try { await run.begin(true); answers.current.forEach(a => a.url && URL.revokeObjectURL(a.url)); answers.current = []; setSaid([]); setPhase('run'); open(0); } catch (e) { setError((e as Error).message); } finally { setBusy(false); }
  };
  /** Three answers at a time. Called again, it marks only the ones that are still missing, with the same ids, so nothing is charged twice. */
  const mark = async () => {
    setPhase('mark'); scrollTo(0, 0);
    const all = answers.current, queue = all.map((_, i) => i).filter(i => all[i].blob && !all[i].f);
    let noCredit = false;
    await Promise.all([0, 1, 2].map(async () => {
      for (let i = queue.shift(); i !== undefined; i = queue.shift()) {
        if (noCredit) { all[i] = { ...all[i], error: 'There are no credits left for this answer.' }; continue; }
        try { all[i] = { ...all[i], f: await markRecording(items[i].task, items[i].q, i + 1, { blob: all[i].blob!, source: 'microphone' }, all[i].id), error: undefined }; }
        catch (e) { all[i] = { ...all[i], error: (e as Error).message }; noCredit ||= e instanceof ApiError && e.status === 402; }
        setSaid([...all]);
      }
    }));
    setSaid([...all]); setPhase('report');
    if (!all.some(a => a.blob && !a.f)) void saveScores('speaking', no, average(all.map(score)), all.flatMap((a, i) => (a.f ? [{ item: items[i], score: score(a) }] : [])));
  };
  const score = (a: Said) => (a.f ? Math.round((a.f.score / a.f.max) * 90) : 0);

  if (phase === 'intro') return <div className="page speaking"><Back /><Head kind="speaking" no={no} text={`${items.length} questions, about 15 minutes, with the exam’s speaking times. Marked by AI.`} />
    {error && <div className="notice problem" role="alert"><span>{error}</span></div>}
    <div className="practice-layout"><section className="panel practice-card"><h2>What is in this test</h2><Parts kind="speaking" /></section>
      <aside className="practice-side"><section className="panel"><h3>Before you start</h3><ul><li>Use headphones and a microphone in a quiet place.</li><li>Recordings start by themselves and play once.</li><li>Speak after the beep.</li><li>Finish in one go. Your answers are not kept if you leave.</li></ul></section>
        <section className="panel"><h3>{plan ? 'Your plan covers this' : `Uses up to ${count} AI credits`}</h3><p>{plan ? 'AI marking of every answer is included.' : `1 credit for each answer that is marked. You have ${left}. A skipped question uses none.`}</p>
          {plan || left >= count ? <button className="button" disabled={busy} onClick={() => void start()}>{busy ? 'Connecting your microphone…' : 'Start the test'}</button> : <Link className="button" href="/credits">Get more credits</Link>}</section></aside></div></div>;

  if (phase === 'run') {
    const { task, q } = items[at], text = q.situation ?? (task.id === 'read-aloud' ? q.text : '');
    return <div className="page speaking"><Head kind="speaking" no={no} text="Speak after the beep. Each recording plays once." /><Bar i={at} count={items.length} />
      <section className="panel practice-card" key={q.id}><div className="practice-top"><span className="pill"><Icon name="mic" />{task.name}</span></div><p className="instruction">{HELP[task.id]}</p><Stage run={run} speaking />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {task.id === 'describe-image' && <img className="question-image" src={q.imageUrl} alt="Describe what this image shows" />}
        {text && <div className="passage">{text}</div>}</section>
      <div className="practice-actions"><small>You can’t come back to this question.</small>{run.stage === 'record' ? <button className="button" onClick={run.finish}>{at === items.length - 1 ? 'Finish the test' : 'I’m finished. Next'}</button> : <button className="button secondary" disabled={run.stage === 'beep'} onClick={run.finish}>Skip this question</button>}</div></div>;
  }
  const spoken = said.filter(a => a.blob).length, ready = said.filter(a => a.f).length;
  if (phase === 'mark') return <div className="page speaking"><section className="panel soon"><h1>Leo is listening to your answers.</h1><p>This takes one to three minutes. Please keep this page open.</p><strong className="big-score">{ready} / {spoken}</strong><progress max={spoken || 1} value={ready} aria-label="Answers marked" /></section></div>;

  const missing = spoken - ready;
  return <div className="page speaking"><Back /><Head kind="speaking" no={no} text="Your result, with feedback for every answer." />
    {missing ? <div className="notice problem" role="alert"><span>{missing} answer{missing === 1 ? ' is' : 's are'} not marked yet, so there is no total score. You are not charged for {missing === 1 ? 'it' : 'them'}. Stay on this page to keep your recordings.</span><button className="button small" onClick={() => void mark()}>Mark the rest</button></div>
      : <Panel good={average(said.map(score)) >= 63} title={spoken < said.length ? `${said.length - spoken} question${said.length - spoken === 1 ? ' was' : 's were'} not answered and count${said.length - spoken === 1 ? 's' : ''} as 0.` : 'You answered every question.'} score={`${average(said.map(score))}/90`}><p>The average of your answers. A SmartLabs practice estimate, not an official Pearson score.</p></Panel>}
    <section className="panel">{said.map((a, i) => <details className="mock-row" key={a.id}><summary><small>{i + 1}</small><b>{items[i].task.name}</b><strong>{a.f ? `${score(a)}/90` : a.blob ? 'Not marked' : 'Skipped'}</strong></summary><div>
      {a.url && <audio controls preload="none" src={a.url} aria-label={`Your answer to question ${i + 1}`} />}{a.error && <p>{a.error}</p>}{a.f && <FeedbackPanel f={a.f} />}
      {items[i].task.id !== 'describe-image' && <><h4>The question</h4><p className="note-text">{items[i].task.id === 'read-aloud' ? items[i].q.text : script(items[i].task, items[i].q)}</p></>}</div></details>)}</section>
    <div className="practice-actions"><Link className="button secondary" href="/mocks">Mock tests</Link><button className="button secondary" onClick={() => { if (!missing || confirm('Your answers that are not marked will be lost. Start again?')) setPhase('intro'); }}>Take it again</button></div></div>;
}
