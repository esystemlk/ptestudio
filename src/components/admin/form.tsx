'use client';
import { useRef, useState } from 'react';
import { studioApi } from '@/lib/api';
import { clean, fromMarks, hasAudio, mainField, MAX_MEDIA, toMarks, type BankQuestion, type BankRow } from '@/lib/bank';
import type { Task } from '@/lib/tasks';
import { useStudio } from '../studio';
import { Icon } from '../ui';
import { Preview } from './preview';

const GAPS: Record<string, string> = {
  'rw-fill-in-the-blanks': 'Put each gap in square brackets. Right answer first, then the wrong ones: The [cat|dog|car] sat down. Students see the choices in A to Z order.',
  'fill-in-the-blanks': 'Put each missing word in square brackets: The [cat] sat on the [mat].',
  'listening-fill-in-the-blanks': 'Type what the recording says. Put each missing word in square brackets: The [cat] sat down.',
  'highlight-incorrect-words': 'Type what the recording says. Where the screen shows a wrong word, write [wrong word|word in the recording]: Roads hold [water|heat] during the day.',
};
const MAIN: Record<string, string> = { text: 'Text', transcript: 'What the recording says', question: 'Question', situation: 'Situation', passage: 'Passage', topic: 'Essay topic', audioText: 'What the recording says', audioTextStart: 'What the recording says, up to the missing word' };
const CHOICE = ['reading-mcq-multiple', 'reading-mcq-single', 'listening-mcq-multiple', 'listening-mcq-single', 'select-missing-word', 'highlight-correct-summary'];

/** A question as it stands in the form. rows: options (right = correct), summaries or paragraphs. */
interface Draft { main: string; question: string; answer: string; describe: string; extra: string; rows: { text: string; right: boolean }[]; title: string; prediction: boolean; no: string; month: string; audioUrl: string; imageUrl: string }
function toDraft(task: Task, q: BankQuestion): Draft {
  const options = q.summaries?.map(s => ({ text: s.text, right: s.id === q.correctSummaryId })) ?? q.options?.map(o => ({ text: o, right: q.correctAnswers?.includes(o) ?? o === q.correctAnswer })) ?? q.paragraphs?.map(text => ({ text, right: false }));
  return {
    main: GAPS[task.id] ? toMarks(task, q) : String(q[mainField(task)] ?? ''), question: q.question ?? '', answer: q.answer ?? '', describe: q.describe ?? '', extra: (q.extraWords ?? []).join(', '),
    rows: options ?? Array.from({ length: task.id === 'reorder-paragraphs' || CHOICE.includes(task.id) ? 4 : 0 }, () => ({ text: '', right: false })),
    title: q.title?.startsWith('Prediction') ? '' : q.title ?? '', prediction: !!q.prediction, no: q.no ? String(q.no) : '', month: q.month ?? '', audioUrl: q.audioUrl ?? '', imageUrl: q.imageUrl ?? '',
  };
}
function toRaw(task: Task, f: Draft, old: BankQuestion) {
  const rows = f.rows.filter(r => r.text.trim()), texts = rows.map(r => r.text.trim()), right = rows.filter(r => r.right).map(r => r.text.trim());
  return {
    ...old, question: f.question, answer: f.answer, describe: f.describe, title: f.title, prediction: f.prediction, no: f.no, month: f.month, audioUrl: f.audioUrl, imageUrl: f.imageUrl,
    ...(GAPS[task.id] ? fromMarks(task, f.main, f.extra) : mainField(task) ? { [mainField(task)]: f.main } : {}),
    ...(task.id === 'reorder-paragraphs' ? { paragraphs: texts } : task.id === 'highlight-correct-summary' ? { summaries: texts.map((text, i) => ({ id: `sum${i + 1}`, text })), correctSummaryId: `sum${rows.findIndex(r => r.right) + 1}` }
      : { options: texts, correctAnswers: right, correctAnswer: right[0] }),
  };
}

function Media({ kind, url, onUrl, onBusy }: { kind: 'audio' | 'image'; url: string; onUrl: (u: string) => void; onBusy: (b: boolean) => void }) {
  const { toast } = useStudio(), input = useRef<HTMLInputElement>(null), [busy, setBusy] = useState(false), name = kind === 'audio' ? 'recording' : 'image';
  const send = async (file?: File) => {
    if (!file) return;
    if (file.size > MAX_MEDIA) return toast('This file is over 4 MB. Save the recording as MP3 and try again.');
    const form = new FormData(); form.set('file', file); setBusy(true); onBusy(true);
    try { const r = await studioApi<{ url: string; kind: string }>('/api/import/media', form); if (r.kind === kind) onUrl(r.url); else toast(`Choose ${kind === 'audio' ? 'a recording' : 'an image'}.`); }
    catch (e) { toast((e as Error).message); } finally { setBusy(false); onBusy(false); if (input.current) input.current.value = ''; }
  };
  return <div className="media-field"><span className="form-label">{kind === 'audio' ? 'Recording (MP3, M4A or WAV, up to 4 MB)' : 'Image (PNG, JPG or WebP, up to 4 MB)'}</span>
    {/* eslint-disable-next-line @next/next/no-img-element */}
    {url && (kind === 'audio' ? <audio controls src={url} aria-label="Uploaded recording" /> : <img className="question-image" src={url} alt="Uploaded question" />)}
    <div className="row-actions"><button type="button" className="button secondary small" disabled={busy} onClick={() => input.current?.click()}>{busy ? 'Uploading…' : url ? `Replace ${name}` : `Upload ${name}`}</button>{url && <button type="button" className="text-button" onClick={() => onUrl('')}>Remove</button>}</div>
    {kind === 'audio' && !url && <p className="instruction">Without a recording, a computer voice reads the text.</p>}
    <input ref={input} type="file" hidden accept={kind === 'audio' ? '.mp3,.m4a,.wav,audio/mpeg,audio/mp4,audio/wav' : 'image/png,image/jpeg,image/webp'} onChange={e => void send(e.target.files?.[0])} /></div>;
}

/** Adds one question, or edits the given one. The same form serves all 22 types. */
export function QuestionForm({ task, row, onDone, onCancel }: { task: Task; row?: BankRow; onDone: () => void; onCancel: () => void }) {
  const { toast } = useStudio();
  const [f, setF] = useState(() => toDraft(task, row?.q ?? {})), [busy, setBusy] = useState(false), [uploading, setUploading] = useState(false), [problem, setProblem] = useState(''), [show, setShow] = useState<BankQuestion | null>(null);
  const set = (v: Partial<Draft>) => { setF(o => ({ ...o, ...v })); setShow(null); setProblem(''); };
  const setRow = (i: number, v: Partial<Draft['rows'][number]>, only = false) => set({ rows: f.rows.map((r, k) => (k === i ? { ...r, ...v } : only ? { ...r, right: false } : r)) });
  const many = task.id.endsWith('multiple'), order = task.id === 'reorder-paragraphs', choice = CHOICE.includes(task.id), main = mainField(task);
  const check = () => { const r = clean(task, toRaw(task, f, row?.q ?? {})); setProblem(friendly(r.problems)); return r.problems.length ? null : r.q; };
  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    const q = check(); if (!q) return;
    setBusy(true);
    try {
      if (row) await studioApi('/api/admin/questions', { type: task.id, id: row.id, status: row.status, question: q }, 'PUT');
      else await studioApi('/api/import/questions', { type: task.id, questions: [q] });
      toast(row ? 'Question saved.' : 'Saved as a draft.'); onDone();
    } catch (x) { setProblem((x as Error).message); setBusy(false); }
  };
  return <form className="panel settings-card question-form" onSubmit={save}>
    <h2>{row ? 'Edit question' : 'New question'}</h2>
    {row?.status === 'live' && <div className="notice"><Icon name="shield" />This question is live. Your change shows at once in the Studio, on smartlabs.lk and in the mobile app.</div>}
    {task.id === 'describe-image' && <Media kind="image" url={f.imageUrl} onUrl={imageUrl => set({ imageUrl })} onBusy={setUploading} />}
    {task.id === 'describe-image' && <><label className="form-label" htmlFor="q-describe">Key facts for the AI (optional)</label><textarea className="form-input" id="q-describe" rows={4} value={f.describe} onChange={e => set({ describe: e.target.value })} /></>}
    {main && <><label className="form-label" htmlFor="q-main">{MAIN[main]}</label>{GAPS[task.id] && <p className="instruction" id="q-help">{GAPS[task.id]}</p>}
      <textarea className="form-input" id="q-main" aria-describedby={GAPS[task.id] ? 'q-help' : undefined} rows={['text', 'question', 'topic'].includes(main) ? 4 : 9} value={f.main} onChange={e => set(main === 'question' ? { main: e.target.value, question: e.target.value } : { main: e.target.value })} /></>}
    {task.id === 'fill-in-the-blanks' && <><label className="form-label" htmlFor="q-extra">Extra wrong words, with commas between them</label><input className="form-input" id="q-extra" value={f.extra} onChange={e => set({ extra: e.target.value })} /></>}
    {hasAudio(task) && <Media kind="audio" url={f.audioUrl} onUrl={audioUrl => set({ audioUrl })} onBusy={setUploading} />}
    {task.id.includes('mcq') && <><label className="form-label" htmlFor="q-question">Question</label><input className="form-input" id="q-question" value={f.question} onChange={e => set({ question: e.target.value })} /></>}
    {task.id === 'answer-short-question' && <><label className="form-label" htmlFor="q-answer">Right answer</label><input className="form-input" id="q-answer" value={f.answer} onChange={e => set({ answer: e.target.value })} /></>}
    {(choice || order) && <fieldset className="option-rows"><legend className="form-label">{order ? 'Paragraphs, in the right order' : task.id === 'highlight-correct-summary' ? 'Summaries. Tick the right one.' : many ? 'Options. Tick every right answer.' : 'Options. Tick the right answer.'}</legend>
      {f.rows.map((r, i) => <div className="option-row" key={i}>{order ? <b>{i + 1}</b> : <input type={many ? 'checkbox' : 'radio'} name="right-answer" aria-label={`Option ${i + 1} is right`} checked={r.right} onChange={e => setRow(i, { right: e.target.checked }, !many)} />}
        <textarea className="form-input" rows={order || task.id === 'highlight-correct-summary' ? 3 : 1} aria-label={order ? `Paragraph ${i + 1}` : `Option ${i + 1}`} value={r.text} onChange={e => setRow(i, { text: e.target.value })} />
        <button type="button" className="icon-button" aria-label={`Remove line ${i + 1}`} onClick={() => set({ rows: f.rows.filter((_, k) => k !== i) })}><Icon name="close" /></button></div>)}
      {f.rows.length < 10 && <button type="button" className="button secondary small" onClick={() => set({ rows: [...f.rows, { text: '', right: false }] })}>Add a line</button>}</fieldset>}
    <label className="form-label" htmlFor="q-title">Short title (optional)</label><input className="form-input" id="q-title" maxLength={120} value={f.title} onChange={e => set({ title: e.target.value })} />
    <label className="model-choice"><input type="checkbox" checked={f.prediction} onChange={e => set({ prediction: e.target.checked })} /> This is an exam prediction</label>
    {f.prediction && <div className="two-fields"><div><label className="form-label" htmlFor="q-no">Number (optional)</label><input className="form-input" id="q-no" type="number" min={1} value={f.no} onChange={e => set({ no: e.target.value })} /></div><div><label className="form-label" htmlFor="q-month">Month (optional)</label><input className="form-input" id="q-month" type="month" placeholder="2026-12" value={f.month} onChange={e => set({ month: e.target.value })} /></div></div>}
    <div aria-live="polite">{problem && <div className="notice problem" role="alert"><span>{problem}</span></div>}{show && <Preview task={task} q={show} />}</div>
    <div className="modal-actions"><button type="button" className="button secondary" onClick={onCancel}>Cancel</button><button type="button" className="button secondary" disabled={uploading} onClick={() => setShow(check())}>Preview</button><button className="button" disabled={busy || uploading}>{busy ? 'Saving…' : row ? 'Save changes' : 'Save as draft'}</button></div>
  </form>;
}

/** The checks talk about file fields; the form has no such names. */
const NAMES: Record<string, string> = { text: 'Text', transcript: 'What the recording says', audioText: 'What the recording says', audioTextStart: 'What the recording says', passage: 'Passage', question: 'Question', answer: 'Right answer', correctAnswer: 'Right answer', correctAnswers: 'Right answers', situation: 'Situation', topic: 'Essay topic', options: 'Options', paragraphs: 'Paragraphs', summaries: 'Summaries', correctWords: 'Gaps in square brackets', extraWords: 'Extra wrong words', incorrectWords: 'Wrong words in square brackets' };
const friendly = (list: string[]) => [...new Set(list)].map(p => p.replace(/“(\w+)”/g, (all, k) => (NAMES[k] ? `“${NAMES[k]}”` : all))).map(p => (p.startsWith('The passage must have gaps') ? 'Add at least one gap in square brackets, with the right answer first.' : p)).join(' ');
