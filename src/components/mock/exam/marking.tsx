'use client';
import * as feedback from '@/lib/feedback';
import { Ic, words, type IconName } from './parts';
import { compare, mistakes, points, SPOKEN, TYPED, type ExamTask, type ReviewRow } from './rules';

// Our own marking of one answer, shown on the review page. The marks are never changed here.
const WHAT: Record<string, string> = {
  content: 'How well your answer gives what the question asks for.', 'content:repeat-sentence': 'How many of the words you repeated in the right order.', 'content:answer-short-question': 'If your answer is the right word or words.',
  pronunciation: 'How clear your sounds and word stress are.', 'oral fluency': 'How smooth and steady your rhythm and pacing are.', form: 'If your answer has the right length and shape.', grammar: 'How correct your sentences are.',
  vocabulary: 'How well you choose and use words.', spelling: 'How many words are spelled correctly.', 'development, structure & coherence': 'How well your ideas are ordered and joined together.', 'general linguistic range': 'How varied and controlled your sentences are.',
};
/** The parts of the mark for an answer that was skipped, so the student sees what it could have earned. */
const PARTS: Record<string, [string, number][]> = {
  'write-essay': [['Content', 6], ['Form', 2], ['Development, Structure & Coherence', 6], ['General Linguistic Range', 6], ['Vocabulary', 2], ['Grammar', 2], ['Spelling', 2]],
  swt: [['Content', 4], ['Form', 1], ['Grammar', 2], ['Vocabulary', 2]], 'summarize-spoken-text': [['Content', 4], ['Form', 2], ['Grammar', 2], ['Vocabulary', 2], ['Spelling', 2]],
  speaking: [['Content', 90], ['Pronunciation', 90], ['Oral fluency', 90]],
};
function read(r: ReviewRow): feedback.Feedback | null {
  const d = r.score.detail, talk = SPOKEN.includes(r.type);
  if (!talk && (!TYPED.includes(r.type) || r.type === 'write-from-dictation')) return null;
  if (!d || d.skipped) return { score: 0, max: 1, title: '', lists: [], notes: [], rows: PARTS[talk ? 'speaking' : r.type].filter(([n]) => n !== 'Content' || r.type !== 'read-aloud').map(([name, max]) => ({ name, max, score: 0 })) };
  return talk ? feedback.speaking(d) : r.type === 'write-essay' ? feedback.essay(d) : feedback.summary(d, r.type === 'swt' ? 1 : 2);
}

/** One line for each part of the mark, then the time and length of the answer. */
export function ScoreDetails({ r, task }: { r: ReviewRow; task?: ExamTask }) {
  const f = read(r), talk = SPOKEN.includes(r.type), typed = TYPED.includes(r.type), time = (s: number) => (s < 60 ? `${s}s` : `${s / 60} min`);
  const cells: [IconName, string, string][] = [...(typed ? [['edit', String(words(String(r.answer))), 'Words'] as [IconName, string, string]] : []), ...(talk && task?.prepare ? [['clock', time(task.prepare), 'To prepare'] as [IconName, string, string]] : []), ...(task?.respond ? [['timer', time(task.respond), talk ? 'To speak' : 'Allotted'] as [IconName, string, string]] : [])];
  return <>{f && <><h3>Score details</h3><div className="rub">{f.rows.map(x => { const p = x.score / x.max, key = x.name.toLowerCase(); return <details key={x.name} open><summary className="rh">{x.name}<span className={`pt ${p >= 0.75 ? 'ok' : p >= 0.5 ? 'mid' : ''}`}>{points(x.score)}/{x.max}</span><Ic n="down" /></summary><div className="rb">{WHAT[`${key}:${r.type}`] ?? WHAT[key]}{x.comment && <p className="pre"><b>Your answer: </b>{x.comment}</p>}</div></details>; })}</div></>}
    {!!cells.length && <div className="cells">{cells.map(([i, v, n]) => <div key={n}><Ic n={i} /><b>{v}</b>{n}</div>)}</div>}</>;
}

/** What the marking says in words: what was good, what to change, and a model answer. */
export function Advice({ r }: { r: ReviewRow }) {
  const f = read(r), why = r.source.why; if (!why && !f?.text && !f?.lists.length && !f?.notes.length) return null;
  return <><h3>Explanation</h3>{why && <p>{why}</p>}{f?.text && <p>{f.text}</p>}{f?.lists.map(l => <div key={l.name}><h3>{l.name}</h3><ul className="pts">{l.items.map((x, i) => <li key={i}>{x}</li>)}</ul></div>)}
    {f?.notes.filter(n => n.name !== 'What the AI heard').map(n => <details key={n.name}><summary><b>{n.name}</b></summary><p className="pre">{n.text}</p></details>)}</>;
}

/** The student's own words with the mistakes marked: typed answers from the corrections, spoken ones from what the AI heard. */
export function Own({ r }: { r: ReviewRow }) {
  const d = r.score.detail ?? {}, text = String(r.answer ?? '');
  if (r.type === 'write-from-dictation' && Array.isArray(d.analysis)) return <><div className="box own"><p>{d.analysis.map((t: { kind: string; actual?: string; expected?: string }, i: number) => <span key={i}>{t.kind === 'correct' ? <span className="good-t">{t.actual}</span> : <span className="bad-t">{t.actual && <s>{t.actual}</s>}{t.expected && <b className="good-t"> {t.expected}</b>}</span>} </span>)}</p></div><p className="hint"><span className="good-t">Green</span>: right. <span className="bad-t">Red</span>: wrong or not needed. <b className="good-t">Bold green</b>: the word you needed.</p></>;
  if (!SPOKEN.includes(r.type)) { const list = mistakes(text, d); return <><div className="box own"><p className="pre">{text.trim() ? list.map((m, i) => m.right === undefined ? m.text : <span key={i}><s className="bad-t">{m.text}</s> <b className="good-t">{m.right}</b></span>) : 'No response'}</p></div>{list.some(m => m.right !== undefined) && <p className="hint"><span className="bad-t">Red</span>: your mistake. <b className="good-t">Bold green</b>: the correction.</p>}</>; }
  const heard = typeof d.transcript === 'string' ? d.transcript : '', same = ['read-aloud', 'repeat-sentence'].includes(r.type) && r.source.text;
  if (!heard) return null;
  return <><h3 className="sec">What the AI heard</h3><div className="box own"><p>{same ? compare(same, heard).map((w, i) => <span key={i}>{w.kind === 'ok' ? <span className="good-t">{w.word}</span> : w.kind === 'missing' ? <b className="bad-t">[{w.word}]</b> : <s className="bad-t">{w.word}</s>} </span>) : heard}</p></div>
    {same && <p className="hint"><span className="good-t">Green</span>: said. <b className="bad-t">[Red]</b>: a word it did not hear. <s className="bad-t">Crossed out</s>: a word that is not in the text.</p>}</>;
}
