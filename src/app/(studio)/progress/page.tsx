'use client';
import Link from 'next/link';
import { Attempts } from '@/components/mock/attempts';
import { Ring, SkillCards } from '@/components/mock/report';
import { useStudio } from '@/components/studio';
import { Heading, Icon, Pic } from '@/components/ui';
import { practiceScores, useAttempts } from '@/lib/attempts';
import { weekReport } from '@/lib/plan';
import { sections } from '@/lib/tasks';

/** Two to six overall scores, oldest first, on the 10 to 90 scale. */
function Trend({ scores }: { scores: number[] }) {
  const at = scores.map((v, i) => [10 + (i * 630) / (scores.length - 1), 180 - ((v - 10) / 80) * 170] as const), line = at.map(p => p.join(' ')).join('L');
  return <><svg className="trend-chart" viewBox="0 -14 650 194" preserveAspectRatio="none" role="img" aria-label={`Overall scores, oldest first: ${scores.join(', ')}`}><path d="M0 10h650M0 66.7h650M0 123.3h650M0 180h650" stroke="#edf0f7" strokeDasharray="4 5" /><path d={`M${at[0][0]} 180L${line}L${at.at(-1)![0]} 180Z`} fill="#eaf0ff" /><path d={`M${line}`} stroke="#627ff5" strokeWidth="3" fill="none" vectorEffect="non-scaling-stroke" /></svg>
    <div className="trend-labels">{scores.map((v, i) => <span key={i}><b>{v}</b>{i === scores.length - 1 ? 'Latest' : `Mock ${i + 1}`}</span>)}</div></>;
}

function Week() {
  const { pte } = useStudio(), w = weekReport(pte), most = Math.max(1, ...w.bars.map(b => b.n)), change = w.questions - w.before;
  return <section className="panel week-report" id="week"><h2>Your week</h2><p>{w.questions ? `${w.questions} question${w.questions === 1 ? '' : 's'} on ${w.days} day${w.days === 1 ? '' : 's'}. ${change > 0 ? `${change} more than` : change < 0 ? `${-change} fewer than` : 'The same as'} the 7 days before.` : 'No practice in the last 7 days. One question today is enough to start again.'}</p>
    <div className="week-bars">{w.bars.map(b => { const d = new Date(`${b.key}T00:00`); return <div key={b.key} role="img" aria-label={`${d.toLocaleDateString('en-GB', { weekday: 'long' })}: ${b.n} questions`}><b>{b.n}</b><i style={{ height: `${(b.n / most) * 100}%` }} /><span>{d.toLocaleDateString('en-GB', { weekday: 'short' })}</span></div>; })}</div>
    <div className="price-list">{w.skills.map(s => <div key={s.id}><span>{sections.find(x => x.id === s.id)!.name}</span><b>{s.n ? `${s.n} question${s.n === 1 ? '' : 's'}${s.average === null ? '' : ` · average ${s.average}/90`}` : 'Not practised'}</b></div>)}</div>
    <Link className="button secondary" href="/plan">See my plan for the next 7 days</Link></section>;
}

export default function Progress() {
  const { user, target, pte } = useStudio(), data = useAttempts(user.uid);
  const scored = (data.list ?? []).filter(a => a.results), latest = scored[0]?.results;
  return <div className="page"><Heading title="Your progress" text="Your full mock scores and your practice, in one place." />
    {latest && <div className="progress-summary"><section className="panel score-overview"><h3>Latest full mock</h3><Ring value={latest.overall} /><p>{latest.overall >= target ? `Target ${target} reached` : `Target ${target} · ${target - latest.overall} points to your goal`}</p></section>
      <section className="panel trend-panel">{scored.length > 1 ? <><h3>Your last {Math.min(6, scored.length)} full mocks</h3><Trend scores={scored.slice(0, 6).reverse().map(a => a.results!.overall)} /></> : <div className="empty-state"><Pic name="pip/finished" /><h3>Your first full mock is done.</h3><p>Finish another one to see how your score changes.</p><Link className="button secondary" href="/mocks">Explore mocks</Link></div>}</section></div>}
    <SkillCards scores={latest ?? practiceScores(pte.scores)} target={target} note={latest ? 'From your latest full mock' : 'Average of your practice answers'} />
    <Week />
    <div className="section-heading"><h2>Your recent mock tests</h2><Link className="text-button" href="/mocks">Explore mocks</Link></div><Attempts data={data} max={10} />
    <div className="notice"><Icon name="help" />These are SmartLabs practice estimates, not official Pearson scores.</div></div>;
}
