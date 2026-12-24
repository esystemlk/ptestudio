'use client';
import { Fragment, useEffect, useMemo, useState } from 'react';
import { markBlanks, markChoices, markOrder, wrongWords, type Mark } from '@/lib/mark';
import { numbered, script, type Question } from '@/lib/questions';
import type { Task } from '@/lib/tasks';

/** graded: show the right answers and stop editing. onMark gets null until there is an answer to check. */
interface Props { task: Task; q: Question; graded: boolean; onMark: (m: Mark | null) => void }

export function AutoAnswer(p: Props) {
  if (p.task.id === 'reorder-paragraphs') return <Order {...p} />;
  if (p.task.id === 'fill-in-the-blanks') return <WordBank {...p} />;
  if (p.task.id === 'highlight-incorrect-words') return <Highlight {...p} />;
  if (p.q.blanks || typeof p.q.transcript === 'string') return <Blanks {...p} />;
  return <Choice {...p} />;
}

function useMark(onMark: Props['onMark'], answered: boolean, make: () => Mark, said: () => string, deps: unknown[]) {
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => onMark(answered ? { ...make(), said: said() } : null), [onMark, ...deps]);
}
const Fixed = ({ ok, answer }: { ok: boolean; answer: string }) => (ok ? null : <ins className="fixed"> {answer} </ins>);

function Choice({ q, task, graded, onMark }: Props) {
  const many = !!q.correctAnswers;
  const options = q.summaries ?? (q.options ?? []).map(o => ({ id: o, text: o }));
  const correct = q.correctAnswers ?? [q.correctSummaryId ?? q.correctAnswer ?? ''];
  const [picked, setPicked] = useState<string[]>([]);
  useMark(onMark, picked.length > 0, () => markChoices(picked, correct), () => options.filter(o => picked.includes(o.id)).map(o => o.text).join('\n'), [picked]);
  const ask = q.question ?? (task.id === 'highlight-correct-summary' ? 'Which summary matches the recording best?' : 'Which word or phrase completes the recording?');
  return <>
    {q.passage && <div className="passage">{q.passage}</div>}
    <fieldset className="choices" disabled={graded}><legend className="subheading">{ask}<small>{many ? 'Choose all the right answers. A wrong choice loses a mark.' : 'Choose the best answer.'}</small></legend>
      {options.map(o => {
        const right = correct.includes(o.id), on = picked.includes(o.id);
        return <label key={o.id} className={`option ${graded && right ? 'right' : graded && on ? 'wrong' : ''}`}>
          <input type={many ? 'checkbox' : 'radio'} name="answer-choice" checked={on} onChange={() => setPicked(many ? (on ? picked.filter(x => x !== o.id) : [...picked, o.id]) : [o.id])} /><span>{o.text}</span>
          {graded && (right || on) && <b>{right ? 'Right answer' : 'Not right'}</b>}</label>;
      })}
    </fieldset></>;
}

/** Dropdown gaps (reading and writing) and typed gaps (listening). */
function Blanks({ q, graded, onMark }: Props) {
  const correct = q.blanks?.map(b => b.correctAnswer) ?? q.correctWords ?? [];
  const parts = (q.blanks ? q.passage ?? '' : String(q.transcript)).split(q.blanks ? /\{\d+\}/ : '{BLANK}');
  const [vals, setVals] = useState<string[]>(() => correct.map(() => ''));
  useMark(onMark, vals.some(v => v.trim()), () => markBlanks(vals, correct), () => numbered(vals), [vals]);
  const set = (i: number, v: string) => setVals(vals.map((x, k) => (k === i ? v : x)));
  return <div className="passage">{parts.map((part, i) => {
    if (i >= correct.length) return <Fragment key={i}>{part}</Fragment>;
    const ok = markBlanks([vals[i]], [correct[i]]).got === 1, props = { className: `inline-select ${graded ? (ok ? 'right' : 'wrong') : ''}`, 'aria-label': `Gap ${i + 1}`, value: vals[i], disabled: graded };
    return <Fragment key={i}>{part}{q.blanks
      ? <select {...props} onChange={e => set(i, e.target.value)}><option value="">Select</option>{[...q.blanks[i].options].sort((a, b) => a.localeCompare(b)).map(o => <option key={o}>{o}</option>)}</select>
      : <input {...props} autoComplete="off" autoCapitalize="off" spellCheck={false} onChange={e => set(i, e.target.value)} />}
      {graded && <Fixed ok={ok} answer={correct[i]} />}</Fragment>;
  })}</div>;
}

const shuffle = <T,>(list: T[]) => { const a = [...list]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

/** Word bank: tap a word to fill the next gap, or drag it onto one. Tap a filled gap to take the word back. */
function WordBank({ q, graded, onMark }: Props) {
  const correct = useMemo(() => q.correctWords ?? [], [q]), parts = (q.passage ?? '').split('{BLANK}');
  const [words] = useState(() => shuffle([...correct, ...(q.extraWords ?? [])]));
  const [gaps, setGaps] = useState<(number | null)[]>(() => correct.map(() => null)); // index into words: the same word can appear twice
  const vals = gaps.map(g => (g === null ? '' : words[g]));
  useMark(onMark, gaps.some(g => g !== null), () => markBlanks(vals, correct), () => numbered(vals), [gaps]);
  const put = (w: number, at = gaps.indexOf(null)) => { if (!graded && at >= 0 && words[w] !== undefined) setGaps(gaps.map((g, i) => (i === at ? w : g === w ? null : g))); };
  return <>
    <div className="passage">{parts.map((part, i) => {
      if (i >= correct.length) return <Fragment key={i}>{part}</Fragment>;
      const ok = markBlanks([vals[i]], [correct[i]]).got === 1;
      return <Fragment key={i}>{part}<button type="button" className={`gap ${vals[i] ? 'full' : ''} ${graded ? (ok ? 'right' : 'wrong') : ''}`} disabled={graded} aria-label={vals[i] ? `Gap ${i + 1}: ${vals[i]}. Remove` : `Gap ${i + 1}, empty`}
        onClick={() => setGaps(gaps.map((g, k) => (k === i ? null : g)))} onDragOver={e => e.preventDefault()} onDrop={e => { e.preventDefault(); put(parseInt(e.dataTransfer.getData('text/plain'), 10), i); }}>{vals[i] || `Gap ${i + 1}`}</button>
        {graded && <Fixed ok={ok} answer={correct[i]} />}</Fragment>;
    })}</div>
    {!graded && <div className="word-bank" role="group" aria-label="Words to use"><small>Tap a word to fill the next gap, or drag it into place.</small>
      {words.map((w, i) => !gaps.includes(i) && <button type="button" key={i} draggable onDragStart={e => e.dataTransfer.setData('text/plain', String(i))} onClick={() => put(i)}>{w}</button>)}</div>}
  </>;
}

function Order({ q, graded, onMark }: Props) {
  const correct = useMemo(() => q.paragraphs ?? [], [q]);
  const [items, setItems] = useState(() => { const s = shuffle(correct); return s.length > 1 && s.every((x, i) => x === correct[i]) ? [...s.slice(1), s[0]] : s; });
  useMark(onMark, true, () => markOrder(items, correct), () => numbered(items), [items]);
  const move = (i: number, by: number) => { const a = [...items]; [a[i], a[i + by]] = [a[i + by], a[i]]; setItems(a); };
  return <><div>{items.map((text, i) => <div className={`reorder-item ${graded ? (correct[i] === text ? 'right' : 'wrong') : ''}`} key={text}><b>{i + 1}</b><span>{text}</span>
    {graded ? <small>Correct place: {correct.indexOf(text) + 1}</small> : <><button type="button" disabled={!i} aria-label={`Move paragraph ${i + 1} up`} onClick={() => move(i, -1)}>↑</button><button type="button" disabled={i === items.length - 1} aria-label={`Move paragraph ${i + 1} down`} onClick={() => move(i, 1)}>↓</button></>}</div>)}</div></>;
}

function Highlight({ task, q, graded, onMark }: Props) {
  const words = Array.isArray(q.transcript) ? q.transcript : [];
  const wrong = wrongWords(words, q.incorrectWords ?? [], script(task, q));
  const [picked, setPicked] = useState<number[]>([]);
  useMark(onMark, picked.length > 0, () => markChoices(picked, wrong), () => [...picked].sort((a, b) => a - b).map(i => words[i]).join(', '), [picked]);
  return <div className="passage">{words.map((w, i) => {
    const on = picked.includes(i), target = wrong.includes(i);
    return <Fragment key={i}><button type="button" disabled={graded} className={`highlight-word ${graded ? (target ? 'right' : on ? 'wrong' : '') : on ? 'selected' : ''}`} aria-pressed={on} onClick={() => setPicked(on ? picked.filter(x => x !== i) : [...picked, i])}>{w}</button>{' '}</Fragment>;
  })}</div>;
}
