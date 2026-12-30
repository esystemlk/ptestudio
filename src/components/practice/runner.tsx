'use client';
import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { api, ApiError } from '@/lib/api';
import * as feedback from '@/lib/feedback';
import { poolsFor } from '@/lib/credits';
import { recordAttempt } from '@/lib/history';
import { score90, type Mark } from '@/lib/mark';
import { badges, earn } from '@/lib/progress';
import type { Saved } from '@/lib/saved';
import { hasAudio } from '@/lib/bank';
import { inWords, isAudio, label, script, useQuestions, type Question } from '@/lib/questions';
import { sections, taskKinds, type Task } from '@/lib/tasks';
import { scoreWfd, type WfdResult } from '@/lib/wfd';
import { LeoAside, LeoCard } from '../leo';
import { useStudio } from '../studio';
import { Icon } from '../ui';
import { AutoAnswer } from './answers';
import { AudioControl, usePrompt } from './audio';
import { questionHref, useSaved } from './bank';
import { FeedbackPanel, Panel, Words } from './feedback';
import { KeepResult } from './keep';
import { Recorder, type Answer } from './recorder';

/** Written answers. Outside min to max the real exam gives zero, so it is not sent (a credit would be wasted). */
const WRITING: Record<string, { min: number; max: number; aim: string; time: number; path: string }> = {
  'write-essay': { min: 120, max: 380, aim: '200 to 300 words', time: 20, path: '/api/score-essay' },
  'summarize-written-text': { min: 5, max: 75, aim: 'one sentence, 5 to 75 words', time: 10, path: '/api/score-swt' },
  'summarize-spoken-text': { min: 40, max: 100, aim: '50 to 70 words', time: 10, path: '/api/score-sst' },
};
const HELP: Record<string, string> = {
  'read-aloud': 'Read the passage aloud. Focus on clear words, natural phrasing and a steady pace.', 'repeat-sentence': 'Listen to the sentence, then repeat it exactly.',
  'describe-image': 'Look at the image, find its main features, and describe them in your own words.', 'retell-lecture': 'Listen to the lecture, then retell the main points in your own words.',
  'answer-short-question': 'Listen to the question and answer in one or a few words.', 'summarize-group-discussion': 'Listen to the discussion, then summarise what each speaker said.',
  'respond-to-situation': 'Read and listen to the situation, then say what you would say in real life.', 'summarize-written-text': 'Read the passage, then write one sentence that covers its main points.',
  'write-essay': 'Read the topic and write a clear response in paragraphs, with reasons and examples.', 'rw-fill-in-the-blanks': 'Choose the word that fits each gap best.',
  'reading-mcq-multiple': 'Read the passage and choose every answer that is right.', 'reorder-paragraphs': 'Use the arrows to put the paragraphs in a logical order.',
  'fill-in-the-blanks': 'Fill each gap with a word from the list. Some words are extra.', 'reading-mcq-single': 'Read the passage and choose the one best answer.',
  'summarize-spoken-text': 'Listen to the lecture, then write a short summary of it.', 'write-from-dictation': 'Listen to the sentence and type it exactly.',
  'listening-mcq-multiple': 'Listen to the recording and choose every answer that is right.', 'listening-fill-in-the-blanks': 'Listen and type the missing words.',
  'highlight-correct-summary': 'Listen, then choose the summary that matches the recording best.', 'listening-mcq-single': 'Listen to the recording and choose the one best answer.',
  'select-missing-word': 'The recording ends with a beep. Choose the word or phrase that belongs there.', 'highlight-incorrect-words': 'Listen and tap each word that is different from what you hear.',
};
const words = (s: string) => (s.trim().match(/\S+/g) ?? []).length;
const clock = (s: number) => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
const dataUri = (b: Blob) => new Promise<string>((resolve, reject) => { const r = new FileReader(); r.onload = () => resolve(String(r.result)); r.onerror = () => reject(new Error('We could not read that recording.')); r.readAsDataURL(b); });

export function Runner({ task, id }: { task: Task; id: string }) {
  const { list, error, reload } = useQuestions(task.type);
  const i = list?.findIndex(q => q.id === id) ?? -1;
  const back = <Link className="back-button" href={`/practice/${task.id}`}><Icon name="back" />Question bank</Link>;
  if (!list || i < 0) return <div className={`page ${task.section}`}>{back}<div className="panel empty-state" role={error ? 'alert' : 'status'}>
    {error ? <><h3>The question did not load</h3><p>{error}</p><button className="button small" onClick={reload}>Try again</button></> : list ? <><h3>This question is no longer here</h3><p>Choose another one from the question bank.</p></> : <p>Loading the question…</p>}</div></div>;
  return <One key={id} task={task} q={list[i]} n={i + 1} next={list[(i + 1) % list.length].id} back={back} />;
}

type Done = { kind: 'ai'; f: feedback.Feedback } | { kind: 'auto'; mark: Mark } | { kind: 'words'; r: WfdResult } | { kind: 'peek' };

function One({ task, q, n, next, back }: { task: Task; q: Question; n: number; next: string; back: React.ReactNode }) {
  const { user, pte, credits, paid, target, save, toast } = useStudio();
  const { saved, toggle } = useSaved();
  const key = `${task.id}:${q.id}`, draft = `pte-studio-draft-${user.uid}-${key}`;
  // A situation is heard and read, so it has a player but its text is not hidden.
  const audio = isAudio(task), heard = hasAudio(task), mic = task.section === 'speaking', writing = WRITING[task.id], dictation = task.id === 'write-from-dictation';
  const prompt = usePrompt(task, q);

  const [attempt, setAttempt] = useState(0), [seconds, setSeconds] = useState(0), [done, setDone] = useState<Done | null>(null);
  const [mark, setMark] = useState<Mark | null>(null), [answer, setAnswer] = useState<Answer | null>(null), [text, setText] = useState('');
  const [model, setModel] = useState(false), [busy, setBusy] = useState(false), [recording, setRecording] = useState(false), [focus, setFocus] = useState(false);
  const [problem, setProblem] = useState<{ text: string; credits: boolean } | null>(null);
  const [keep, setKeep] = useState<{ data: Saved; audio?: Blob } | null>(null);
  const [wait, setWait] = useState(heard ? 3 : 0);
  const region = useRef<HTMLDivElement>(null), latest = useRef(pte), answerId = useRef(''), alive = useRef(true);
  latest.current = pte;

  useEffect(() => { alive.current = true; return () => { alive.current = false; }; }, []);
  useEffect(() => { if (done) return; const t = setInterval(() => setSeconds(s => s + 1), 1000); return () => clearInterval(t); }, [done]);
  // The recording starts by itself after 3 seconds, unless the student has already started something.
  const { play, state: sound } = prompt, touched = sound !== 'idle' || recording || !!answer || !!done;
  useEffect(() => {
    if (!wait) return;
    if (touched) return setWait(0);
    const t = setTimeout(() => { setWait(wait - 1); if (wait === 1) void play(); }, 1000);
    return () => clearTimeout(t);
  }, [wait, touched, play]);
  useEffect(() => { document.body.classList.toggle('focus-mode', focus); return () => document.body.classList.remove('focus-mode'); }, [focus]);
  useEffect(() => { if (done || problem) region.current?.scrollIntoView({ block: 'nearest', behavior: document.body.classList.contains('motion-off') ? 'auto' : 'smooth' }); }, [done, problem]);
  // A written draft survives leaving the page, for example to buy credits.
  useEffect(() => { if (writing) try { setText(sessionStorage.getItem(draft) ?? ''); } catch { /* storage blocked */ } }, [writing, draft]);
  const write = (v: string) => { setText(v); if (writing) try { sessionStorage.setItem(draft, v); } catch { /* storage blocked */ } };
  const newAnswer = (a: Answer | null) => { setAnswer(a); setProblem(null); answerId.current = a ? crypto.randomUUID() : ''; if (a) { setDone(null); setKeep(null); } };

  const finish = async (result: Done, score: number, said = text.trim()) => {
    if (alive.current) {
      setDone(result); prompt.stop();
      const f = result.kind === 'ai' ? result.f : null;
      setKeep({ audio: mic ? answer?.blob : undefined, data: { task: task.id, title: task.name, ...inWords(task, q), answer: said, imageUrl: q.imageUrl ?? '', feedback: f,
        score: f ? `${Math.round(f.score)}/${f.max}` : result.kind === 'auto' ? `${result.mark.got}/${result.mark.of}` : result.kind === 'words' ? `${result.r.correctWords}/${result.r.totalWords}` : '' } });
    }
    const before = latest.current, s = earn(before, key);
    if (paid) recordAttempt(user.uid, task, q.id, score);
    const ok = await save({}, { xp: s.xp, streak: s.streak, best: s.best, lastDay: s.lastDay, days: s.days, done: s.done, scores: { ...before.scores, [key]: score } });
    const xp = (s.xp ?? 0) - (before.xp ?? 0);
    if (!ok) return;
    const had = badges(before, taskKinds), won = badges({ ...s, scores: { ...before.scores, [key]: score } }, taskKinds).find((b, n) => b.won && !had[n].won);
    if (won) toast(`New badge: ${won.name}!`); else if (xp) toast(`+${xp} XP. Nice work!`);
  };

  const markSpeaking = async (a: Answer): Promise<feedback.Feedback> => {
    const expected = task.id === 'answer-short-question' ? q.answer ?? '' : '';
    const promptText = expected ? `Question: ${q.question}\nExpected answer: ${expected}` : String(q.text ?? q.describe ?? q.situation ?? q.transcript ?? q.question ?? '');
    // The built-in sample images are not in the question bank, so the recordings service cannot look them up.
    if (task.id === 'describe-image' && !q.imageUrl) return feedback.speaking(await api('/api/score-speaking', { taskType: task.type, promptText, audioDataUri: await dataUri(a.blob) }));
    const form = new FormData();
    for (const [k, v] of Object.entries({ id: answerId.current, source: a.source, taskType: task.type, title: task.name, questionId: q.id, questionLabel: label(task, q, n), promptText })) form.set(k, v);
    form.set('audio', a.blob, 'answer');
    await api('/api/speaking-recordings', form); // the same id on a retry: saved once and charged once
    const marked = await api<{ score: unknown }>(`/api/speaking-recordings/${answerId.current}/score`, {});
    void api(`/api/speaking-recordings/${answerId.current}`, undefined, 'DELETE').catch(() => {}); // only kept if the student saves the result
    return feedback.speaking(marked.score, expected);
  };
  const markWriting = async (): Promise<feedback.Feedback> => {
    if (task.id === 'write-essay') return feedback.essay(await api(writing.path, { topic: q.topic, essay: text.trim(), wordCount: words(text), requestModelEssay: model, targetScore: target }));
    return feedback.summary(await api(writing.path, { summary: text.trim(), ...(task.id === 'summarize-written-text' ? { passage: q.passage } : { transcript: q.transcript }) }), task.id === 'summarize-written-text' ? 1 : 2);
  };

  const check = async () => {
    setProblem(null); setKeep(null);
    if (dictation) {
      if (!text.trim()) return toast('Type what you heard first.');
      const r = scoreWfd(String(q.text), text);
      return void finish({ kind: 'words', r }, r.pteScore);
    }
    if (!task.ai) return mark ? void finish({ kind: 'auto', mark }, score90(mark), mark.said) : toast('Choose an answer first.');
    if (mic && !answer) return toast('Record or upload an answer first.');
    if (writing) {
      const count = words(text);
      if (!count) return toast('Write an answer before checking it.');
      if (count < writing.min || count > writing.max) return setProblem({ text: `Your answer has ${count} words. Under ${writing.min} or over ${writing.max} scores zero in the exam, so it was not sent and no credit was used. Aim for ${writing.aim}.`, credits: false });
      if (task.id === 'summarize-written-text' && /[.!?]\s+\S/.test(text.trim())) return setProblem({ text: 'This task needs one sentence only. It was not sent and no credit was used.', credits: false });
    }
    setBusy(true);
    try {
      const f = mic ? await markSpeaking(answer!) : await markWriting();
      if (writing) try { sessionStorage.removeItem(draft); } catch { /* storage blocked */ }
      void finish({ kind: 'ai', f }, Math.round((f.score / f.max) * 90));
    } catch (e) {
      setProblem({ text: (e as Error).message, credits: e instanceof ApiError && e.status === 402 });
    } finally { if (alive.current) setBusy(false); }
  };
  const again = () => { setAttempt(a => a + 1); setDone(null); setKeep(null); setMark(null); setAnswer(null); setProblem(null); setSeconds(0); if (dictation) setText(''); };

  const section = sections.find(s => s.id === task.section)!, graded = !!done;
  const pools = poolsFor(credits, task), left = pools.reduce((t, c) => t + c.paid, 0);
  const image = q.imageUrl || (q.svg ? `data:image/svg+xml,${encodeURIComponent(q.svg)}` : '');

  return <div className={`page ${task.section}`}>{back}
    <div className="page-heading"><div><h1>{task.name}</h1><p>{mic || writing || dictation ? `${label(task, q, n).slice(0, 70)}${label(task, q, n).length > 70 ? '…' : ''} · ` : ''}#{String(n).padStart(3, '0')}</p></div>
      <button className="button secondary small" aria-pressed={focus} onClick={() => setFocus(!focus)}><Icon name="expand" /><span>{focus ? 'Exit focus' : 'Focus mode'}</span></button></div>
    <div className="practice-layout">
      <section className="panel practice-card">
        <div className="practice-top"><span className="pill"><Icon name={section.icon} />{section.name}</span><span className="pill">{task.ai ? 'AI feedback' : 'Auto checked'}</span><span>{clock(seconds)}</span></div>
        <h2>Question</h2><p className="instruction">{HELP[task.id]}</p>
        {heard && <AudioControl prompt={prompt} disabled={recording} wait={wait} />}
        {task.id === 'describe-image' && (image
          // eslint-disable-next-line @next/next/no-img-element
          ? <img className="question-image" src={image} alt="Describe what this image shows" /> : <div className="passage">{q.describe}</div>)}
        {!audio && (mic || writing) && task.id !== 'describe-image' && <div className="passage">{q.topic ?? q.situation ?? q.passage ?? q.text}</div>}
        {mic && <Recorder key={attempt} task={task.id} prompt={heard ? prompt : undefined} answer={answer} onAnswer={newAnswer} onBusy={setRecording} disabled={busy} />}
        {(writing || dictation) && <div className="practice-answer"><label htmlFor="written-answer">Your answer</label>
          <textarea className="answer-area" id="written-answer" rows={dictation ? 3 : task.id === 'write-essay' ? 14 : 6} placeholder={dictation ? 'Type the sentence here…' : 'Start writing here…'} value={text} disabled={busy || (graded && dictation)} spellCheck={false} autoCorrect="off" onChange={e => write(e.target.value)} />
          <div className="word-count">{words(text)} words{writing ? ` · aim for ${writing.aim} · ${writing.time} minutes in the exam` : ''}</div>
          {task.id === 'write-essay' && <label className="model-choice"><input type="checkbox" checked={model} disabled={busy} onChange={e => setModel(e.target.checked)} /> Also write me a model essay</label>}</div>}
        {!task.ai && !dictation && <AutoAnswer key={attempt} task={task} q={q} graded={graded} onMark={setMark} />}

        <div ref={region} aria-live="polite">
          {busy && <p className="notice" role="status">{mic ? 'Saving your answer and checking it.' : 'Checking your answer.'} This can take up to a minute. Please keep this page open.</p>}
          {problem && <div className="notice problem" role="alert"><span>{problem.text}</span>{problem.credits && <Link className="button small" href="/credits">See credits</Link>}</div>}
          {done?.kind === 'ai' && <FeedbackPanel f={done.f} />}
          {done?.kind === 'auto' && <Panel good={done.mark.got === done.mark.of} title={done.mark.got === done.mark.of ? 'All correct!' : done.mark.got ? 'Good try. Look at the marked answers.' : 'Not this time. Look at the marked answers.'} score={`${done.mark.got}/${done.mark.of}`} />}
          {done?.kind === 'words' && <Panel good={done.r.accuracy >= 90} title={done.r.accuracy === 100 ? 'Every word is right!' : 'Look at the marked words.'} score={`${done.r.correctWords}/${done.r.totalWords}`}><Words list={done.r.analysis} /></Panel>}
          {done?.kind === 'peek' && <Panel good={false} title="Here is the answer. Try it yourself next time.">{dictation && <p className="note-text">{q.text}</p>}</Panel>}
          {graded && audio && !dictation && <details className="script"><summary>What the recording says</summary><p>{script(task, q)}{task.id === 'select-missing-word' ? ` ${q.correctAnswer}.` : ''}</p></details>}
          {keep && <LeoCard key={`leo${keep.data.answer}${attempt}`} data={keep.data} />}
          {keep && <KeepResult key={keep.data.answer + attempt} {...keep} />}
        </div>

        <div className="practice-actions">
          <button className="button secondary small" aria-pressed={saved.includes(key)} onClick={() => void toggle(key)}><Icon name="bookmark" /><span>{saved.includes(key) ? 'Saved question' : 'Save question'}</span></button>
          <div className="right-actions">
            {!graded && !task.ai && <button className="button secondary small" onClick={() => { setDone({ kind: 'peek' }); prompt.stop(); }}>Show answer</button>}
            {graded && <button className="button secondary small" onClick={again}>{writing ? 'Improve my answer' : 'Try again'}</button>}
            {graded ? <Link className="button" href={questionHref(task, next)}>Next question</Link>
              : <button className="button" disabled={busy || recording} onClick={() => void check()}><Icon name={task.ai ? 'sparkles' : 'check'} />{busy ? 'Checking…' : task.ai ? 'Get AI feedback' : 'Check answer'}</button>}
          </div></div>
      </section>
      <aside className="practice-side">
        <LeoAside task={task.id} />
        <section className="panel"><h3>{task.ai ? 'AI feedback' : 'Free to check'}</h3>{task.ai
          ? <><p>Each check uses 1 AI credit. {pools.some(c => c.unlimited) ? 'Your plan covers it.' : `You have ${left} credit${left === 1 ? '' : 's'}.`} If checking fails, you keep the credit.</p><Link className="text-button" href="/credits">See credits</Link></>
          : <p>This task is checked at once and never uses a credit. Practise as much as you like.</p>}</section>
      </aside>
    </div>
    <div className="practice-actions"><Link className="button secondary small" href={`/practice/${task.id}`}>Back to questions</Link>{!graded && <Link className="button secondary small" href={questionHref(task, next)}>Next question</Link>}</div>
  </div>;
}
