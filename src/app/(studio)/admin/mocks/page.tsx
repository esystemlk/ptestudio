'use client';
import { useState } from 'react';
import { DoneMock, Empty, Find, has, LiveMock, useDesk, Wait, type MockRow } from '@/components/admin/desk';
import { Heading } from '@/components/ui';

type List = { list: MockRow[] };
function Live() {
  const { data, error, load } = useDesk<List>('live', 15);
  if (!data) return <Wait error={error} load={load} />;
  return <>{error && <Wait error={error} load={load} />}{([['live', 'In the test now'], ['marking', 'Being marked'], ['left', 'Not finished']] as const).map(([id, name]) => {
    const list = data.list.filter(m => m.state === id || (id === 'marking' && m.state === 'stuck'));
    return <section key={id}><div className="section-heading"><h2>{name} ({list.length})</h2></div>{list.length ? <div className="panel">{list.map(m => <LiveMock key={m.id} m={m} now={data.now} />)}</div> : <Empty>{id === 'live' ? 'Nobody is in a mock test right now.' : 'None.'}</Empty>}</section>;
  })}</>;
}
function Results() {
  const { data, error, load } = useDesk<List>('results'), [q, setQ] = useState(''), [mock, setMock] = useState('');
  if (!data) return <Wait error={error} load={load} />;
  const list = data.list.filter(m => (!mock || m.mock === mock) && has(m.name, q));
  return <><div className="view-toolbar"><div className="segmented" role="group" aria-label="Mock test">{[['', 'All'], ['1', 'Mock 1'], ['2', 'Mock 2'], ['3', 'Mock 3']].map(([id, name]) => <button key={id} className={mock === id ? 'active' : ''} aria-pressed={mock === id} onClick={() => setMock(id)}>{name}</button>)}</div><Find label="Search by name…" value={q} onChange={setQ} /></div>
    {list.length ? <div className="panel">{list.map(m => <DoneMock key={m.id} m={m} />)}</div> : <Empty>No finished mock tests here.</Empty>}</>;
}
export default function Mocks() {
  const [tab, setTab] = useState<'live' | 'done'>('live');
  return <div className="page"><Heading title="Mock tests" text="Follow the tests now running, and read every finished report." />
    <div className="view-toolbar"><div className="segmented" role="group" aria-label="Show">{([['live', 'Live progress'], ['done', 'Results']] as const).map(([id, name]) => <button key={id} className={tab === id ? 'active' : ''} aria-pressed={tab === id} onClick={() => setTab(id)}>{name}</button>)}</div></div>
    {tab === 'live' ? <Live /> : <Results />}</div>;
}
