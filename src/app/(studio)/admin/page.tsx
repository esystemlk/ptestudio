'use client';
import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useStudio } from '@/components/studio';
import { Heading, Icon } from '@/components/ui';
import { studioApi } from '@/lib/api';
import type { Status } from '@/lib/bank';
import { sections, tasks } from '@/lib/tasks';

interface Key { id: string; name: string; end: string; createdAt: number; lastUsed?: number; uploads: number }
interface Info { admin: boolean; keys: Key[]; log: { id: string; who: string; what: string; added: number; at: number }[] }
const when = (n: number) => new Date(n).toLocaleString(undefined, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });

function NewKey({ onMade }: { onMade: () => void }) {
  const { toast } = useStudio(), [name, setName] = useState(''), [key, setKey] = useState(''), [busy, setBusy] = useState(false);
  const make = async (e: React.FormEvent) => { e.preventDefault(); setBusy(true); try { setKey((await studioApi<{ key: string }>('/api/admin/keys', { name })).key); onMade(); } catch (x) { toast((x as Error).message); } finally { setBusy(false); } };
  const save = `data:text/plain;charset=utf-8,${encodeURIComponent(key)}`;
  if (key) return <><p>This is the only time you can see this key. Save it as a file on your PC. Do not paste it into a chat or an email.</p><input className="form-input" readOnly aria-label="Your new upload key" value={key} onFocus={e => e.target.select()} /><div className="modal-actions"><button className="button secondary" onClick={() => navigator.clipboard.writeText(key).then(() => toast('Key copied.'), () => toast('Select the key and copy it.'))}>Copy</button><a className="button" href={save} download="pte-upload-key.txt">Save as file</a></div></>;
  return <form onSubmit={make}><p>The key can only add drafts, recordings and images. It cannot publish, delete, or see students or payments.</p><label className="form-label" htmlFor="key-name">Name, for example “Claude on office PC”</label><input className="form-input" id="key-name" maxLength={40} required value={name} onChange={e => setName(e.target.value)} /><div className="modal-actions"><button className="button" disabled={busy}>{busy ? 'Creating…' : 'Create key'}</button></div></form>;
}

export default function Admin() {
  const { open, close, toast } = useStudio();
  const [counts, setCounts] = useState<Record<string, Record<Status, number>> | null>(null), [info, setInfo] = useState<Info | null>(null), [error, setError] = useState('');
  const loadKeys = useCallback(() => studioApi<Info>('/api/admin/keys').then(setInfo, e => setError(e.message)), []);
  const load = useCallback(() => { setError(''); studioApi<{ counts: typeof counts }>('/api/admin/questions').then(r => setCounts(r.counts), e => setError(e.message)); void loadKeys(); }, [loadKeys]);
  useEffect(load, [load]);
  const cancel = (k: Key) => open(`Cancel “${k.name}”?`, <><p>Uploads with this key stop working at once. Questions it already added stay.</p><div className="modal-actions"><button className="button secondary" onClick={close}>Keep it</button><button className="button" onClick={() => { close(); studioApi(`/api/admin/keys?id=${k.id}`, undefined, 'DELETE').then(() => { toast('Key cancelled.'); void loadKeys(); }, e => toast(e.message)); }}>Cancel key</button></div></>);
  return <div className="page"><Heading title="Question admin" text="Add questions, check drafts, and choose what students see." />
    {error && <div className="notice problem" role="alert"><span>{error}</span><button className="button small" onClick={load}>Try again</button></div>}
    <div className="notice"><Icon name="shield" />Published questions show in the Studio, on smartlabs.lk and in the mobile app. Mock test questions are locked.</div>
    <div className="admin-types">{sections.map(s => <section className={`panel ${s.id}`} key={s.id}><h2>{s.name}</h2>{tasks.filter(t => t.section === s.id).map(t => { const c = counts?.[t.id]; return <Link className="admin-type" key={t.id} href={`/admin/${t.id}`}><strong>{t.name}</strong><span>{c ? `${c.live} live` : '…'}</span>{!!c?.hidden && <span>{c.hidden} hidden</span>}{!!c?.draft && <span className="draft-count">{c.draft} draft{c.draft === 1 ? '' : 's'}</span>}</Link>; })}</section>)}</div>
    {info?.admin && <section className="panel settings-card admin-block"><div className="row-between"><h2>Upload keys</h2><button className="button small" onClick={() => open('New upload key', <NewKey onMade={() => void loadKeys()} />)}>Create upload key</button></div>
      {info.keys.length ? info.keys.map(k => <div className="resource-row wrap" key={k.id}><div><h3>{k.name} · ends in {k.end}</h3><p>Created {when(k.createdAt)} · {k.lastUsed ? `last used ${when(k.lastUsed)} · ${k.uploads} upload${k.uploads === 1 ? '' : 's'}` : 'not used yet'}</p></div><button className="button secondary small" onClick={() => cancel(k)}>Cancel key</button></div>) : <p className="instruction">A key lets a tool such as Claude add drafts for you. You have none.</p>}</section>}
    {!!info?.log.length && <section className="panel settings-card admin-block"><h2>Latest changes</h2><ul className="admin-log">{info.log.map(l => <li key={l.id}><b>{l.what}</b> · {l.added} · {l.who}<small>{when(l.at)}</small></li>)}</ul></section>}
  </div>;
}
