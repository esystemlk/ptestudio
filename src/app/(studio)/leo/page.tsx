'use client';
import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { Fix, LeoPic } from '@/components/leo';
import { LeoChat } from '@/components/leo-chat';
import { useStudio } from '@/components/studio';
import { Heading } from '@/components/ui';
import { api } from '@/lib/api';
import type { LeoNote } from '@/lib/leo';
import { findTask } from '@/lib/tasks';

const HELP = [['He finds your mistakes', 'Grammar, vocabulary, spelling, structure and content, in your own words. He works with all 22 question types.'], ['He corrects and explains', 'You see the right version and the rule behind it, in simple English.'], ['He gives you exercises', 'Three short exercises about the mistakes you just made.'], ['He remembers', 'Your mistakes stay in a notebook, so he knows what you repeat.'], ['You can chat with him', 'Ask about English or PTE. Send a photo or a recording, and he checks if your answer fits the question.']];

export default function Leo() {
  const { plan, open, close, toast } = useStudio(), [tab, setTab] = useState<'chat' | 'notebook'>('chat');
  const [data, setData] = useState<{ notes: LeoNote[]; left: number } | null>(null), [error, setError] = useState(''), [kind, setKind] = useState('all');
  const load = useCallback(() => { setError(''); if (plan) api<{ notes: LeoNote[]; left: number }>('/api/leo').then(setData, e => setError(e.message)); }, [plan]);
  useEffect(load, [load]);
  const notes = data?.notes ?? [], count = (k: string) => notes.filter(n => n.kind === k).length;
  const kinds = [...new Set(notes.map(n => n.kind))].sort((a, b) => count(b) - count(a)), shown = kinds.includes(kind) ? kind : 'all';
  const clear = () => open('Empty your notebook?', <><p>Leo forgets the mistakes he has kept for you. This cannot be undone.</p><div className="modal-actions"><button className="button secondary" onClick={close}>Keep it</button><button className="button" onClick={() => { close(); api('/api/leo', { clear: true }).then(() => { setData(d => d && { ...d, notes: [] }); toast('Your notebook is empty.'); }, e => toast(e.message)); }}>Empty it</button></div></>);

  return <div className={`page ${plan && tab === 'chat' ? 'leo-page' : ''}`}><Heading title="Leo, your English coach" text="Ask him anything about English or PTE. He knows your scores and your mistakes.">{plan && <div className="segmented" role="group" aria-label="Leo">{(['chat', 'notebook'] as const).map(t => <button key={t} className={tab === t ? 'active' : ''} aria-pressed={tab === t} onClick={() => { setTab(t); if (t === 'notebook') load(); }}>{t === 'chat' ? 'Chat' : 'Mistake notebook'}</button>)}</div>}</Heading>
    {plan && <div hidden={tab !== 'chat'}><LeoChat /></div>}
    {(!plan || tab === 'notebook') && <>
    <section className="leo-card leo-top"><div className="leo-says"><LeoPic /><div><b>Hello, I’m Leo.</b>
      <p>{!plan ? 'I’m part of every package. On free training I still give you a tip for each question.' : !data ? 'Let me open your notebook.' : kinds.length ? `${kinds[0][0].toUpperCase()}${kinds[0].slice(1)} is what I correct most for you. Let’s work on it.` : 'Check any answer, then press “Show my mistakes”. Everything I correct is kept here.'}</p>
      <Link className="button small" href={plan ? '/practice' : '/credits'}>{plan ? 'Practise now' : 'See packages'}</Link></div></div></section>
    {(!plan || (data && !notes.length)) && <div className="guide-grid">{HELP.map(([t, x]) => <article className="panel" key={t}><h3>{t}</h3><p>{x}</p></article>)}</div>}
    {error && <div className="notice problem" role="alert"><span>{error}</span><button className="button small" onClick={load}>Try again</button></div>}
    {notes.length > 0 && <><div className="section-heading"><h2>Your mistake notebook</h2><button className="text-button" onClick={clear}>Empty notebook</button></div>
      <div className="view-toolbar"><div className="segmented" role="group" aria-label="Filter mistakes">{['all', ...kinds].map(k => <button key={k} className={shown === k ? 'active' : ''} aria-pressed={shown === k} onClick={() => setKind(k)}>{k === 'all' ? 'All' : k[0].toUpperCase() + k.slice(1)} ({k === 'all' ? notes.length : count(k)})</button>)}</div></div>
      <ul className="panel leo-review leo-notes">{notes.filter(n => shown === 'all' || n.kind === shown).map(n => <Fix key={`${n.at}${n.wrong}${n.right}`} {...n} why={`${n.why} ${findTask(n.task) ? `· ${findTask(n.task)!.name}, ${new Date(n.at).toLocaleDateString()}` : ''}`} />)}</ul>
      <p className="instruction">Leo keeps your latest 60 mistakes. {data!.left} reviews left today.</p></>}</>}</div>;
}
