'use client';
import { useState } from 'react';
import Link from 'next/link';
import { MAIN_SITE } from '@/lib/api';
import * as feedback from '@/lib/feedback';
import type { FullExam, FullMeta, Scores } from '@/lib/mock';
import { findTask, sections } from '@/lib/tasks';
import { FeedbackPanel, Words } from '../practice/feedback';
import { useStudio } from '../studio';
import { Icon } from '../ui';
import { Ask, Ic, Layer } from './exam/parts';
import { Results } from './exam/results';

const fill = (v: number) => Math.max(0, Math.min(100, ((v - 10) / 80) * 100)); // PTE runs from 10 to 90

export const Ring = ({ value }: { value: number }) => <div className="score-ring" style={{ background: `conic-gradient(var(--blue) 0 ${fill(value)}%,#edf0f8 0)` }}><div><strong>{value}</strong><small>out of 90</small></div></div>;
export const Bar = ({ name, value, children }: { name: string; value: number; children: React.ReactNode }) => <div><div className="row-between"><strong>{name}</strong><span>{children}</span></div><div className="tiny-progress"><i style={{ width: `${value}%` }} /></div></div>;
export const SkillCards = ({ scores, target, note }: { scores: Partial<Scores>; target: number; note: string }) => <div className="skills-grid">{sections.map(s => { const v = scores[s.id]; return <Link className={`skill-card ${s.id}`} href="/practice" key={s.id}><span className={`skill-icon ${s.id}`}><Icon name={s.icon} /></span>
  <strong>{s.name}<span>{v ?? '–'}</span></strong><small>{v === undefined ? 'No score yet' : note}</small><div className="tiny-progress"><i style={{ width: `${v === undefined ? 0 : fill(v)}%` }} /></div><div className="skill-foot"><span>{v === undefined ? 'Start practising' : v >= target ? 'Target reached' : `${target - v} points to go`}</span><span>Target {target}</span></div></Link>; })}</div>;

/** Marking of one answer, from the same replies practice uses. */
export function Marking({ type, detail }: { type: string; detail: unknown }) {
  const d = detail as { skipped?: boolean; analysis?: unknown } | undefined;
  if (!d || d.skipped) return null;
  if (type === 'write-from-dictation') return Array.isArray(d.analysis) ? <Words list={d.analysis} /> : null;
  if (type === 'write-essay') return <FeedbackPanel f={feedback.essay(d)} />;
  if (type === 'swt' || type === 'summarize-spoken-text') return <FeedbackPanel f={feedback.summary(d, type === 'swt' ? 1 : 2)} />;
  return findTask(type)?.section === 'speaking' ? <FeedbackPanel f={feedback.speaking(d)} /> : null;
}

export function Report({ exam, meta, busy, problem, onRemark }: { exam: FullExam; meta: FullMeta; busy: boolean; problem: React.ReactNode; onRemark: (part: 'essay' | 'all') => void }) {
  const { toast } = useStudio(), [ask, setAsk] = useState<'' | 'essay' | 'all'>('');
  const copy = async () => { const url = `${MAIN_SITE}/mock/full-${exam.mock}?attemptId=${exam.id}`; try { await navigator.clipboard.writeText(url); toast('Link copied. Your lecturer signs in on smartlabs.lk to open it and add notes.'); } catch { prompt('Copy this link for your lecturer:', url); } };
  return <><Results title={`PTE Academic Full Mock Test ${exam.mock}`} when={meta.history.find(h => h.id === exam.id)?.createdAt} scores={exam.results!} rows={exam.review ?? []} tasks={meta.tasks} parts={meta.parts} home="/mocks" practise={t => `/practice/${findTask(t)?.id ?? ''}`} problem={problem}
    actions={<><button className="txtbtn" onClick={() => print()}>Print</button><button className="txtbtn" onClick={() => void copy()}>Copy link for my lecturer</button><button className="txtbtn" disabled={busy} onClick={() => setAsk('essay')}>Mark my essay again</button><button className="txtbtn" disabled={busy} onClick={() => setAsk('all')}>Mark the whole test again</button></>}
    feedback={r => r.lecturerNote && <div className="tip"><Ic n="edit" /><div><h3>Your lecturer</h3><p className="pre">{r.lecturerNote}</p></div></div>} />
    {ask && <Layer cls="only"><Ask icon="info" title="Mark again?" no="Cancel" yes="Mark again" onNo={() => setAsk('')} onYes={() => { setAsk(''); onRemark(ask); }}>{ask === 'essay' ? 'Your essay' : 'Your whole test'} will be marked again with the latest rules. You can do this once. It is free and takes a few minutes.</Ask></Layer>}</>;
}
