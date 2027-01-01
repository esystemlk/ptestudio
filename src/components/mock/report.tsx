'use client';
import { useState } from 'react';
import Link from 'next/link';
import { MAIN_SITE } from '@/lib/api';
import * as feedback from '@/lib/feedback';
import { answerText, askedText, rightText, type FullExam, type FullMeta, type Reviewed, type Scores } from '@/lib/mock';
import { findTask, sections } from '@/lib/tasks';
import { FeedbackPanel, Words } from '../practice/feedback';
import { useStudio } from '../studio';
import { Icon, Says } from '../ui';

/** The same groups the smartlabs.lk report uses. */
const PROFILE: Record<string, string[]> = {
  'Open response speaking & writing': ['describe-image', 'retell-lecture', 'summarize-group-discussion', 'respond-to-situation', 'swt', 'write-essay', 'summarize-spoken-text'],
  'Reproducing spoken & written language': ['read-aloud', 'repeat-sentence', 'write-from-dictation'],
  'Extended writing': ['swt', 'write-essay', 'summarize-spoken-text'], 'Short writing': ['write-from-dictation'],
  'Extended speaking': ['describe-image', 'retell-lecture', 'summarize-group-discussion', 'respond-to-situation'], 'Short speaking': ['read-aloud', 'repeat-sentence'],
  'Multiple skills comprehension': ['repeat-sentence', 'retell-lecture', 'summarize-group-discussion', 'swt', 'summarize-spoken-text', 'highlight-correct-summary', 'highlight-incorrect-words', 'write-from-dictation'],
  'Single skill comprehension': ['answer-short-question', 'respond-to-situation', 'rw-fill-blanks', 'mcq-multiple', 'reorder-paragraphs', 'fill-blanks', 'reading-mcq-single', 'listening-mcq-multiple', 'listening-fill-blanks', 'listening-mcq-single', 'select-missing-word'],
};
const mean = (n: number[]) => (n.length ? n.reduce((a, b) => a + b, 0) / n.length : 0);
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
  const { target, toast, open, close } = useStudio();
  const [part, setPart] = useState(-1), [weak, setWeak] = useState(false);
  const rows = exam.review ?? [], results = exam.results!;
  const types = meta.tasks.map(t => { const mine = rows.filter(r => r.type === t.type); return { ...t, rows: mine, percent: mean(mine.map(r => r.score.percent)) }; }).filter(t => t.rows.length);
  const focus = [...types].sort((a, b) => a.percent - b.percent).slice(0, 3);
  const shown = types.flatMap(t => t.rows.filter(r => (part < 0 || r.part === part) && (!weak || r.score.percent < 65)).map(r => ({ r, label: t.label })));
  const copy = async () => { const url = `${MAIN_SITE}/mock/full-${exam.mock}?attemptId=${exam.id}`; try { await navigator.clipboard.writeText(url); toast('Link copied. Your lecturer signs in on smartlabs.lk to open it and add notes.'); } catch { prompt('Copy this link for your lecturer:', url); } };
  const remark = (p: 'essay' | 'all') => open('Mark again?', <><p>{p === 'essay' ? 'Your essay' : 'Your whole test'} will be marked again with the latest rules. You can do this once. It is free and takes a few minutes.</p><div className="modal-actions"><button className="button secondary" onClick={close}>Cancel</button><button className="button" onClick={() => { close(); onRemark(p); }}>Mark again</button></div></>);

  return <div className="page mock-report"><Link className="back-button" href="/mocks"><Icon name="back" />Mock tests</Link>{problem}
    <div className="page-heading"><div><h1>Your mock test report</h1><p>PTE Academic · Mock 0{exam.mock} · {rows.length} answers marked</p></div><div className="right-actions"><button className="button secondary small" onClick={() => print()}>Print</button><button className="button small" onClick={() => void copy()}>Copy link for my lecturer</button></div></div>
    <Says pic="pip/finished" title="You finished the whole test.">Take a break first.{focus[0] && ` Then practise ${focus[0].label}. It needs the most work.`}</Says>
    <div className="progress-summary"><section className="panel score-overview"><h3>Overall score</h3><Ring value={results.overall} /><p>{results.overall >= target ? `Target ${target} reached` : `Target ${target} · ${target - results.overall} points to your goal`}</p></section>
      <section className="panel trend-panel"><h3>Work on these three first</h3>{focus.map(t => <div className="focus-row" key={t.type}><div><b>{t.label}</b><small>{Math.round(t.percent)}% of the marks</small></div><Link className="button small secondary" href={`/practice/${findTask(t.type)?.id ?? ''}`}>Practise</Link></div>)}</section></div>
    <SkillCards scores={results} target={target} note="Practice estimate" />
    <details className="panel mock-part"><summary><b>Skills profile</b><span>How you use English across the test</span></summary><div className="score-rows">{Object.entries(PROFILE).map(([name, ids]) => { const v = mean(types.filter(t => ids.includes(t.type)).map(t => t.percent)); return <Bar key={name} name={name} value={v}>{v >= 80 ? 'Strong' : v >= 55 ? 'Developing' : 'Focus area'}</Bar>; })}</div></details>
    <details className="panel mock-part"><summary><b>By question type</b><span>{types.length} types</span></summary><div className="score-rows">{types.map(t => <Bar key={t.type} name={t.label} value={t.percent}>{Math.round(t.percent)}%</Bar>)}</div></details>

    <div className="section-heading"><h2>Your answers</h2></div>
    <div className="view-toolbar"><div className="segmented" role="group" aria-label="Filter answers">{['All', ...meta.parts.map(p => p.label)].map((p, i) => <button key={p} className={part === i - 1 ? 'active' : ''} aria-pressed={part === i - 1} onClick={() => setPart(i - 1)}>{p}</button>)}</div><label className="model-choice"><input type="checkbox" checked={weak} onChange={e => setWeak(e.target.checked)} /> Only under 65%</label></div>
    <div className="panel">{shown.map(x => <Row key={x.r.index} {...x} />)}{!shown.length && <div className="empty-state"><h3>Nothing under 65% here</h3></div>}</div>
    <div className="notice"><Icon name="help" />These are SmartLabs practice estimates, not official Pearson scores.</div>
    <div className="quick"><button className="button secondary small" disabled={busy} onClick={() => remark('essay')}>Mark my essay again</button><button className="button secondary small" disabled={busy} onClick={() => remark('all')}>Mark the whole test again</button></div></div>;
}

/** Filled only when opened: a full report has over 60 answers with audio and feedback. */
function Row({ r, label }: { r: Reviewed; label: string }) {
  const [on, setOn] = useState(false), said = answerText(r), right = rightText(r.source), asked = askedText(r.source);
  return <details className="mock-row" onToggle={e => setOn(e.currentTarget.open)}><summary><small>Q{r.index + 1}</small><b>{label}</b><strong className={r.score.percent < 65 ? 'wrong' : 'right'}>{Math.round(r.score.percent)}%</strong></summary>{on && <div>
    {/* eslint-disable-next-line @next/next/no-img-element */}
    {r.imageUrl && <img className="question-image" src={r.imageUrl} alt="The image in this question" />}{r.referenceAudioUrl && <audio controls preload="none" src={r.referenceAudioUrl} aria-label="The recording" />}
    {asked && <><h4>Question</h4><p className="note-text">{asked}</p></>}
    <h4>Your answer</h4>{r.audioUrl && <audio controls preload="none" src={r.audioUrl} aria-label="Your spoken answer" />}{said ? <p className="note-text">{said}</p> : !r.audioUrl && <p>No answer.</p>}
    {right && <><h4>Right answer or example</h4><p className="note-text">{right}</p></>}
    <Marking type={r.type} detail={r.score.detail} />{r.lecturerNote && <div className="notice"><Icon name="pen" /><span><b>Your lecturer:</b> {r.lecturerNote}</span></div>}</div>}</details>;
}
