'use client';
import { useCallback, useEffect, useState } from 'react';
import { useStudio } from '@/components/studio';
import { isLifetime } from '@/lib/desk';
import { Heading, Icon } from '@/components/ui';
import { api, MAIN_SITE } from '@/lib/api';

// Prices and checkout come from smartlabs.lk (src/lib/pte-plans.ts there). The student goes straight from here to
// PayHere and back. Only if the server says it is not `direct` do they pass through smartlabs.lk/pay.
interface Plan { id: string; group: 'practice' | 'all'; name: string; length: string; usd: number; firstUsd?: number; mocks: number | 'unlimited' }
interface Row { id: string; label: string; usd: number }
interface Prices { plans: Plan[]; ai: Row[]; mocks: Row[]; firstOffer: boolean }
const groups = [
  { id: 'practice', title: 'Practice Unlimited', text: 'Practise every PTE part as much as you like, with AI scoring.' },
  { id: 'all', title: 'All Unlimited', text: 'Everything in Practice Unlimited, plus as many mock tests as you want.' },
] as const;
const mocksOf = (p: Plan) => p.mocks === 'unlimited' ? 'Unlimited mock tests' : p.mocks ? `${p.mocks} full mock test${p.mocks === 1 ? '' : 's'} of your choice` : '';
interface Payment { orderId: string; course: string; amount: number; currency?: string; createdAtMs: number }

export default function Credits() {
  const { credits } = useStudio(), [ai, mock, ...older] = credits;
  const [prices, setPrices] = useState<Prices | null>(null), [noPrices, setNoPrices] = useState('');
  const [list, setList] = useState<Payment[] | null>(null), [error, setError] = useState('');
  const load = useCallback(() => { setError(''); api<{ payments: Payment[] }>('/api/account/payments').then(r => setList(r.payments), e => setError(e.message)); }, []);
  const loadPrices = useCallback(() => { setNoPrices(''); api<Prices>('/api/pte-plans').then(setPrices, e => setNoPrices(e.message)); }, []);
  useEffect(load, [load]);
  useEffect(loadPrices, [loadPrices]);
  const [busy, setBusy] = useState(''), [problem, setProblem] = useState(''), [back, setBack] = useState('');
  useEffect(() => { setBack(new URLSearchParams(location.search).get('payment') ?? ''); }, []);
  // The browser's Back button can bring this page back exactly as it was left.
  useEffect(() => { const free = () => setBusy(''); addEventListener('pageshow', free); return () => removeEventListener('pageshow', free); }, []);
  const buy = async (id: string, path: string, body: object) => {
    setBusy(id); setProblem('');
    try {
      const { params, direct } = await api<{ params: Record<string, string>; direct?: boolean }>(path, { ...body, site: 'pte-studio' });
      if (!direct) { location.assign(`${MAIN_SITE}/pay#${new URLSearchParams(params)}`); return; }
      const form = Object.assign(document.createElement('form'), { method: 'post', action: 'https://www.payhere.lk/pay/checkout' });
      for (const [name, value] of Object.entries(params)) form.append(Object.assign(document.createElement('input'), { type: 'hidden', name, value }));
      document.body.append(form);
      form.submit();
    } catch (e) { setProblem((e as Error).message); setBusy(''); }
  };
  const ends = (ms: number | null) => (isLifetime(ms) ? ' Yours for life.' : ms ? ` Plan ends ${new Date(ms).toLocaleDateString()}.` : '');
  return <div className="page"><Heading title="Credits and packages" text="Choose a package, or use the credits you already have." />
    <section className="panel wallet-banner"><div><span className="eyebrow">YOUR BALANCE</span><strong>{ai.unlimited ? 'Unlimited' : ai.paid} <span>AI credits</span></strong><p>{mock.unlimited ? 'Unlimited mock tests.' : `${mock.paid} mock test credit${mock.paid === 1 ? '' : 's'}.`}{ends(ai.expires ?? mock.expires)}</p></div><span className="wallet-art"><Icon name="sparkles" /></span></section>
    {older.length > 0 && <div className="credit-rows">{older.map(c => <section className="panel" key={c.id}><strong>{c.unlimited ? 'Unlimited' : c.paid}</strong><b>{c.label}</b>{ends(c.expires) && <p>{ends(c.expires)}</p>}</section>)}</div>}
    {back === 'success' && <div className="notice" role="status"><Icon name="check" />Thank you. Your package appears above as soon as PayHere confirms the payment, usually within a minute.</div>}
    {back === 'cancelled' && <div className="notice" role="status">The payment was cancelled. You were not charged.</div>}
    {problem && <div className="notice problem" role="alert">{problem}</div>}
    {noPrices ? <div className="notice problem" role="alert"><span>{noPrices}</span><button className="button small" onClick={loadPrices}>Try again</button></div>
      : !prices ? <p className="empty-state" role="status">Loading the packages…</p> : <>
        {groups.map(g => <section className="plan-group" key={g.id}><h2>{g.title}</h2><p>{g.text}</p><div className="plan-grid">{prices.plans.filter(p => p.group === g.id).map(p => {
          const first = prices.firstOffer && !!p.firstUsd, mocks = mocksOf(p);
          return <article className={`plan-card ${g.id === 'all' ? 'all' : first ? 'first' : ''}`} key={p.id}><h3>{p.length}</h3>
            <p className="plan-price"><strong>${first ? p.firstUsd : p.usd}</strong>{first && <s><span className="sr-only">Normal price </span>${p.usd}</s>}</p>
            {first && <p className="plan-offer">First purchase price, one time for new accounts.</p>}
            <ul><li><Icon name="check" />Unlimited practice in all PTE parts</li><li><Icon name="check" />Unlimited AI scores and feedback</li><li><Icon name="check" />Leo, your English coach, and saved results</li>{mocks ? <li><Icon name="check" />{mocks}</li> : <li className="off">Mock tests not included</li>}</ul>
            <button className="button" disabled={!!busy} onClick={() => void buy(p.id, '/api/pte-plans', { planId: p.id })} aria-label={`Buy ${p.name}`}>{busy === p.id ? 'Opening payment…' : `Get ${p.length}`}</button></article>;
        })}</div></section>)}
        <section className="plan-try"><h2>Only want to test the platform?</h2><p>Buy a few credits. They do not expire. Leo&apos;s full reviews and saved results come with a package.</p>
          <div className="card-grid two">{[{ title: 'AI credits', text: 'One credit scores one answer.', path: '/api/universal-credits/create-payment', rows: prices.ai }, { title: 'Mock test credits', text: 'One credit starts one mock test.', path: '/api/mock-credits/create-payment', rows: prices.mocks }].map(t => <div key={t.title}><h3>{t.title}</h3><p>{t.text}</p><dl className="price-list">{t.rows.map(r => <div key={r.id}><dt>{r.label}</dt><dd><button className="text-button" disabled={!!busy} onClick={() => void buy(r.id, t.path, { packageId: r.id, currency: 'USD' })} aria-label={`Buy ${r.label} for $${r.usd}`}>{busy === r.id ? 'Opening…' : `Buy $${r.usd}`}</button></dd></div>)}</dl></div>)}</div></section></>}
    <div className="notice"><Icon name="shield" />You pay in US dollars on PayHere&apos;s secure page. New time is added after your current package ends, and packages do not renew by themselves. Your credits and packages also work on smartlabs.lk.</div>
    <div className="section-heading"><h2>Your payments</h2></div>
    {error ? <div className="notice problem" role="alert"><span>{error}</span><button className="button small" onClick={load}>Try again</button></div>
      : <div className="panel">{!list ? <p className="empty-state" role="status">Loading your payments…</p> : !list.length ? <p className="empty-state">No payments yet.</p>
        : list.map(p => <div className="resource-row" key={p.orderId}><span className="skill-icon writing"><Icon name="wallet" /></span><div><h3>{p.course}</h3><p>{p.createdAtMs ? `${new Date(p.createdAtMs).toLocaleDateString()} · ` : ''}Order {p.orderId}</p></div><strong className="amount">{p.amount ? `${p.currency === 'USD' ? '$' : 'Rs '}${p.amount.toLocaleString()}` : '–'}</strong></div>)}</div>}</div>;
}
