'use client';
import { Fragment, useEffect } from 'react';
import { clock, wordCount, type Answer, type FullQuestion } from '@/lib/mock';

export function RunHeader({ text, done, total, left, share, label, onExit }: { label?: string; text: string; done: number; total: number; left: number; share: number; onExit: () => void }) {
  return <div className="mock-runner-header"><span>{text}</span><div className="tiny-progress"><i style={{ width: `${(done / total) * 100}%` }} /></div>
    {label && <small>{label}</small>}<strong id="mock-timer" role="timer" aria-label={`${clock(left)} left`} style={{ '--time': `${Math.max(0, Math.min(100, share * 100))}%` } as React.CSSProperties}>{clock(left)}</strong><button className="text-button" onClick={onExit}>Exit</button></div>;
}

/** Typed answers. Pasting is off, as in the real exam. */
export function Written({ value, onChange, rows, status, onPaste }: { value: string; onChange: (v: string) => void; rows: number; status?: string; onPaste: () => void }) {
  const no = (e: React.SyntheticEvent) => { e.preventDefault(); onPaste(); };
  return <div className="practice-answer"><label htmlFor="mock-answer">Your answer</label>
    <textarea className="answer-area" id="mock-answer" rows={rows} value={value} placeholder="Type your answer here…" spellCheck={false} autoCorrect="off" autoCapitalize="off" autoComplete="off" onPaste={no} onDrop={no} onChange={e => onChange(e.target.value)} />
    <div className="word-count">{wordCount(value)} words{status ? ` · ${status}` : ''}</div></div>;
}

/** Every full mock answer that is not typed or spoken. No right answers here: the server never sends them during an exam. */
export function MockAnswer({ q, value, onChange }: { q: FullQuestion; value: Answer; onChange: (v: Answer) => void }) {
  const list = Array.isArray(value) ? value as string[] : [];
  // The order first shown counts as the answer.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { if (q.paragraphs && !list.length) onChange(q.paragraphs.map(p => p.id)); }, []);

  if (q.paragraphs) {
    const order = list.length ? list : q.paragraphs.map(p => p.id);
    const move = (i: number, by: number) => { const a = [...order]; [a[i], a[i + by]] = [a[i + by], a[i]]; onChange(a); };
    return <div>{order.map((id, i) => <div className="reorder-item" key={id}><b>{i + 1}</b><span>{q.paragraphs!.find(p => p.id === id)?.text}</span>
      <button type="button" disabled={!i} aria-label={`Move paragraph ${i + 1} up`} onClick={() => move(i, -1)}>↑</button><button type="button" disabled={i === order.length - 1} aria-label={`Move paragraph ${i + 1} down`} onClick={() => move(i, 1)}>↓</button></div>)}</div>;
  }
  if (Array.isArray(q.text)) {
    const picked = Array.isArray(value) ? value as number[] : [];
    return <div className="passage">{q.text.map((w, i) => { const on = picked.includes(i); return <Fragment key={i}><button type="button" className={`highlight-word ${on ? 'selected' : ''}`} aria-pressed={on} onClick={() => onChange(on ? picked.filter(x => x !== i) : [...picked, i])}>{w}</button>{' '}</Fragment>; })}</div>;
  }
  if (q.type.includes('fill-blanks')) {
    const parts = String(q.text ?? '').split(/\{(?:BLANK|\d+)\}/), gaps = parts.length - 1;
    const set = (i: number, v: string) => { if (i >= 0) onChange(Array.from({ length: gaps }, (_, k) => (k === i ? v : list[k] ?? ''))); };
    const empty = Array.from({ length: gaps }, (_, k) => k).find(k => !list[k]) ?? -1;
    const count = (a: string[], w: string) => a.filter(x => x === w).length;
    return <><div className="passage">{parts.map((part, i) => <Fragment key={i}>{part}{i < gaps && (q.type === 'listening-fill-blanks'
      ? <input className="inline-select" aria-label={`Gap ${i + 1}`} value={list[i] ?? ''} autoComplete="off" autoCapitalize="off" spellCheck={false} onChange={e => set(i, e.target.value)} />
      : <select className="inline-select" aria-label={`Gap ${i + 1}`} value={list[i] ?? ''} onChange={e => set(i, e.target.value)} onDragOver={e => e.preventDefault()} onDrop={e => { e.preventDefault(); const w = e.dataTransfer.getData('text/plain'); if (q.wordBank?.includes(w)) set(i, w); }}>
        <option value="">Select</option>{[...new Set(q.blanks?.[i]?.options ?? q.wordBank ?? [])].map(o => <option key={o}>{o}</option>)}</select>)}</Fragment>)}</div>
      {/* A word used in a gap leaves the bank; a word listed twice leaves once per use. */}
      {q.wordBank && <div className="word-bank" role="group" aria-label="Words to use">{q.wordBank.filter((w, i, a) => count(a.slice(0, i), w) >= count(list, w)).map((w, i) => <button type="button" key={w + i} draggable onDragStart={e => e.dataTransfer.setData('text/plain', w)} onClick={() => set(empty, w)}>{w}</button>)}</div>}</>;
  }
  const many = q.type.includes('multiple'), options = q.summaries ?? (q.options ?? []).map(o => ({ id: o, text: o }));
  return <>{q.text && <div className="passage">{q.text}</div>}<fieldset className="choices"><legend className="subheading">{q.question ?? 'Choose the best answer.'}</legend>
    {options.map(o => { const on = many ? list.includes(o.id) : value === o.id; return <label key={o.id} className="option"><input type={many ? 'checkbox' : 'radio'} name="mock-choice" checked={on} onChange={() => onChange(many ? (on ? list.filter(x => x !== o.id) : [...list, o.id]) : o.id)} /><span>{o.text}</span></label>; })}</fieldset></>;
}
