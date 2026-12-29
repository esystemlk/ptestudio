'use client';
import Link from 'next/link';
import { Empty, LiveMock, money, useDesk, Wait, type MockRow } from '@/components/admin/desk';
import { Heading } from '@/components/ui';

interface Home { live: MockRow[]; marking: number; stuck: number; finished: number; plans: number; money?: { today: Record<string, number>; month: Record<string, number> }; errors?: number }
export default function Today() {
  const { data: d, error, load } = useDesk<Home>('home', 20);
  return <div className="page"><Heading title="Today at PTE Studio" text="This page updates by itself." />
    {(!d || error) && <Wait error={error} load={load} />}
    {d && <><div className="desk-cards">{([['In a mock now', d.live.length, '/admin/mocks'], ['Being marked', d.marking + d.stuck, '/admin/mocks', d.stuck ? `${d.stuck} stopped` : ''], ['Mocks finished today', d.finished, '/admin/mocks'], ['Running packages', d.plans, '/admin/students'],
      ...(d.money ? [['PTE payments today', money(d.money.today), '/admin/payments', `Last 30 days: ${money(d.money.month)}`], ['Open errors', d.errors, '/admin/errors']] : [])] as [string, string | number, string, string?][])
      .map(([name, value, href, note]) => <Link className="panel desk-card" key={name} href={href}><span>{name}</span><strong>{value}</strong>{note && <small>{note}</small>}</Link>)}</div>
      <div className="section-heading"><h2>In a mock now</h2></div>{d.live.length ? <div className="panel">{d.live.map(m => <LiveMock key={m.id} m={m} now={d.now} />)}</div> : <Empty>Nobody is in a mock test right now.</Empty>}</>}
  </div>;
}
