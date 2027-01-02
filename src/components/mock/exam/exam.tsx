'use client';
import { useState } from 'react';
import { Ask, Frame, hms, Ic, Layer, Player, RecBox } from './parts';
import { Paras, Picture, QuestionBody, TODO } from './question';
import { Overview } from './start';
import { answered, own, SPOKEN, where, type Answer, type ExamPart, type ExamQuestion, type ExamTask } from './rules';

export type Stage = '' | 'look' | 'listening' | 'blocked' | 'interrupted' | 'prepare' | 'record' | 'mic';
interface Props {
  title: string; tasks: ExamTask[]; parts: ExamPart[]; current: number; total: number; q: ExamQuestion & { played: boolean }; answer: Answer; onChange: (v: Answer) => void;
  /** Milliseconds left: of the part, of this question, until the recording plays, until speaking starts. */
  left: { part: number; question: number; look: number; prepare: number };
  stage: Stage; audio: HTMLAudioElement | null; stream: MediaStream | null; busy: boolean; problem?: React.ReactNode; extra?: React.ReactNode;
  onNext: () => void; onExit: () => void; onPlay: () => void; onContinue: () => void; onMic: () => void;
}
/** One question of the running test. Give it `key={current}`, so open windows close when the clock moves the test on. */
export function ExamScreen({ title, tasks, parts, current, total, q, answer, onChange, left, stage, audio, stream, busy, problem, extra, onNext, onExit, onPlay, onContinue, onMic }: Props) {
  const [win, setWin] = useState<'' | 'empty' | 'finish' | 'exit'>(''), [overview, setOverview] = useState(false);
  const spec = tasks.find(t => t.type === q.type)!, at = where(tasks, current)!, talk = SPOKEN.includes(q.type), has = talk ? stage === 'record' : answered(answer), last = current === total - 1, partEnds = !last && where(tasks, current + 1)?.part !== q.part;
  const go = (sure = false) => { setWin(''); if (!has && !sure) return setWin('empty'); if (last) return setWin('finish'); if (partEnds) return setOverview(true); onNext(); };
  const clock = (own(spec) ? Math.min(left.question, left.part) : left.part) / 1000, part = parts[q.part], text = <p className="instr">{TODO[q.type]}</p>;

  const player = q.audioUrl && <>{stage === 'look' && !talk && <div className="wait">Audio starts in {Math.max(1, Math.ceil(left.look / 1000))}s, plays once only</div>}<Player audio={audio} state={stage === 'blocked' ? 'blocked' : stage === 'listening' ? 'playing' : q.played ? 'done' : 'soon'} onPlay={onPlay} /></>;
  const rec = talk && <RecBox phase={stage === 'prepare' ? 'prepare' : stage === 'record' ? 'record' : 'wait'} left={(stage === 'prepare' ? left.prepare : left.question) / 1000} total={spec.respond} stream={stream}>
    {stage === 'interrupted' ? <><span>The recording has already played. It plays only once.</span><button className="xbtn fill" style={{ marginLeft: 'auto' }} onClick={onContinue}>Continue to my answer</button></> : stage === 'mic' ? <><span>The microphone stopped.</span><button className="xbtn fill" style={{ marginLeft: 'auto' }} onClick={onMic}>Try again</button></> : null}</RecBox>;
  const body = !talk && <QuestionBody q={q} answer={answer} onChange={onChange} />, split = (q.type === 'mcq-multiple' || q.type === 'reading-mcq-single') && q.text;

  return <Frame title={title} page={overview ? 'overview' : current} sub={<><b>Part {(overview ? q.part + 1 : q.part) + 1} of {parts.length}</b> <span>{overview ? parts[q.part + 1].label : part.label}</span></>}
    segs={overview ? [0] : Array.from({ length: at.sections }, (_, i) => (i < at.section ? 100 : i > at.section ? 0 : (at.num / at.count) * 100))}
    right={<>{!overview && <div className="qcount">{at.sections > 1 && <div>Section {at.section + 1} of {at.sections}</div>}<div><b>{at.num}</b> of {at.count}</div></div>}<div className={`clock ${overview ? 'solo' : ''} ${clock < 60 ? 'low' : ''}`} role="timer" aria-label={`${hms(clock)} left`}><Ic n="clock" /><span>{hms(clock)}</span></div><button className="xbtn" onClick={() => setWin('exit')}>Save &amp; exit</button></>}
    left={extra} next={<button className={`xbtn ${has || overview ? 'fill' : ''}`} disabled={busy} onClick={() => (overview ? onNext() : go())}>{busy ? 'Saving…' : 'Next'}<Ic n="right" /></button>}>
    {problem}
    {overview ? <Overview part={q.part + 1} tasks={tasks} parts={parts} />
      : split ? <div className="split"><div className="left">{text}<div className="txt"><Paras text={String(q.text)} /></div></div><div className="rightc">{body}</div></div>
        : <div className="col">{text}{talk && q.imageUrl && q.audioUrl ? <div className="media"><Picture q={q} /><div>{player}{rec}</div></div>
          : <>{player}{q.imageUrl && <Picture q={q} />}{talk && q.text && <div className="box"><Paras text={String(q.text)} /></div>}{rec}{body}</>}</div>}
    {win === 'empty' && !has && <Ask icon="skip" title="Skip this question?" no="Stay" yes="Skip question" onNo={() => setWin('')} onYes={() => go(true)}>You haven’t {talk ? 'recorded an answer' : 'answered'} yet. A skipped question scores 0, and you can’t return to this question.</Ask>}
    {win === 'finish' && <Ask icon="flag" title="Finish test?" no="Cancel" yes="Finish" onNo={() => setWin('')} onYes={() => { setWin(''); onNext(); }}>This is the last question. Finish the test to see your results.</Ask>}
    {win === 'exit' && <Ask icon="info" title="Save and exit?" no="Keep going" yes="Save & exit" onNo={() => setWin('')} onYes={() => { setWin(''); onExit(); }}>Your answers are saved and you can come back without another credit. The timer keeps running while you are away.</Ask>}
  </Frame>;
}

/** After the last question, while the answers are marked. */
export const Grading = ({ marked, total, note, children }: { marked: number; total: number; note?: string; children: React.ReactNode }) => <Layer><div className="center"><div className="card"><div className="spin" /><h2>Grading responses…</h2><p style={{ marginTop: 8 }}>Your answers are saved. This may take a few minutes, and your results open here. You can also leave and come back.</p>
  <p role="status" style={{ margin: '16px 0 0' }}><b>{marked} of {total}</b> answers marked</p><div className="meter"><i style={{ width: `${(marked / total) * 100}%` }} /></div>{note && <p className="note" role="alert">{note}</p>}<div style={{ marginTop: 20 }}>{children}</div></div></div></Layer>;

/** Test buttons inside the exam. The server checks the role again. */
export const StaffFill = ({ busy, onNext, onAll }: { busy: boolean; onNext: () => void; onAll?: () => void }) => <><button className="xbtn" disabled={busy} onClick={onNext} title="Fills this answer and moves on without waiting">Fill &amp; next</button>{onAll && <button className="xbtn" disabled={busy} onClick={onAll} title="Fills every empty answer and hands the test in">Fill all</button>}</>;
/** Test buttons on the first page, for admins. */
export const AdminStart = ({ busy, onAll, onStart }: { busy: boolean; onAll: () => void; onStart: () => void }) => <div className="tip" style={{ marginTop: 12 }}><Ic n="edit" /><div><h3>Admin test</h3>Only admins see this. “Fill all answers” does not wait for the timers. The AI then marks the test, which takes a few minutes.<div className="links" style={{ marginTop: 8 }}><button className="txtbtn" disabled={busy} onClick={onAll}>{busy ? 'Working…' : 'Fill all answers and show results'}</button><button className="txtbtn" disabled={busy} onClick={onStart}>Start now without the steps</button></div></div></div>;
