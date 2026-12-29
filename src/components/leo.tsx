'use client';
import { useState } from 'react';
import Link from 'next/link';
import { api } from '@/lib/api';
import { leoSays, TIPS, type LeoDrill, type LeoReview, type Pose } from '@/lib/leo';
import type { Saved } from '@/lib/saved';
import { useStudio } from './studio';
import { Icon } from './ui';

// Leo is the English coach. His short messages cost nothing; his full reviews ask the AI and need a package.
// eslint-disable-next-line @next/next/no-img-element
export const LeoPic = ({ pose = 'welcome' }: { pose?: Pose }) => <img className="leo-pic" src={`/studio/leo-${pose}.webp`} alt="" width={288} height={420} />;

const plain = (f: Saved['feedback']) => (f ? [f.text, ...f.rows.map(r => `${r.name} ${r.score}/${r.max}. ${r.comment ?? ''}`), ...f.lists.map(l => `${l.name}: ${l.items.join('; ')}`)].filter(Boolean).join('\n') : '');
/** Speaking results carry the words the AI heard; that is the answer Leo reads. */
const answerOf = (d: Saved) => d.answer || (d.feedback?.notes.find(n => n.name === 'What the AI heard')?.text ?? '');

export function Drill({ d }: { d: LeoDrill }) {
  const [pick, setPick] = useState(-1), done = pick >= 0;
  return <fieldset className="leo-drill" disabled={done}><legend>{d.question}</legend>
    {d.options.map((o, i) => <button type="button" key={o} className={done ? (i === d.answer ? 'right' : i === pick ? 'wrong' : '') : ''} onClick={() => setPick(i)}>{o}{done && (i === d.answer || i === pick) && <b>{i === d.answer ? 'Right answer' : 'Not right'}</b>}</button>)}
    {done && <p role="status"><strong>{pick === d.answer ? 'Yes, that’s it.' : 'Not this one.'}</strong> {d.why}</p>}</fieldset>;
}

export const Fix = ({ kind, wrong, right, why }: { kind: string; wrong: string; right: string; why: string }) => <li className="leo-fix"><span className="pill">{kind}</span><p><del>{wrong}</del> <ins>{right}</ins></p>{why && <small>{why}</small>}</li>;

/** Under every result: a short message for everyone, and the full review with a package. */
export function LeoCard({ data }: { data: Saved }) {
  const { plan } = useStudio(), says = leoSays(data), answer = answerOf(data);
  const [review, setReview] = useState<LeoReview | null>(null), [busy, setBusy] = useState(false), [problem, setProblem] = useState('');
  const ask = async () => {
    setBusy(true); setProblem('');
    try { setReview((await api<{ review: LeoReview }>('/api/leo', { task: data.task, title: data.title, question: data.question, answer, right: data.right, score: data.score, feedback: plain(data.feedback) })).review); }
    catch (e) { setProblem((e as Error).message); } finally { setBusy(false); }
  };
  return <section className="leo-card" aria-label="Leo, your English coach">
    <div className="leo-says"><LeoPic pose={busy ? 'thinker' : review ? 'coach' : says.pose} /><div><b>Leo</b><p>{review ? review.message : says.text}</p>
      {!review && (plan ? answer && <button className="button small" disabled={busy} onClick={() => void ask()}>{busy ? 'Leo is reading your answer…' : 'Show my mistakes'}</button>
        : <Link className="text-button" href="/credits">Get a full review from Leo with a package</Link>)}
      {problem && <p className="form-error" role="alert">{problem}</p>}</div></div>
    {review && <div className="leo-review">
      {review.good && <p className="leo-good"><Icon name="check" /><span>{review.good}</span></p>}
      {review.fixes.length > 0 ? <><h4>Your mistakes, corrected</h4><ul>{review.fixes.map((f, i) => <Fix key={i} {...f} />)}</ul></> : <p>Leo found no mistakes to correct in this answer.</p>}
      {review.better && <details className="script"><summary>Your answer, improved</summary><p className="note-text">{review.better}</p></details>}
      {review.tip && <><h4>Next time</h4><p>{review.tip}</p></>}
      {review.drills.length > 0 && <><h4>Try it now</h4>{review.drills.map((d, i) => <Drill key={i} d={d} />)}</>}
      <small>Leo is an AI coach and can make mistakes. Ask your lecturer if something looks wrong.</small></div>}
  </section>;
}

export const LeoAside = ({ task }: { task: string }) => <section className="panel leo-aside"><LeoPic pose="coach" /><div><h3>Leo’s tip</h3><p>{TIPS[task]}</p></div></section>;

export function LeoHome() {
  const { plan } = useStudio();
  return <section className="leo-card leo-home"><div className="leo-says"><LeoPic /><div><b>Leo, your English coach</b><p>{plan ? 'Ask me about English or PTE, or send me a photo or a recording of your answer. I know your scores and your mistakes.' : 'I find your mistakes, correct them and explain why. I come with every package.'}</p><Link className="button small" href="/leo">{plan ? 'Chat with Leo' : 'See how I help'}</Link></div></div></section>;
}

/** A question type that needs AI marking, opened without a package or credits. */
export const LeoLock = ({ name, section }: { name: string; section: string }) => <div className={`page ${section}`}><Link className="back-button" href="/practice"><Icon name="back" />All practice</Link>
  <section className="panel leo-lock"><LeoPic pose="coach" /><div><h1>{name}</h1><p>AI has to mark this question type, so it comes with a package or credits. Your free training has every question type that is checked right or wrong.</p>
    <div className="rowBtns"><Link className="button" href="/credits">See packages</Link><Link className="button secondary" href="/practice">Free practice</Link></div></div></section></div>;
