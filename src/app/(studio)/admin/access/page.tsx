'use client';
import { useEffect, useState } from 'react';
import { accessText, time, useDesk, Wait, type Access } from '@/components/admin/desk';
import { useStudio } from '@/components/studio';
import { Heading } from '@/components/ui';
import { studioApi } from '@/lib/api';

interface Person extends Access { uid: string; name: string; email: string }
const LENGTHS: [string, string][] = [['7', '1 week'], ['30', '1 month'], ['60', '2 months'], ['other', 'Other number of days'], ['lifetime', 'Lifetime']];

function Give({ who, onDone }: { who: Person; onDone: () => void }) {
  const { toast, close } = useStudio();
  const [once] = useState(() => crypto.randomUUID()), [access, setAccess] = useState('all'), [length, setLength] = useState('30'), [other, setOther] = useState('14'), [mocks, setMocks] = useState('0'), [busy, setBusy] = useState(false), [problem, setProblem] = useState('');
  const send = async (e: React.FormEvent) => {
    e.preventDefault(); setBusy(true); setProblem('');
    try { const r = await studioApi<{ done: string }>('/api/admin/desk', { action: 'give', uid: who.uid, once, access, days: length === 'lifetime' ? 'lifetime' : Number(length === 'other' ? other : length), mocks: Number(mocks) || 0 }); toast(`${r.done}.`); close(); onDone(); }
    catch (x) { setProblem((x as Error).message); setBusy(false); }
  };
  return <form onSubmit={send}><p><b>{who.name}</b><br />{who.email}<br />Now: {accessText(who)}</p>
    <label className="form-label" htmlFor="give-what">What to give</label><select className="form-input" id="give-what" value={access} onChange={e => setAccess(e.target.value)}><option value="all">All Unlimited: practice, Leo and mocks</option><option value="practice">Practice Unlimited: practice and Leo</option><option value="none">Only mock credits</option></select>
    {access !== 'none' && <><label className="form-label" htmlFor="give-long">How long</label><select className="form-input" id="give-long" value={length} onChange={e => setLength(e.target.value)}>{LENGTHS.map(([v, n]) => <option key={v} value={v}>{n}</option>)}</select>
      {length === 'other' && <><label className="form-label" htmlFor="give-days">Days</label><input className="form-input" id="give-days" type="number" min={1} max={1095} required value={other} onChange={e => setOther(e.target.value)} /></>}
      <p className="instruction">{length === 'lifetime' ? 'It never ends. You can remove it later.' : 'Time is added after any package they already have.'}</p></>}
    {access !== 'all' && <><label className="form-label" htmlFor="give-mocks">Mock credits</label><input className="form-input" id="give-mocks" type="number" min={access === 'none' ? 1 : 0} max={100} required value={mocks} onChange={e => setMocks(e.target.value)} /></>}
    {problem && <div className="notice problem" role="alert"><span>{problem}</span></div>}
    <div className="modal-actions"><button type="button" className="button secondary" onClick={close}>Not now</button><button className="button" disabled={busy}>{busy ? 'Saving…' : 'Give access'}</button></div></form>;
}
function Remove({ who, onDone }: { who: Person; onDone: () => void }) {
  const { toast, close } = useStudio(), [once] = useState(() => crypto.randomUUID()), [busy, setBusy] = useState(false);
  const send = async () => { setBusy(true); try { toast(`${(await studioApi<{ done: string }>('/api/admin/desk', { action: 'remove', uid: who.uid, once })).done}.`); close(); onDone(); } catch (x) { toast((x as Error).message); setBusy(false); } };
  return <><p><b>{who.name}</b><br />{accessText(who)}</p><p>Their unlimited practice and mocks stop at once, also if they paid for them. Their credits stay.</p><div className="modal-actions"><button className="button secondary" onClick={close}>Keep it</button><button className="button" disabled={busy} onClick={() => void send()}>{busy ? 'Removing…' : 'Remove package'}</button></div></>;
}

export default function GiveAccess() {
  const { open } = useStudio(), [q, setQ] = useState(''), [list, setList] = useState<Person[] | null>(null), [busy, setBusy] = useState(false), [problem, setProblem] = useState('');
  const given = useDesk<{ list: { id: string; what: string; by: string; to: string; at: number }[] }>('given');
  const search = async (text: string) => { setBusy(true); setProblem(''); try { setList((await studioApi<{ list: Person[] }>(`/api/admin/desk?view=find&q=${encodeURIComponent(text)}`)).list); } catch (e) { setProblem((e as Error).message); } finally { setBusy(false); } };
  // Opened from a student's page: that student is shown at once.
  useEffect(() => { const uid = new URLSearchParams(location.search).get('uid'); if (uid) studioApi<Person>(`/api/admin/desk?view=student&uid=${encodeURIComponent(uid)}`).then(p => { setQ(p.email); setList([p]); }, e => setProblem((e as Error).message)); }, []);
  const after = () => { void search(q); void given.load(); };
  return <div className="page"><Heading title="Give access" text="Give a package to a student, or lifetime access to a lecturer or developer." />
    <form className="panel settings-card desk-find" onSubmit={e => { e.preventDefault(); void search(q); }}><label className="form-label" htmlFor="find">Email or name</label><div className="desk-line"><input className="form-input" id="find" type="search" minLength={3} required value={q} onChange={e => setQ(e.target.value)} /><button className="button" disabled={busy}>{busy ? 'Looking…' : 'Find'}</button></div>
      <p className="instruction">They need a SmartLabs account first. The account works on smartlabs.lk and here.</p></form>
    {problem && <div className="notice problem" role="alert"><span>{problem}</span></div>}
    {list && (list.length ? <div className="panel">{list.map(p => <article className="desk-row" key={p.uid}><div className="desk-main"><h3>{p.name}</h3><p>{p.email}</p><p>{accessText(p)}</p></div>
      <div className="row-actions">{(p.ai || p.mock) && !p.staff && <button className="button secondary small" onClick={() => open('Remove this package?', <Remove who={p} onDone={after} />)}>Remove package</button>}<button className="button small" onClick={() => open('Give access', <Give who={p} onDone={after} />)}>Give access</button></div></article>)}</div> : <div className="panel empty-state"><p>No account found. Check the spelling, or ask them to create an account first.</p></div>)}
    <div className="section-heading"><h2>Latest changes</h2></div>{!given.data ? <Wait error={given.error} load={given.load} /> : given.data.list.length ? <section className="panel settings-card"><ul className="admin-log">{given.data.list.map(l => <li key={l.id}><b>{l.to}</b> · {l.what} · by {l.by}<small>{time(l.at)}</small></li>)}</ul></section> : <div className="panel empty-state"><p>Nothing given from here yet.</p></div>}
  </div>;
}
