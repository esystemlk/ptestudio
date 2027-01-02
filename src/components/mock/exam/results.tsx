'use client';
import { useState } from 'react';
import { Dialog, Frame, Ic, Thumb, type IconName } from './parts';
import { Advice, Own, ScoreDetails } from './marking';
import { Filled, Paras, TODO } from './question';
import { byType, fullMarks, GAP, KIND, level, points, SKILLS, SPOKEN, statusOf, TYPED, type ExamPart, type ExamTask, type ReviewRow, type Status } from './rules';

type Skill = keyof typeof SKILLS;
type TypeLine = ReturnType<typeof byType>[number];
const NAMES: Record<Skill, [string, IconName]> = { speaking: ['Speaking', 'mic'], writing: ['Writing', 'edit'], reading: ['Reading', 'book'], listening: ['Listening', 'ear'] };
const STATUS: Record<Status, [IconName, string]> = { correct: ['check', 'Correct'], incorrect: ['xc', 'Incorrect'], skipped: ['minus', 'Skipped'], ai: ['dots', 'AI scored'] };
/** How a student uses English across the test. Both websites showed the same groups before. */
const PROFILE: [string, string[]][] = [
  ['Open response speaking and writing', ['describe-image', 'retell-lecture', 'summarize-group-discussion', 'respond-to-situation', 'swt', 'write-essay', 'summarize-spoken-text']],
  ['Reproducing spoken and written language', ['read-aloud', 'repeat-sentence', 'write-from-dictation']],
  ['Extended writing', ['swt', 'write-essay', 'summarize-spoken-text']], ['Short writing', ['write-from-dictation']],
  ['Extended speaking', ['describe-image', 'retell-lecture', 'summarize-group-discussion', 'respond-to-situation']], ['Short speaking', ['read-aloud', 'repeat-sentence']],
  ['Multiple skills comprehension', ['repeat-sentence', 'retell-lecture', 'summarize-group-discussion', 'swt', 'summarize-spoken-text', 'highlight-correct-summary', 'highlight-incorrect-words', 'write-from-dictation']],
  ['Single skill comprehension', ['answer-short-question', 'respond-to-situation', 'rw-fill-blanks', 'mcq-multiple', 'reorder-paragraphs', 'fill-blanks', 'reading-mcq-single', 'listening-mcq-multiple', 'listening-fill-blanks', 'listening-mcq-single', 'select-missing-word']],
];
const tone = (p: number) => (p >= 75 ? 'ok' : p >= 50 ? 'mid' : '');
const ring = (value: number) => ({ '--p': value }) as React.CSSProperties;
const Card = ({ icon, title, sub, children }: { icon: IconName; title: string; sub: string; children: React.ReactNode }) => <section className="ac"><header><span className="ic"><Ic n={icon} /></span><div><h4>{title}</h4><small>{sub}</small></div></header>{children}</section>;

interface Props {
  title: string; when?: number; scores: Record<Skill | 'overall', number>; rows: ReviewRow[]; tasks: ExamTask[]; parts: ExamPart[]; home: string; practise: (type: string) => string;
  /** Print, share and mark-again buttons of the website, and its feedback for one answer. */
  actions?: React.ReactNode; problem?: React.ReactNode; feedback: (r: ReviewRow) => React.ReactNode;
}
export function Results({ title, when, scores, rows, tasks, parts, home, practise, actions, problem, feedback }: Props) {
  const [review, setReview] = useState<{ list: ReviewRow[]; at: number } | null>(null), [open, setOpen] = useState<TypeLine | null>(null);
  const types = byType(tasks, rows), sorted = [...types].sort((a, b) => a.percent - b.percent), weak = sorted[0], best = sorted.at(-1), skipped = rows.filter(r => statusOf(r) === 'skipped');
  const name = (type: string) => tasks.find(t => t.type === type)?.label ?? type, see = (list: ReviewRow[], r = list[0]) => { setOpen(null); if (r) setReview({ list, at: list.indexOf(r) }); };
  if (review) return <Review {...{ title, parts, tasks, feedback }} list={review.list} first={review.at} onExit={() => setReview(null)} />;

  const typeCard = (s: Skill) => { const list = types.filter(t => SKILLS[s].includes(t.type)).sort((a, b) => a.label.localeCompare(b.label)); return <Card icon={NAMES[s][1]} title={`${NAMES[s][0]} question types`} sub={`${list.reduce((n, t) => n + t.rows.length, 0)} questions`}>{list.map(t => <button className="ty" key={t.type} onClick={() => setOpen(t)}><div>{t.label}<small>{t.answered} question{t.answered === 1 ? '' : 's'} answered</small></div><span className={`pt ${t.answered ? tone(t.percent) : 'no'}`}>{points(t.got)}/{points(t.max)}</span><Ic n="right" /></button>)}</Card>; };
  return <Frame title={title} page="results" sub={<>{rows.length} questions{when ? ` · ${new Date(when).toLocaleString('en-GB', { dateStyle: 'long', timeStyle: 'short' })}` : ''}</>} right={<a href={home}><Ic n="home" />Go to home</a>}
    next={<><a className="xbtn" href={weak ? practise(weak.type) : home}>Keep studying</a><button className="xbtn fill" onClick={() => see(rows)}>Review answers</button></>}>
    <div className="wrap">{problem}<section className="score"><div className="shield"><small>Estimated score</small><b>{scores.overall}</b></div><p className="scale">PTE Academic scale: 10 to 90</p>
      <p>You completed {rows.length - skipped.length} Speaking, Writing, Reading and Listening questions.</p>
      <div className="rings" style={{ marginTop: 22 }}>{(Object.keys(NAMES) as Skill[]).map(s => <div key={s}><div className="xring" style={ring(((scores[s] - 10) / 80) * 100)}><b>{scores[s]}</b></div><span><Ic n={NAMES[s][1]} />{NAMES[s][0]}</span></div>)}</div>
      <div className="meta"><div><Ic n="star" /><b>{level(scores.overall)}</b>Proficiency</div><div><Ic n="list" /><b>{rows.length - skipped.length} of {rows.length}</b>Questions</div></div>
      {weak && best && <div className="tip"><Ic n="bulb" /><div><h3>Insights</h3>Your best question type was {best.label} ({points(best.got)}/{points(best.max)}). Start with {weak.label}, where you earned {points(weak.got)}/{points(weak.max)}.</div></div>}</section>
      {actions && <div className="links" style={{ marginTop: 12 }}>{actions}</div>}
      {weak && <><h3 className="sec">Recommended for you</h3>{sorted.slice(0, 3).map(t => <section className="card prac" key={t.type}><div className="xring" style={ring(t.percent)}><Ic n={SPOKEN.includes(t.type) ? 'mic' : TYPED.includes(t.type) ? 'edit' : t.part === 1 ? 'book' : 'ear'} /></div><div><small>Practice</small><b>{t.label}</b><small>{Math.round(t.percent)}% of the points</small></div><a className="xbtn fill" href={practise(t.type)}>Practise</a></section>)}</>}
      <h3 className="sec">Analysis</h3>
      <div className="grid"><div><Card icon="star" title="Skills profile" sub="How you use English across the test"><div className="in">{PROFILE.map(([label, ids]) => { const list = types.filter(t => ids.includes(t.type)), v = list.reduce((n, t) => n + t.percent, 0) / (list.length || 1); return <div key={label}><div className="split-row" style={{ marginTop: 4 }}><small>{label}</small><small>{v >= 80 ? 'Strong' : v >= 55 ? 'Developing' : 'Focus area'}</small></div><div className="meter"><i style={{ width: `${v}%` }} /></div></div>; })}</div></Card>{typeCard('writing')}{typeCard('listening')}</div>
        <div>{typeCard('speaking')}{typeCard('reading')}<Card icon="list" title="Questions" sub={`${skipped.length} skipped`}>{(skipped.length ? skipped : rows).slice(0, 4).map(r => <button className="ql" key={r.index} onClick={() => see(rows, r)}><span className={`c-${statusOf(r)}`}><Ic n={STATUS[statusOf(r)][0]} /></span><div><b>{name(r.type)}</b><p>{r.source.title ?? `Question ${r.index + 1}`}</p></div></button>)}<div className="end"><button className="xbtn" onClick={() => see(rows)}>Review answers</button></div></Card></div></div>
      <section style={{ marginTop: 28, fontSize: 14, color: 'var(--muted)' }}><b>Disclaimer</b><p>Scores mean the most when you finish the test without outside help, AI tools or memorised templates. These are SmartLabs practice estimates, not official Pearson scores.</p></section></div>
    {open && <Dialog onClose={() => setOpen(null)}><button className="x" aria-label="Close" onClick={() => setOpen(null)}><Ic n="x" /></button><h2 style={{ marginInline: 40 }}>{open.label}</h2><p style={{ textAlign: 'center' }}><span className={`pt ${open.answered ? tone(open.percent) : 'no'}`}>{!open.answered ? 'Skipped' : open.percent >= 75 ? 'Strong' : open.percent >= 50 ? 'Good effort' : 'Needs work'}</span></p>
      <div className="cells"><div><Ic n="list" /><b>{open.answered} of {open.rows.length}</b>Questions answered</div><div><Ic n="star" /><b>{points(open.got)}/{points(open.max)}</b>Points earned</div></div>
      <button className="xbtn fill wide" onClick={() => see(open.rows)}>Review {open.rows.length} question{open.rows.length === 1 ? '' : 's'}</button></Dialog>}
  </Frame>;
}

/** Every answer next to the right one. The list on the left can show one kind of result only. */
function Review({ title, list, first, tasks, parts, feedback, onExit }: { title: string; list: ReviewRow[]; first: number; tasks: ExamTask[]; parts: ExamPart[]; feedback: Props['feedback']; onExit: () => void }) {
  const [at, setAt] = useState(first), [only, setOnly] = useState<Status | ''>(''), [menu, setMenu] = useState(false), [side, setSide] = useState(true), r = list[at], task = tasks.find(t => t.type === r.type);
  const count = (s: Status) => list.filter(x => statusOf(x) === s).length, go = (i: number) => { setAt(i); setMenu(false); }, shown = list.map((x, i) => ({ x, i })).filter(({ x }) => !only || statusOf(x) === only);
  const close = () => { setMenu(false); setSide(false); };
  const aside = <aside className={`side ${menu ? 'show' : ''}`} aria-label="All questions"><div className="sh"><header><span>All questions · {at + 1} of {list.length}</span><button aria-label="Close list" onClick={close}><Ic n="x" /></button></header>{(Object.keys(STATUS) as Status[]).map(s => <div className="stat" key={s}><span className={`c-${s}`}><Ic n={STATUS[s][0]} /></span>{STATUS[s][1]}<b>{count(s)}/{list.length}</b></div>)}
    <div className="tabs"><button className={only ? '' : 'on'} onClick={() => setOnly('')}>All</button>{(['correct', 'incorrect', 'skipped'] as const).map(s => <button key={s} className={only === s ? 'on' : ''} aria-label={STATUS[s][1]} onClick={() => setOnly(s)}><Ic n={STATUS[s][0]} />{count(s)}</button>)}</div></div>
    <nav>{shown.map(({ x, i }, k) => <div key={x.index}>{x.part !== shown[k - 1]?.x.part && <h5>{parts[x.part].label.toUpperCase()}</h5>}<button className={i === at ? 'on' : ''} aria-current={i === at || undefined} onClick={() => go(i)}><span className={`c-${statusOf(x)}`}><Ic n={STATUS[statusOf(x)][0]} /></span>Question {x.index + 1}</button></div>)}{!shown.length && <p className="note">No questions here.</p>}</nav></aside>;
  const skipped = statusOf(r) === 'skipped', got = skipped ? 0 : r.score.raw, max = fullMarks(r), share = r.score.percent / 100, kind = skipped ? '' : share >= 0.8 ? 'good' : share >= 0.5 ? 'mid' : 'bad', arc = Math.PI * 46;
  return <Frame title={title} cls={`review ${side ? 'rev' : 'noside'}`} page={at} side={aside} sub={<><b>Part {r.part + 1} of {parts.length}</b> <span>{parts[r.part].label}</span></>} segs={[((at + 1) / list.length) * 100]} right={<div className="qcount"><div>{task?.label}</div><div>Question <b>{r.index + 1}</b></div></div>}
    left={<><button className="xbtn" onClick={onExit}>Exit</button><button className="xbtn listbtn" aria-label="All questions" onClick={() => { setSide(true); setMenu(true); }}><Ic n="list" /><span>All questions</span></button></>} next={<><button className="xbtn" disabled={!at} onClick={() => go(at - 1)}><Ic n="left" />Prev</button><button className="xbtn fill" disabled={at === list.length - 1} onClick={() => go(at + 1)}>Next<Ic n="right" /></button></>}>
    <div className="col" key={r.index}>{r.type !== 'reorder-paragraphs' && <p className="instr">{TODO[r.type]}</p>}<Answered r={r} />
      <section className={`fb ${kind}`}><header><Ic n={kind === 'good' ? 'okc' : kind === 'bad' ? 'xc' : kind ? 'info' : 'minus'} />{kind === 'good' ? 'Great job!' : kind === 'mid' ? 'Good effort' : kind ? 'Needs work' : 'Skipped'}<small>{points(got)}/{points(max)}</small></header>
        <div className="in"><div className="gauge"><svg viewBox="0 0 110 110" aria-hidden="true"><path d="M9 66a46 46 0 0192 0" fill="none" stroke="#dbe3f0" strokeWidth="9" strokeLinecap="round" />{share > 0 && <path d="M9 66a46 46 0 0192 0" fill="none" stroke="var(--fc)" strokeWidth="9" strokeLinecap="round" strokeDasharray={`${share * arc} ${arc}`} />}</svg><div><b>{points(got)}/{points(max)}</b><br />Points</div></div>
          <Right r={r} /><ScoreDetails r={r} task={task} /><Advice r={r} /></div></section>
      <div style={{ marginTop: 20 }}>{feedback(r)}</div></div></Frame>;
}

/** A right word can allow two spellings: "pretence|pretense". */
const same = (a: unknown, b: string) => b.toLowerCase().split('|').includes(String(a ?? '').trim().toLowerCase());
const rightWords = (s: ReviewRow['source']): string[] => s.blanks?.map((b: { correctAnswer: string }) => b.correctAnswer) ?? s.correctWords;
const idsOf = (s: ReviewRow['source']) => (s.paragraphIds ?? s.paragraphs.map((_: string, i: number) => String(i))) as string[];
/** The question with the student's answer on it. */
function Answered({ r }: { r: ReviewRow }) {
  const s = r.source, list = (Array.isArray(r.answer) ? r.answer : r.answer ? [r.answer] : []) as (string | number)[], kind = KIND(r.type), open = SPOKEN.includes(r.type) || TYPED.includes(r.type);
  const sound = r.referenceAudioUrl && <><h3 className="sec">The recording</h3><audio controls preload="none" src={r.referenceAudioUrl} /></>, pic = r.imageUrl && <Thumb src={r.imageUrl} alt="The image in this question" />;
  if (open) { const asked = s.passage ?? s.topic ?? s.situation ?? (['read-aloud', 'write-essay'].includes(r.type) ? s.text : s.question); return <>{asked && <div className="box" ><Paras text={asked} /></div>}{pic}{sound}<h3 className="sec">{SPOKEN.includes(r.type) ? 'Your recording' : 'Your response'}</h3>{r.audioUrl ? <audio controls preload="none" src={r.audioUrl} /> : SPOKEN.includes(r.type) && <div className="box own"><p>No recording</p></div>}<Own r={r} /></>; }
  if (kind === 'order') { const ids = idsOf(s), o = list.map(String); return <><p className="instr">Your order. Each pair of boxes in the right order earns a point.</p>{o.length ? <div className="obox" style={{ width: 'auto', minHeight: 0, marginTop: 20, maxWidth: 620 }}><header><b>Your answer</b></header>{o.map((id, k) => { const ok = ids.indexOf(id) === ids.indexOf(o[k - 1]) + 1; return <div key={id}>{k > 0 && <div className="link-pt"><b className={ok ? '' : 'z'}>{ok ? '+1' : '0'}</b></div>}<div className="para" style={{ cursor: 'default' }}>{s.paragraphs[ids.indexOf(id)]}</div></div>; })}</div> : <div className="wait">You did not place any boxes.</div>}</>; }
  if (kind === 'words') { const mine = list.map(Number); return <>{sound}<div className="hi">{(s.transcript as string[]).map((w, i) => { const bad = s.incorrectWords.includes(w), hit = mine.includes(i); return <span key={i}><span className={bad ? (hit ? 'was' : 'miss') : hit ? 'hbad' : ''}>{w}</span>{' '}</span>; })}</div><p className="hint"><span className="good-t">Green</span>: changed word you found. Yellow: changed word you missed. <span className="bad-t">Red</span>: wrong click.</p></>; }
  if (kind !== 'choice') { const right = rightWords(s); return <>{sound}<div className="gaptx"><Filled text={String([s.passage, s.transcript].find(t => typeof t === 'string' && GAP.test(t)) ?? '')}>{i => same(list[i], right[i]) ? <span className="fix ok">{list[i]}<Ic n="check" /></span> : <span className="fix ko">{list[i] ? <s>{list[i]}</s> : 'No answer'} <Ic n="right" /><em>{right[i].replace('|', ' or ')}</em></span>}</Filled></div></>; }
  const right = (s.correctAnswers ?? [s.correctSummaryId ?? s.correctAnswer]).map(String), options: { id: string; text: string }[] = s.summaries ?? s.options.map((o: string) => ({ id: o, text: o }));
  return <>{s.passage && <div className="box" ><Paras text={s.passage} /></div>}{sound}{s.question && <p className="q">{s.question}</p>}<div className="opts">{options.map(o => { const ok = right.includes(o.id), mine = list.map(String).includes(o.id); return <div key={o.id} className={`opt res ${ok ? 'ok' : mine ? 'ko' : ''}`}><span className="st"><Ic n={ok ? 'okc' : mine ? 'xc' : 'minus'} /></span><span>{o.text}{mine && <b> (your answer)</b>}</span></div>; })}</div></>;
}
/** The right answer or an example, where the question itself does not show it. */
function Right({ r }: { r: ReviewRow }) {
  const s = r.source, order = r.type === 'reorder-paragraphs';
  if (order) return <><h3>Correct order</h3><ol style={{ paddingLeft: 20, fontSize: 14, listStyle: 'decimal' }}>{s.paragraphs.map((p: string) => <li key={p} style={{ padding: '4px 0' }}>{p}</li>)}</ol></>;
  const said = typeof s.transcript === 'string' ? s.transcript : s.audioText, text = r.type === 'answer-short-question' ? s.answer : r.type === 'repeat-sentence' || r.type === 'write-from-dictation' ? s.text : s.sampleAnswer ?? s.describe;
  return <>{text && <><h3>{s.sampleAnswer ? 'Example answer' : r.type === 'describe-image' ? 'What the image shows' : 'Correct answer'}</h3><p className="pre">{text}</p></>}{said && !GAP.test(said) && <details><summary><b style={{ fontSize: 14 }}>What the speaker says</b></summary><p className="pre">{said}</p></details>}</>;
}
