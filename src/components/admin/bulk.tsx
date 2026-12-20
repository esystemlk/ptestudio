'use client';
import { useState } from 'react';
import { studioApi } from '@/lib/api';
import { EXAMPLES, isPlain, MAX_UPLOAD, parseUpload } from '@/lib/bank';
import type { Task } from '@/lib/tasks';
import { useStudio } from '../studio';

interface Report { good: number[]; problems: { row: number; text: string }[]; added: number }

/** Many questions at once: check first, then save the good ones as drafts. */
export function Bulk({ task, onDone, onCancel }: { task: Task; onDone: () => void; onCancel: () => void }) {
  const { toast } = useStudio();
  const [text, setText] = useState(''), [prediction, setPrediction] = useState(false), [month, setMonth] = useState(''), [busy, setBusy] = useState(false), [problem, setProblem] = useState('');
  const [checked, setChecked] = useState<{ list: unknown[]; report: Report } | null>(null);
  const change = (f: () => void) => { f(); setChecked(null); setProblem(''); };
  const send = (questions: unknown[], check: boolean) => studioApi<Report>('/api/import/questions', { type: task.id, questions, check, ...(prediction ? { prediction, month } : {}) });
  const run = async (job: () => Promise<void>) => { setBusy(true); setProblem(''); try { await job(); } catch (e) { setProblem((e as Error).message); } finally { setBusy(false); } };
  const check = () => run(async () => {
    const list = parseUpload(task, text);
    if (!list.length) throw new Error('Add at least one question.');
    if (list.length > MAX_UPLOAD) throw new Error(`Upload up to ${MAX_UPLOAD} questions at a time. This has ${list.length}.`);
    setChecked({ list, report: await send(list, true) });
  });
  const save = () => run(async () => { const r = await send(checked!.report.good.map(n => checked!.list[n - 1]), false); toast(`${r.added} draft${r.added === 1 ? '' : 's'} saved.`); onDone(); });
  const good = checked?.report.good.length ?? 0, example = `data:application/json;charset=utf-8,${encodeURIComponent(JSON.stringify([EXAMPLES[task.id]], null, 2))}`;
  return <section className="panel settings-card question-form"><h2>Upload many questions</h2>
    <p className="instruction">{isPlain(task) ? 'Paste the texts with an empty line between them, or choose a file.' : 'Choose a file in the example format, or paste its text.'} Nothing is saved until you have seen the check.</p>
    <div className="row-actions"><label className="button secondary small file-button">Choose file<input type="file" accept=".json,.txt,application/json,text/plain" onChange={async e => { const file = e.target.files?.[0]; e.target.value = ''; if (file) { const v = await file.text(); change(() => setText(v)); } }} /></label><a className="text-button" href={example} download={`${task.id}-example.json`}>Download example</a></div>
    <label className="form-label" htmlFor="bulk-text">Questions</label><textarea className="form-input" id="bulk-text" rows={12} spellCheck={false} value={text} onChange={e => change(() => setText(e.target.value))} />
    <label className="model-choice"><input type="checkbox" checked={prediction} onChange={e => change(() => setPrediction(e.target.checked))} /> These are exam predictions</label>
    {prediction && <><label className="form-label" htmlFor="bulk-month">Month (optional)</label><input className="form-input" id="bulk-month" type="month" placeholder="2026-12" value={month} onChange={e => change(() => setMonth(e.target.value))} /></>}
    <div aria-live="polite">{problem && <div className="notice problem" role="alert"><span>{problem}</span></div>}
      {checked && <div className="upload-report"><h3>{good} of {checked.list.length} question{checked.list.length === 1 ? ' is' : 's are'} ready</h3>{checked.report.problems.length > 0 && <><p>These will be left out:</p><ul>{checked.report.problems.map(p => <li key={p.row}><b>Question {p.row}:</b> {p.text}</li>)}</ul></>}</div>}</div>
    <div className="modal-actions"><button className="button secondary" onClick={onCancel}>Cancel</button>{checked && good > 0 ? <button className="button" disabled={busy} onClick={() => void save()}>{busy ? 'Saving…' : `Save ${good} draft${good === 1 ? '' : 's'}`}</button> : <button className="button" disabled={busy || !text.trim()} onClick={() => void check()}>{busy ? 'Checking…' : 'Check questions'}</button>}</div>
  </section>;
}
