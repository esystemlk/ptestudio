'use client';
import { Fragment, useRef, useState } from 'react';
import { Ic, Thumb, words } from './parts';
import { GAP, KIND, place, TYPED, type Answer, type ExamQuestion } from './rules';

/** What the student must do. */
export const TODO: Record<string, string> = {
  'read-aloud': 'Look at the text below. In 40 seconds, you must read this text aloud as naturally and clearly as you can. You have 40 seconds to read aloud.',
  'repeat-sentence': 'You will hear a sentence. Repeat the sentence exactly as you hear it. You will hear the sentence only once.',
  'describe-image': 'Look at the image below. In 25 seconds, speak into the microphone and describe in detail what the image shows. You will have 40 seconds to answer.',
  'retell-lecture': 'You will hear a lecture. After the lecture you have 10 seconds to prepare. Then speak into the microphone and retell the lecture in your own words. You will have 40 seconds to answer.',
  'answer-short-question': 'You will hear a question. Give a simple, short answer. One or a few words are often enough.',
  'summarize-group-discussion': 'You will hear people having a discussion. You have 10 seconds to prepare. When you hear the beep, summarise the whole discussion. You have 2 minutes to answer.',
  'respond-to-situation': 'Listen to and read a description of a situation. You have 10 seconds to think about your answer. When you hear the beep, answer as fully as you can. You have 40 seconds.',
  swt: 'Read the passage below and summarise it in one sentence. Type your answer in the box at the bottom of the screen. You have 10 minutes. You are marked on the quality of your writing and on how well you give the key points of the passage.',
  'write-essay': 'You have 20 minutes to plan, write and check an essay about the topic below. You are marked on how well you develop a position, organise your ideas, give supporting details and control standard written English. Write 200 to 300 words.',
  'rw-fill-blanks': 'Below is a text with blanks. Click on each blank to see a list of choices. Choose the best word for each blank.',
  'mcq-multiple': 'Read the text and answer the question by choosing all the correct answers. More than one answer is correct.',
  'reorder-paragraphs': 'The text boxes in the left panel are in a random order. Put them back in the right order by moving them from the left panel to the right panel.',
  'fill-blanks': 'Some words are missing in the text below. Drag words from the box to the right place in the text. To undo a choice, drag the word back to the box.',
  'reading-mcq-single': 'Read the text and answer the question by choosing the correct answer. Only one answer is correct.',
  'summarize-spoken-text': 'You will hear a short talk. Write a summary for a student who was not there. Write 50 to 70 words. You have 10 minutes. You are marked on the quality of your writing and on how well you give the key points.',
  'listening-mcq-multiple': 'Listen to the recording and answer the question by choosing all the correct answers. More than one answer is correct.',
  'listening-fill-blanks': 'You will hear a recording. Type the missing word in each blank.',
  'highlight-correct-summary': 'You will hear a recording. Click on the paragraph that fits the recording best.',
  'listening-mcq-single': 'Listen to the recording and answer the question by choosing the correct answer. Only one answer is correct.',
  'select-missing-word': 'You will hear a recording. At the end, the last word or group of words is replaced by a beep. Choose the words that complete the recording.',
  'highlight-incorrect-words': 'You will hear a recording. Some words in the text below are different from what the speaker says. Click on the words that are different.',
  'write-from-dictation': 'You will hear a sentence. Type the sentence in the box below exactly as you hear it. Write as much of it as you can. You will hear the sentence only once.',
};
const LIMIT: Record<string, string> = { swt: 'Write 5 to 75 words, in one sentence', 'write-essay': 'Write 200 to 300 words', 'summarize-spoken-text': 'Write 50 to 70 words' };
export const Paras = ({ text }: { text: string }) => <>{text.split(/\n\s*\n/).map((p, i) => <p className="pre" key={i}>{p}</p>)}</>;

interface Props { q: ExamQuestion; answer: Answer; onChange: (v: Answer) => void }
/** The question without its instruction, recording and microphone box. */
export function QuestionBody({ q, answer, onChange }: Props) {
  const kind = KIND(q.type);
  if (TYPED.includes(q.type)) return <>{q.text && <div className="box"><Paras text={String(q.text)} /></div>}{q.question && <p className="q">{q.question}</p>}<Editor value={String(answer)} onChange={onChange} hint={LIMIT[q.type]} /></>;
  if (kind === 'order') return <Order q={q} answer={answer} onChange={onChange} />;
  if (kind === 'bank') return <Bank q={q} answer={answer} onChange={onChange} />;
  if (kind === 'gaps') return <Gaps q={q} answer={answer} onChange={onChange} />;
  if (kind === 'words') return <Highlight q={q} answer={answer} onChange={onChange} />;
  return <Choice q={q} answer={answer} onChange={onChange} />;
}

/** Copy, cut and paste work inside the answer only. Text from outside cannot be pasted, as in the real exam. */
function Editor({ value, onChange, hint }: { value: string; onChange: (v: string) => void; hint?: string }) {
  const box = useRef<HTMLTextAreaElement>(null), clip = useRef('');
  const edit = (what: 'copy' | 'cut' | 'paste') => {
    const t = box.current!, a = t.selectionStart, b = t.selectionEnd;
    if (what !== 'paste') { if (a === b) return; clip.current = t.value.slice(a, b); }
    if (what !== 'copy') { const put = what === 'paste' ? clip.current : ''; onChange(t.value.slice(0, a) + put + t.value.slice(b)); requestAnimationFrame(() => t.setSelectionRange(a + put.length, a + put.length)); }
    t.focus();
  };
  const own = (what: 'copy' | 'cut' | 'paste') => (e: React.SyntheticEvent) => { e.preventDefault(); edit(what); };
  const n = words(value);
  return <><div className="editor"><div className="tools">{(['copy', 'cut', 'paste'] as const).map(w => <button type="button" key={w} onMouseDown={e => e.preventDefault()} onClick={() => edit(w)}><Ic n={w === 'paste' ? 'clip' : w} />{w[0].toUpperCase() + w.slice(1)}</button>)}<span className="wc">{n} word{n === 1 ? '' : 's'}</span></div>
    <textarea ref={box} value={value} placeholder="Write your response" aria-label="Your response" spellCheck={false} autoCorrect="off" autoCapitalize="off" autoComplete="off" onCopy={own('copy')} onCut={own('cut')} onPaste={own('paste')} onDrop={e => e.preventDefault()} onChange={e => onChange(e.target.value)} /></div>{hint && <p className="hint">{hint}</p>}</>;
}

/** The text cut at its blanks. */
export const Filled = ({ text, children }: { text: string; children: (i: number) => React.ReactNode }) => { const parts = text.replace(/\n\s*\n/g, '\n').split(GAP); return <p className="pre">{parts.map((t, i) => <Fragment key={i}>{t}{i < parts.length - 1 && children(i)}</Fragment>)}</p>; };
const gapValues = (q: ExamQuestion, answer: Answer) => Array.from({ length: String(q.text).split(GAP).length - 1 }, (_, i) => (Array.isArray(answer) ? String(answer[i] ?? '') : ''));

function Gaps({ q, answer, onChange }: Props) {
  const v = gapValues(q, answer), set = (i: number, s: string) => onChange(v.map((x, k) => (k === i ? s : x)));
  return <div className="gaptx"><Filled text={String(q.text)}>{i => q.blanks
    ? <select aria-label={`Blank ${i + 1}`} className={v[i] ? 'on' : ''} value={v[i]} onChange={e => set(i, e.target.value)}><option value="" />{[...new Set(q.blanks[i]?.options)].map(o => <option key={o}>{o}</option>)}</select>
    : <input aria-label={`Blank ${i + 1}`} value={v[i]} autoComplete="off" autoCapitalize="off" autoCorrect="off" spellCheck={false} onChange={e => set(i, e.target.value)} />}</Filled></div>;
}

/** Words to drag into the text. A click works too: the word goes to the chosen blank, or the next empty one. */
function Bank({ q, answer, onChange }: Props) {
  const v = gapValues(q, answer), [sel, setSel] = useState(-1), drag = useRef<{ w: string; from: number } | null>(null), [over, setOver] = useState(-1);
  const count = (a: string[], w: string) => a.filter(x => x === w).length;
  const put = (i: number, w: string, from = -1) => { const n = [...v]; if (from >= 0) n[from] = n[i]; n[i] = w; setSel(-1); onChange(n); };
  const clear = (i: number) => onChange(v.map((x, k) => (k === i ? '' : x)));
  const drop = (e: React.DragEvent, i: number) => { e.preventDefault(); setOver(-1); const d = drag.current; drag.current = null; if (!d) return; if (i >= 0) { if (d.from !== i) put(i, d.w, d.from); } else if (d.from >= 0) clear(d.from); };
  const start = (w: string, from: number) => (e: React.DragEvent) => { drag.current = { w, from }; e.dataTransfer.setData('text', w); };
  return <><div className="gaptx"><Filled text={String(q.text)}>{i => <button type="button" className={`slot ${v[i] ? 'on' : ''} ${sel === i ? 'sel' : ''} ${over === i ? 'over' : ''}`} draggable={!!v[i]} aria-label={`Blank ${i + 1}: ${v[i] || 'empty'}`} onDragStart={start(v[i], i)} onDragOver={e => { e.preventDefault(); setOver(i); }} onDragLeave={() => setOver(-1)} onDrop={e => drop(e, i)} onClick={() => (v[i] ? clear(i) : setSel(sel === i ? -1 : i))}><span>{v[i]}</span>{v[i] && <Ic n="xc" />}</button>}</Filled></div>
    <div className="bank" onDragOver={e => e.preventDefault()} onDrop={e => drop(e, -1)}>{q.wordBank!.map((w, k, a) => { const used = count(a.slice(0, k), w) < count(v, w); return <button type="button" key={k} className={`word ${used ? 'used' : ''}`} disabled={used} draggable={!used} onDragStart={start(w, -1)} onClick={() => { const i = sel >= 0 ? sel : v.indexOf(''); if (i >= 0) put(i, w); }}>{w}</button>; })}</div></>;
}

/** Two panels. Drag a box, or click it and use the arrows; a double click moves it across. */
function Order({ q, answer, onChange }: Props) {
  const all = q.paragraphs!, right = Array.isArray(answer) ? answer.map(String) : [], left = all.filter(p => !right.includes(p.id)).map(p => p.id);
  const [sel, setSel] = useState(''), drag = useRef(''), at = right.indexOf(sel);
  const move = (id: string, to: number | null) => onChange(place(right, id, to));
  const drop = (e: React.DragEvent, toRight: boolean) => {
    e.preventDefault(); const id = drag.current; drag.current = ''; if (!id) return; if (!toRight) return move(id, null);
    const boxes = [...e.currentTarget.querySelectorAll('.para')], k = boxes.findIndex(b => { const r = b.getBoundingClientRect(); return e.clientY < r.top + r.height / 2; });
    move(id, k < 0 ? right.length : k);
  };
  const card = (id: string) => <button type="button" key={id} className={`para ${sel === id ? 'sel' : ''}`} aria-pressed={sel === id} draggable onDragStart={e => { drag.current = id; e.dataTransfer.setData('text', id); }} onClick={() => setSel(sel === id ? '' : id)} onDoubleClick={() => { setSel(''); move(id, right.includes(id) ? null : right.length); }}><span>{all.find(p => p.id === id)?.text}</span><Ic n="grip" /></button>;
  return <div className="order"><section className="obox" onDragOver={e => e.preventDefault()} onDrop={e => drop(e, false)}><header><b>Source</b><span className="tag">{left.length} remaining</span></header>{left.map(card)}</section>
    <div className="arrows"><button type="button" aria-label="Move back to source" disabled={at < 0} onClick={() => { move(sel, null); setSel(''); }}><Ic n="left" /></button><button type="button" aria-label="Move to your answer" disabled={!left.includes(sel)} onClick={() => { move(sel, right.length); setSel(''); }}><Ic n="right" /></button></div>
    <section className="obox" onDragOver={e => e.preventDefault()} onDrop={e => drop(e, true)}><header><b>Your answer</b><span className="tag">{right.length} placed</span></header>{right.length ? right.map(card) : <div className="empty">Drag paragraphs here from the left panel</div>}</section>
    <div className="arrows v"><button type="button" aria-label="Move up" disabled={at < 1} onClick={() => move(sel, at - 1)}><Ic n="up" /></button><button type="button" aria-label="Move down" disabled={at < 0 || at === right.length - 1} onClick={() => move(sel, at + 2)}><Ic n="down" /></button></div></div>;
}

function Choice({ q, answer, onChange }: Props) {
  const many = q.type.includes('multiple'), list = Array.isArray(answer) ? answer.map(String) : answer ? [String(answer)] : [], options = q.summaries ?? (q.options ?? []).map(o => ({ id: o, text: o }));
  return <>{q.question && <p className="q">{q.question}</p>}<div className="opts" role={many ? 'group' : 'radiogroup'} aria-label="Answers">{options.map(o => { const on = list.includes(o.id); return <button type="button" key={o.id} className={`opt ${on ? 'on' : ''}`} role={many ? 'checkbox' : 'radio'} aria-checked={on} onClick={() => onChange(many ? (on ? list.filter(x => x !== o.id) : [...list, o.id]) : o.id)}><span className={`mark ${many ? '' : 'r'}`}>{many && <Ic n="check" />}</span><span>{o.text}</span></button>; })}</div></>;
}

function Highlight({ q, answer, onChange }: Props) {
  const v = Array.isArray(answer) ? answer.map(Number) : [], toggle = (i: number) => onChange(v.includes(i) ? v.filter(x => x !== i) : [...v, i]);
  return <div className="hi">{(q.text as string[]).map((w, i) => <Fragment key={i}><span className={`w ${v.includes(i) ? 'on' : ''}`} role="button" tabIndex={0} aria-pressed={v.includes(i)} onClick={() => toggle(i)} onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); toggle(i); } }}>{w}</span>{' '}</Fragment>)}</div>;
}

export const Picture = ({ q }: { q: ExamQuestion }) => <Thumb src={q.imageUrl} alt={q.type === 'describe-image' ? 'The image to describe' : 'Picture for this recording'} />;
