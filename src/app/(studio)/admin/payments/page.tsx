'use client';
import { useState } from 'react';
import Link from 'next/link';
import { Empty, Find, has, money, time, useDesk, Wait } from '@/components/admin/desk';
import { Heading } from '@/components/ui';
import { DAY, today, totals, type Payment } from '@/lib/desk';

const PERIODS: [string, string][] = [['1', 'Today'], ['7', '7 days'], ['30', '30 days'], ['', 'All time']];
const NOTE: Record<string, string> = { chargedback: 'Money taken back by the bank', amount_mismatch: 'Wrong amount paid, check in PayHere' };
export default function Payments() {
  const { data, error, load } = useDesk<{ list: Payment[] }>('payments', 60), [days, setDays] = useState('30'), [all, setAll] = useState(false), [q, setQ] = useState('');
  const from = !data || !days ? 0 : days === '1' ? today(data.now) : data.now - Number(days) * DAY;
  const list = data?.list.filter(p => p.at >= from && (all || p.pte) && has(`${p.name} ${p.what}`, q));
  return <div className="page"><Heading title="Payments" text="Payments received through PayHere." />
    {!list || error ? <Wait error={error} load={load} /> : <><div className="view-toolbar"><div className="segmented" role="group" aria-label="Period">{PERIODS.map(([id, name]) => <button key={id} className={days === id ? 'active' : ''} aria-pressed={days === id} onClick={() => setDays(id)}>{name}</button>)}</div><Find label="Search payments…" value={q} onChange={setQ} />
      <label className="model-choice"><input type="checkbox" checked={all} onChange={e => setAll(e.target.checked)} /> Also show IELTS and other payments</label></div>
      <div className="desk-cards"><div className="panel desk-card"><span>Received</span><strong>{money(totals(list))}</strong></div><div className="panel desk-card"><span>Payments</span><strong>{list.filter(p => p.status === 'success').length}</strong></div></div>
      {list.length ? <div className="panel">{list.map(p => <article className="desk-row" key={p.id}><div className="desk-main"><h3><Link href={`/admin/students/${p.uid}`}>{p.name}</Link></h3><p>{p.what} · {time(p.at)}</p>{NOTE[p.status] && <p className="desk-warn">{NOTE[p.status]}</p>}</div><strong>{money({ [p.currency]: p.amount })}</strong></article>)}</div> : <Empty>No payments in this period.</Empty>}</>}
  </div>;
}
