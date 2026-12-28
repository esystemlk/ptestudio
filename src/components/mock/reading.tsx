'use client';
import { memo, useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { recordAttempt } from '@/lib/history';
import { score90, total, type Mark } from '@/lib/mark';
import { earn } from '@/lib/progress';
import { readingTest, useQuestions, type Question } from '@/lib/questions';
import { findTask, type Task } from '@/lib/tasks';
import { AutoAnswer } from '../practice/answers';
import { Panel } from '../practice/feedback';
import { useStudio } from '../studio';
import { Heading, Icon, Loading } from '../ui';

const GAPS = findTask('rw-fill-blanks')!, ORDER = findTask('reorder-paragraphs')!, BANK = findTask('fill-blanks')!;
const HELP: Record<string, string> = { [GAPS.id]: 'Choose the word that fits each gap best.', [ORDER.id]: 'Use the arrows to put the paragraphs in a logical order.', [BANK.id]: 'Fill each gap with a word from the list.' };

const Item = memo(function Item({ task, q, n, graded, onMark }: { task: Task; q: Question; n: number; graded: boolean; onMark: (id: string, m: Mark | null) => void }) {
  const mark = useCallback((m: Mark | null) => onMark(q.id, m), [onMark, q.id]);
  return <section className="panel practice-card reading-item"><div className="practice-top"><span className="pill">Question {n}</span><span className="pill">{task.name}</span></div>
    <p className="instruction">{HELP[task.id]}</p><AutoAnswer task={task} q={q} graded={graded} onMark={mark} /></section>;
});

/** The free reading tests: every question on one page, checked together, no clock and no credits. */
export function ReadingTest({ no }: { no: string }) {
  const { user, pte, paid, save, toast } = useStudio(), gaps = useQuestions(GAPS.type), order = useQuestions(ORDER.type), bank = useQuestions(BANK.type), sets = [gaps, order, bank];
  const [marks, setMarks] = useState<Record<string, Mark | null>>({}), [result, setResult] = useState<Mark | null>(null), [attempt, setAttempt] = useState(0), top = useRef<HTMLDivElement>(null);
  const onMark = useCallback((id: string, m: Mark | null) => setMarks(all => ({ ...all, [id]: m })), []);
  useEffect(() => { if (result) top.current?.scrollIntoView({ block: 'center' }); }, [result]);

  const back = <Link className="back-button" href="/mocks"><Icon name="back" />Mock tests</Link>, error = sets.find(s => s.error)?.error;
  if (error) return <div className="page">{back}<div className="notice problem" role="alert"><span>{error}</span><button className="button small" onClick={() => sets.forEach(s => s.error && s.reload())}>Try again</button></div></div>;
  if (!gaps.list || !order.list || !bank.list) return <Loading text="Opening your reading test…" />;
  const items = readingTest(no, [[GAPS, gaps.list], [ORDER, order.list], [BANK, bank.list]]);
  const left = items.filter(({ q }) => !marks[q.id]).length;

  const finish = async () => {
    const sum = total(items.map(({ q }) => ({ q, mark: marks[q.id] })));
    setResult(sum);
    let next = pte;
    for (const { task, q } of items) { const m = marks[q.id]; if (m) { const key = `${task.id}:${q.id}`; next = { ...next, ...earn(next, key), scores: { ...next.scores, [key]: score90(m) } }; } }
    if (paid) recordAttempt(user.uid, { ...GAPS, id: `reading-test-${no}`, type: `reading-test-${no}`, name: `Reading test ${no}` }, `reading-test-${no}`, score90(sum));
    const xp = (next.xp ?? 0) - (pte.xp ?? 0);
    if (await save({}, { xp: next.xp, streak: next.streak, best: next.best, lastDay: next.lastDay, days: next.days, done: next.done, scores: next.scores }) && xp) toast(`+${xp} XP. Nice work!`);
  };
  const again = () => { setMarks({}); setResult(null); setAttempt(a => a + 1); scrollTo(0, 0); };

  return <div className="page reading">{back}<Heading title={`Reading test ${no}`} text={`${items.length} questions. Take your time: there is no clock and no credit is used.`} />
    <div ref={top} aria-live="polite">{result && <Panel good={score90(result) >= 63} title={result.got === result.of ? 'All correct!' : 'Here is your score. The right answers are marked below.'} score={`${result.got}/${result.of}`} />}</div>
    {items.length ? items.map(({ task, q }, i) => <Item key={q.id + attempt} task={task} q={q} n={i + 1} graded={!!result} onMark={onMark} />) : <div className="panel empty-state"><p>This test has no questions right now. Please try again later.</p></div>}
    {items.length > 0 && <div className="practice-actions"><small>{result ? 'You can take this test as often as you like.' : left ? `${left} question${left === 1 ? '' : 's'} not answered yet. Empty gaps get no marks.` : 'Every question has an answer.'}</small>
      {result ? <button className="button secondary" onClick={again}>Try again</button> : <button className="button" onClick={() => void finish()}><Icon name="check" />Check my answers</button>}</div>}</div>;
}
