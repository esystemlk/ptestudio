'use client';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { accessText, ago, day, DoneMock, Empty, LiveMock, money, useDesk, Wait, type Access, type MockRow } from '@/components/admin/desk';
import { Heading, Icon } from '@/components/ui';
import type { Payment, TypeProgress } from '@/lib/desk';

interface Student extends Access { uid: string; name: string; email: string; target: number | null; exam: number; seen: number; joined: number; types: TypeProgress[]; mocks: MockRow[]; mistakes: [string, number][]; payments?: Payment[] }
export default function OneStudent() {
  const uid = String(useParams().uid), { data: d, error, load } = useDesk<Student>(`student&uid=${encodeURIComponent(uid)}`);
  const back = <Link className="back-button" href="/admin/students"><Icon name="back" />Paid students</Link>;
  if (!d) return <div className="page">{back}<Wait error={error} load={load} /></div>;
  return <div className="page">{back}<Heading title={d.name} text={d.email || accessText(d)}>{d.admin && <Link className="button secondary" href={`/admin/access?uid=${d.uid}`}>Give access</Link>}</Heading>
    <div className="desk-cards">{[['Access', accessText(d)], ['Target score', d.target ?? 'Not set'], ['Exam date', d.exam ? day(d.exam) : 'Not set'], ['Last visit', ago(d.seen, d.now)], ['Joined', day(d.joined)]].map(([name, v]) => <div className="panel desk-card text" key={name}><span>{name}</span><b>{v}</b></div>)}</div>
    <div className="section-heading"><h2>Improvement by question type</h2></div>
    {d.types.length ? <div className="panel"><p className="instruction">Weakest first. Scores are out of 90. The change compares the first five answers with the latest five, and shows after six answers.</p>{d.types.map(t => <article className="desk-row" key={t.type}><div className="desk-main"><h3>{t.name}</h3><p>{t.count} answer{t.count === 1 ? '' : 's'} · last {ago(t.last, d.now)}</p></div>
      <div className="desk-scores"><span>Before<b>{t.change === null ? '–' : t.first}</b></span><span>Now<b>{t.latest}</b></span><span className={`all ${t.change === null ? '' : t.change > 0 ? 'up' : t.change < 0 ? 'down' : ''}`}>Change<b>{t.change === null ? '–' : `${t.change > 0 ? '+' : ''}${t.change}`}</b></span></div></article>)}</div> : <Empty>No practice scores are saved for this student yet.</Empty>}
    {d.mistakes.length > 0 && <><div className="section-heading"><h2>Mistakes in Leo’s notebook</h2></div><div className="panel desk-chips">{d.mistakes.map(([k, n]) => <span key={k}>{k} <b>{n}</b></span>)}</div></>}
    <div className="section-heading"><h2>Full mock tests</h2></div>
    {d.mocks.length ? <div className="panel">{d.mocks.map(m => (m.state === 'scored' ? <DoneMock key={m.id} m={m} /> : <LiveMock key={m.id} m={m} now={d.now} />))}</div> : <Empty>No full mock tests yet.</Empty>}
    {d.payments && <><div className="section-heading"><h2>Payments</h2></div>{d.payments.length ? <div className="panel">{d.payments.map(p => <article className="desk-row" key={p.id}><div className="desk-main"><h3>{p.what}</h3><p>{day(p.at)}</p></div><strong>{money({ [p.currency]: p.amount })}</strong></article>)}</div> : <Empty>No payments through PayHere.</Empty>}</>}
  </div>;
}
