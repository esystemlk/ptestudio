'use client';
import { clock, wordCount } from '@/lib/mock';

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
