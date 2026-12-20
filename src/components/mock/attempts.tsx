import Link from 'next/link';
import type { Attempt, useAttempts } from '@/lib/attempts';
import { Icon } from '../ui';

const day = (ms: number) => new Date(ms).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' });
/** The student's mock tests, or the right message when there are none or they did not load. */
export function Attempts({ data: { list, error, reload }, max }: { data: ReturnType<typeof useAttempts>; max?: number }) {
  if (error) return <div className="notice problem" role="alert"><span>{error}</span><button className="button small" onClick={reload}>Try again</button></div>;
  if (!list) return <div className="panel empty-state" role="status">Loading your mock tests…</div>;
  if (!list.length) return <div className="panel empty-state"><span className="skill-icon speaking"><Icon name="mock" /></span><h3>No mock tests yet.</h3><p>Take one when you are ready. Your reports stay here.</p><Link className="button" href="/mocks">Explore mocks</Link></div>;
  return <div className="panel">{list.slice(0, max).map((a: Attempt) => <div className="result-row" key={a.id}><div><h3>{a.name}</h3><small>{a.kind} · {day(a.at)}</small></div>
    <small>{a.status === 'scored' ? 'Report ready' : a.status === 'submitted' ? 'Marking' : 'Not finished'}</small><strong>{a.score ?? '–'}</strong><Link className="button secondary small" href={a.href}>{a.status === 'scored' ? 'Review' : 'Continue'}</Link></div>)}</div>;
}
