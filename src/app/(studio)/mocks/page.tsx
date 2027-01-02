'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Attempts } from '@/components/mock/attempts';
import { useStudio } from '@/components/studio';
import { Heading, Icon } from '@/components/ui';
import { api } from '@/lib/api';
import { useAttempts } from '@/lib/attempts';
import { SKILL_TESTS, skillCount } from '@/lib/skill-test';

interface Writing { id: string; title: string; description: string; totalQuestions: number; totalSeconds: number }
const tabs = [['full', 'Full mocks'], ['section', 'Skill tests'], ['history', 'My attempts']] as const;

export default function Mocks() {
  const { user, credits } = useStudio(), credit = credits.find(c => c.id === 'mock')!, data = useAttempts(user.uid);
  const [tab, setTab] = useState<(typeof tabs)[number][0]>('full'), [list, setList] = useState<Writing[] | null>(null), [error, setError] = useState('');
  useEffect(() => { if (tab === 'section' && !list) api<{ mocks: Writing[] }>('/api/mock/list').then(r => { setList(r.mocks); setError(''); }, e => setError(e.message)); }, [tab, list]);
  const open = (path: string) => data.list?.find(a => a.href.startsWith(path) && a.status !== 'scored');
  return <div className="page"><Heading title="Meet test day with confidence." text="Full mocks and focused skill tests, without the guesswork." />
    <section className="panel mock-intro"><div><span className="eyebrow muted">YOUR DRESS REHEARSAL</span><h2>Find your pace.<br />Know your next step.</h2><p>A familiar test space, clear progress, and a report that helps you decide what to practise next.</p></div><div className="mock-art"><Icon name="mock" /></div></section>
    <div className="view-toolbar"><div className="segmented">{tabs.map(([id, name]) => <button key={id} className={tab === id ? 'active' : ''} aria-pressed={tab === id} onClick={() => setTab(id)}>{name}</button>)}</div>
      <Link className="text-button" href="/credits">{credit.unlimited ? 'Unlimited mocks' : `${credit.paid} mock credit${credit.paid === 1 ? '' : 's'}`}</Link></div>
    {tab === 'history' && <Attempts data={data} />}
    {tab === 'full' && <div className="card-grid">{['1', '2', '3'].map(no => <article className="panel mock-card speaking" key={no}><span className="skill-icon"><Icon name="mock" /></span><span className="eyebrow">FULL TEST EXPERIENCE</span><h3>PTE Academic · Mock 0{no}</h3><p>Speaking and writing, reading, and listening in one uninterrupted flow.</p>
      <div className="mock-details"><span><Icon name="clock" /> About 2 hours 40 minutes</span><span>About 65 questions</span></div><Link className={`button ${no === '1' ? '' : 'secondary'}`} href={`/mocks/full/${no}`}>{open(`/mocks/full/${no}`) ? 'Continue' : 'View test details'}</Link></article>)}</div>}
    {tab === 'section' && <>{error && <div className="notice problem" role="alert"><span>{error}</span></div>}
      <div className="card-grid">{list?.map(m => <article className="panel mock-card writing" key={m.id}><span className="skill-icon"><Icon name="pen" /></span><span className="eyebrow">FOCUS ON WRITING</span><h3>{m.title}</h3><p>{m.description || 'Summaries, an essay and dictation, marked by AI.'}</p><div className="mock-details"><span><Icon name="clock" /> {Math.round(m.totalSeconds / 60)} minutes</span><span>{m.totalQuestions} questions</span></div><Link className="button" href={`/mocks/writing/${encodeURIComponent(m.id)}`}>{open(`/mocks/writing/${encodeURIComponent(m.id)}`) ? 'Continue' : 'View test details'}</Link></article>)}
        {['1', '2'].map(no => <article className="panel mock-card reading" key={no}><span className="skill-icon"><Icon name="book" /></span><span className="eyebrow">FOCUS ON READING</span><h3>Reading test {no}</h3><p>Fill the gaps and put paragraphs in order. Free, with no clock.</p><Link className="button secondary" href={`/mocks/reading/${no}`}>Open reading test</Link></article>)}
        {([['speaking', 'mic', 'All seven speaking types with exam timing, marked by AI.'], ['listening', 'headphones', 'Seven listening types. Each recording plays once. Free.']] as const).map(([kind, icon, text]) => <article className={`panel mock-card ${kind}`} key={kind}><span className="skill-icon"><Icon name={icon} /></span><span className="eyebrow">FOCUS ON {kind.toUpperCase()}</span><h3>{kind === 'speaking' ? 'Speaking' : 'Listening'} tests</h3><p>{text}</p>
          <div className="mock-details"><span><Icon name="clock" /> About 15 minutes</span><span>{skillCount(kind)} questions</span></div><div className="test-picks">{SKILL_TESTS.map(no => <Link className="button secondary small" key={no} href={`/mocks/${kind}/${no}`} aria-label={`${kind === 'speaking' ? 'Speaking' : 'Listening'} test ${no}`}>Test {no}</Link>)}</div></article>)}</div>
      {!list && !error && <p role="status">Loading writing tests…</p>}</>}
    <div className="notice"><Icon name="help" />Full mocks and writing tests use 1 mock credit each. Reading and listening tests are free. Speaking tests use 1 AI credit for each answer. Scores are SmartLabs practice estimates, not official Pearson scores.</div></div>;
}
