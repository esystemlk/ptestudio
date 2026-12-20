'use client';
import { useCallback, useEffect, useState } from 'react';
import { useStudio } from '@/components/studio';
import { Heading, Icon } from '@/components/ui';
import { api, MAIN_SITE } from '@/lib/api';

// Display only. smartlabs.lk sets and charges the real price: change these when its /credits and /mock-tests pages change.
const prices = [
  { name: 'AI practice credits', text: 'AI marking for your spoken and written answers.', icon: 'sparkles', path: '/credits', buy: 'Buy AI credits', rows: [['10 credits', 'Rs 1,500'], ['40 credits', 'Rs 3,500'], ['100 credits', 'Rs 6,000'], ['Unlimited for 40 days', 'Rs 15,000']] },
  { name: 'Mock test credits', text: 'One credit starts one full mock or writing test.', icon: 'mock', path: '/mock-tests', buy: 'Buy mock credits', rows: [['1 mock', 'Rs 5,000'], ['3 mocks', 'Rs 17,500'], ['5 mocks', 'Rs 27,500']] },
] as const;
interface Payment { orderId: string; course: string; amount: number; createdAtMs: number }

export default function Credits() {
  const { credits } = useStudio(), [ai, mock, ...older] = credits;
  const [list, setList] = useState<Payment[] | null>(null), [error, setError] = useState('');
  const load = useCallback(() => { setError(''); api<{ payments: Payment[] }>('/api/account/payments').then(r => setList(r.payments), e => setError(e.message)); }, []);
  useEffect(load, [load]);
  const ends = (ms: number | null) => (ms ? ` Plan ends ${new Date(ms).toLocaleDateString()}.` : '');
  return <div className="page"><Heading title="A clear view of your credits." text="The same balance you see on smartlabs.lk and in the mobile app." />
    <section className="panel wallet-banner"><div><span className="eyebrow">YOUR BALANCE</span><strong>{ai.unlimited ? 'Unlimited' : ai.paid} <span>AI credits</span></strong><p>{mock.unlimited ? 'Unlimited mock tests.' : `${mock.paid} mock test credit${mock.paid === 1 ? '' : 's'}.`}{ends(ai.expires ?? mock.expires)}</p></div><span className="wallet-art"><Icon name="sparkles" /></span></section>
    {older.length > 0 && <div className="credit-rows">{older.map(c => <section className="panel" key={c.id}><strong>{c.unlimited ? 'Unlimited' : c.paid}</strong><b>{c.label}</b>{ends(c.expires) && <p>{ends(c.expires)}</p>}</section>)}</div>}
    <div className="card-grid two">{prices.map((p, i) => <article className={`panel price-card ${i ? '' : 'featured'}`} key={p.name}><span className="skill-icon speaking"><Icon name={p.icon} /></span><h3>{p.name}</h3><p>{p.text}</p><dl className="price-list">{p.rows.map(([what, cost]) => <div key={what}><dt>{what}</dt><dd>{cost}</dd></div>)}</dl><a className={`button ${i ? 'secondary' : ''}`} href={MAIN_SITE + p.path} target="_blank" rel="noreferrer">{p.buy}</a></article>)}</div>
    <div className="notice"><Icon name="shield" />You pay on smartlabs.lk. Sign in there with this same account and your credits appear here once the payment is confirmed.</div>
    <div className="section-heading"><h2>Your payments</h2></div>
    {error ? <div className="notice problem" role="alert"><span>{error}</span><button className="button small" onClick={load}>Try again</button></div>
      : <div className="panel">{!list ? <p className="empty-state" role="status">Loading your payments…</p> : !list.length ? <p className="empty-state">No payments yet.</p>
        : list.map(p => <div className="resource-row" key={p.orderId}><span className="skill-icon writing"><Icon name="wallet" /></span><div><h3>{p.course}</h3><p>{p.createdAtMs ? `${new Date(p.createdAtMs).toLocaleDateString()} · ` : ''}Order {p.orderId}</p></div><strong className="amount">{p.amount ? p.amount.toLocaleString() : '–'}</strong></div>)}</div>}</div>;
}
