'use client';
// The games of the training parts. Word games come from the grammar section. PTE Studio and smartlabs.lk have the same file.
import { Fragment, useEffect, useMemo, useRef, useState } from 'react';
import { checklist, compare, countWords, heardWell, speedAfter, stops, type Heard, type Step, type Topic, type Word } from '@/lib/training';
import { times } from '@/lib/training-times';
import { Play, Player } from '../grammar/games';
import { Order, shuffle } from '../grammar/more-games';
import { useVoice, type Take } from './use-voice';

const src = (clip: string) => `/training/audio/${clip}.mp3`;
/** What the browser remembers for the games. */
export interface Kept { wpm: number; drafts: Record<string, string> }
type Done = (right: boolean, why?: string) => void;
type Props<K extends Step['k']> = { step: Extract<Step, { k: K }>; done: Done; over: boolean };
export interface Extra { kept: Kept; keep: (k: Partial<Kept>) => void; onHeard: (list: Heard[]) => void }

export function StepPlay({ step, done, over, hint, extra }: { step: Step; done: Done; over: boolean; hint: boolean; extra: Extra }) {
  const p = { done, over };
  switch (step.k) {
    case 'play': return <Play item={step.item} hint={hint} {...p} />;
    case 'ear': return <><Order text="Which word do you hear?" /><Player folder="training" clip={step.clip} plays={0} /><Choose options={step.options} {...p} /></>;
    case 'stress': return <Stress step={step} {...p} />;
    case 'say': return <Say step={step} {...p} />;
    case 'flow': return <Flow step={step} {...p} />;
    case 'dictate': return <Dictate step={step} onHeard={extra.onHeard} {...p} />;
    case 'notes': return <Notes step={step} {...p} />;
    case 'read': return <Read step={step} extra={extra} {...p} />;
    case 'side': return <Side step={step} {...p} />;
    case 'write': return <Write step={step} extra={extra} {...p} />;
  }
}

/** The first option is the right one. */
function Choose({ options, done, over }: { options: string[]; done: (right: boolean) => void; over: boolean }) {
  const [order] = useState(() => shuffle(options)), [pick, setPick] = useState('');
  return <div className="gm-picks">{order.map(o => <button key={o} type="button" className={`gm-pick ${over || pick ? (o === options[0] ? 'is-right' : o === pick ? 'is-wrong' : '') : ''}`} disabled={over || !!pick} onClick={() => { setPick(o); done(o === options[0]); }}>{o}</button>)}</div>;
}

/** One small button that plays a clip or the student's own recording. */
function Hear({ url, children }: { url: string; children: React.ReactNode }) {
  const audio = useRef<HTMLAudioElement>(null), [bad, setBad] = useState(false);
  return <><audio ref={audio} src={url} preload="none" /><button type="button" className="gm-soft" onClick={() => { const a = audio.current; if (!a) return; document.querySelectorAll('audio').forEach(x => x !== a && x.pause()); if (a.error) a.load(); a.currentTime = 0; a.play().then(() => setBad(false)).catch((e: Error) => setBad(e.name !== 'AbortError')); }}>{bad ? 'No sound. Tap again' : children}</button></>;
}

export function Meet({ words, onGo }: { words: Word[]; onGo: () => void }) {
  return <section className="gm-stage"><h2>Meet {words.length} words</h2><ul className="tr-words">{words.map(w => <li key={w.word}><div><b>{w.word}</b><span>{w.means}</span><em>{w.text.replace('{}', w.word)}</em></div><Hear url={src(w.clip)}>Hear it</Hear></li>)}</ul><button className="gm-go" onClick={onGo}>I’m ready</button></section>;
}

function Stress({ step, done, over }: Props<'stress'>) {
  const [pick, setPick] = useState(-1);
  return <><Order text="Listen. Then tap the strong part of the word." /><Player folder="training" clip={step.clip} plays={0} />
    <div className="gm-tray">{step.parts.map((p, i) => <button key={i} type="button" className={`gm-tile gm-sky ${over ? (i === step.strong ? 'is-right' : i === pick ? 'broken' : '') : ''}`} disabled={over} onClick={() => { setPick(i); done(i === step.strong); }}>{p}</button>)}</div></>;
}

/** Record, stop, and what went wrong with the microphone. */
function Mic({ voice, idle }: { voice: ReturnType<typeof useVoice>; idle: string }) {
  return <>{voice.state === 'on' ? <button type="button" className="gm-go tr-rec" onClick={voice.stop}>Stop</button> : <button type="button" className="gm-go" disabled={voice.state === 'asking'} onClick={() => void voice.start()}>{voice.take ? 'Record again' : idle}</button>}
    <p className="gm-small gm-hint" role="status">{voice.state === 'on' ? 'Recording. Speak now, then tap Stop.' : voice.problem}</p></>;
}

function Say({ step, done, over }: Props<'say'>) {
  const voice = useVoice();
  return <><Order text="Listen and say the sentence. Then compare the two voices." /><p className="gm-text">{step.text}</p><div className="gm-row"><Hear url={src(step.clip)}>Hear the voice</Hear>{voice.take && <Hear url={voice.take.url}>Hear yourself</Hear>}</div>
    {!over && <><Mic voice={voice} idle="Record yourself" />{voice.state === 'idle' && (voice.take || voice.problem) && <><p>{voice.take ? 'Can you hear every sound in your own voice?' : 'You can still say it aloud. Did it sound like the voice?'}</p><div className="gm-row"><button className="gm-soft" onClick={() => done(true)}>Yes, they match</button><button className="gm-soft" onClick={() => done(false, 'Good, you heard the difference. It comes back tomorrow.')}>Not yet</button></div></>}</>}</>;
}

/** Listen, speak with the voice, then speak alone. */
function Flow({ step, done, over }: Props<'flow'>) {
  const [stage, setStage] = useState(0), [now, setNow] = useState(-1), [note, setNote] = useState(''), audio = useRef<HTMLAudioElement>(null), voice = useVoice();
  const [secs, words] = times[step.clip], starts = useMemo(() => { let n = 0; return step.groups.map(g => { const at = words[n]; n += g.split(' ').length; return at; }); }, [step, words]);
  const on = now >= 0;
  useEffect(() => { if (!on) return; const t = setInterval(() => { const at = audio.current?.currentTime ?? 0; setNow(Math.max(0, starts.filter(s => s <= at + 0.05).length - 1)); }, 60); return () => clearInterval(t); }, [on, starts]);
  const play = () => { const a = audio.current; if (!a) return; if (a.error) a.load(); a.currentTime = 0; a.play().then(() => { setNote(''); setNow(0); }).catch((e: Error) => { if (e.name !== 'AbortError') setNote('The sound did not load. Check your internet, then try again.'); }); };
  const found = useMemo(() => voice.take && look(voice.take, step.groups, secs), [voice.take, step, secs]);
  return <><Order text={['First, listen. The words light up in small groups.', 'Now speak together with the voice. Stop only between the groups.', 'Now speak alone.'][stage]} />
    <audio ref={audio} src={src(step.clip)} preload="auto" onEnded={() => { setNow(-1); setStage(s => Math.min(2, s + 1)); }} onPause={() => setNow(-1)} />
    <div className="gm-steps" role="img" aria-label={`Step ${stage + 1} of 3`}>{[0, 1, 2].map(i => <i key={i} className={i <= stage ? 'on' : ''} />)}</div>
    <p className="gm-text tr-flow">{step.groups.map((g, i) => <Fragment key={i}><span className={`${i === now ? 'now' : ''} ${found?.slow.includes(i) ? 'slow' : ''}`}>{g}</span> </Fragment>)}</p>
    {!over && stage < 2 && <><button className="gm-go" disabled={on} onClick={play}>{stage ? 'Play, I will speak too' : 'Listen'}</button>{stage > 0 && !on && <button className="gm-hintgo" onClick={() => setStage(2)}>Skip to speaking alone</button>}</>}
    {note && <p className="gm-small gm-hint" role="status">{note}</p>}
    {stage === 2 && <>{found && <p className="gm-big" role="status">{found.text}</p>}<div className="gm-row">{!over && !on && voice.state === 'idle' && <button className="gm-soft" onClick={play}>Hear the voice</button>}{voice.take && <Hear url={voice.take.url}>Hear yourself</Hear>}</div>
      {!over && !on && <Mic voice={voice} idle="Record yourself" />}
      {!over && found?.ok !== undefined && voice.state === 'idle' && <button className="gm-soft" onClick={() => done(found.ok!, found.ok ? 'Your voice kept moving. In the test, a smooth voice matters more than a fast one.' : 'Take a breath only between the groups. It comes back tomorrow.')}>Use this recording</button>}
      {!over && voice.state === 'idle' && (voice.problem || (found && found.ok === undefined)) && <><p>You can still say it aloud. Did you speak without a long stop?</p><div className="gm-row"><button className="gm-soft" onClick={() => done(true, 'You checked this one yourself.')}>Yes</button><button className="gm-soft" onClick={() => done(false, 'It comes back tomorrow.')}>Not yet</button></div></>}</>}</>;
}
/** One long stop is fine in a long text. ok is missing when there was not enough voice to measure. */
function look(take: Take, groups: string[], secs: number): { ok?: boolean; text: string; slow: number[] } {
  const { spoke, long } = stops(take.loud, take.step), total = groups.join('').length;
  if (spoke < secs * 0.35) return { text: spoke < 0.5 ? 'We could not hear you. Check your microphone.' : 'That was very short. Read the whole text.', slow: [] };
  const slow = long.map(l => { let sum = 0; return Math.min(groups.length - 1, groups.findIndex(g => (sum += g.length) / total >= l.at)); });
  return { ok: long.length <= (groups.length > 6 ? 1 : 0), slow, text: long.length ? `${long.length} long ${long.length === 1 ? 'stop' : 'stops'}: ${long.map(l => `${l.secs} seconds`).join(', ')}. Look near the marked words.` : 'No long stops.' };
}

function Dictate({ step, done, over, onHeard }: Props<'dictate'> & { onHeard: Extra['onHeard'] }) {
  const [text, setText] = useState(''), [list, setList] = useState<Heard[]>([]);
  const check = () => { if (over || !text.trim()) return; const l = compare(step.text, text), ok = heardWell(l), slip = l.find(h => h.slip === 'ending') ?? l.find(h => h.slip); setList(l); onHeard(l);
    done(ok, !slip ? 'Every word is right.' : slip.slip === 'ending' ? `Listen for the ending: “${slip.word}”, not “${slip.typed}”.` : slip.slip === 'missing' ? `You missed “${slip.word}”.` : slip.slip === 'extra' ? `“${slip.typed}” was not in the sentence.` : `It is “${slip.word}”, not “${slip.typed}”.`); };
  return <><Order text="Listen and type the whole sentence." /><Player folder="training" clip={step.clip} plays={step.plays} />
    {over ? <><ul className="tr-heard" aria-label="Your sentence, word by word">{list.map((h, i) => <li key={i} className={h.slip ? 'bad' : ''}><b>{h.word || '–'}</b>{h.slip && <span>{h.slip}{h.typed ? `: ${h.typed}` : ''}</span>}</li>)}</ul><p className="gm-answer">{step.text}</p></>
      : <form className="tr-form" onSubmit={e => { e.preventDefault(); check(); }}><textarea rows={2} value={text} onChange={e => setText(e.target.value)} onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); check(); } }} aria-label="The sentence you hear" placeholder="Type the sentence here" autoCapitalize="off" autoComplete="off" autoCorrect="off" spellCheck={false} /><button className="gm-go" disabled={!text.trim()}>Check</button></form>}</>;
}

/** Listen and write a few words, choose the best notes, then say the talk again. */
function Notes({ step, done, over }: Props<'notes'>) {
  const [stage, setStage] = useState(0), [text, setText] = useState(''), [right, setRight] = useState<boolean | null>(null), [model, setModel] = useState(false), voice = useVoice(), n = countWords(text);
  if (stage === 0) return <><Order text={`Listen. Write only the key words, ${step.max} words at most.`} /><Player folder="training" clip={step.clip} plays={step.plays} />
    <div className="tr-form"><textarea rows={3} value={text} onChange={e => { const v = e.target.value; if (countWords(v) <= step.max || v.length < text.length) setText(v); }} aria-label="Your notes" placeholder="Your key words" spellCheck={false} /><p className="gm-small">{n} of {step.max} words</p><button className="gm-go" onClick={() => setStage(1)}>I have my notes</button></div></>;
  return <><Order text={stage === 1 ? 'Which notes hold the main idea?' : 'Now say the talk again in three sentences. Use the notes.'} />{text.trim() && <p className="tr-mine">Your notes: <b>{text}</b></p>}
    {stage === 1 ? <><Choose options={step.notes} done={setRight} over={false} />{right !== null && <><p className="gm-big" role="status">{right ? 'Yes. These words hold the whole idea.' : 'The green notes hold the main idea.'}</p><button className="gm-go" onClick={() => setStage(2)}>Say the talk again</button></>}</>
      : <><p className="gm-answer">{step.notes[0]}</p>{!over && <Mic voice={voice} idle="Record yourself" />}{voice.take && <Hear url={voice.take.url}>Hear yourself</Hear>}
        {model || over ? <p className="tr-model"><b>One way to say it</b>{step.again}</p> : voice.state === 'idle' && <button className="gm-soft" onClick={() => setModel(true)}>Show one way to say it</button>}{model && !over && <button className="gm-go" onClick={() => done(!!right)}>Done</button>}{over && <details className="tr-model"><summary>Read the whole talk</summary>{step.talk}</details>}</>}</>;
}

/** The light moves over small groups of words. Then the text goes away and the question comes. */
function Read({ step, done, over, extra: { kept, keep } }: Props<'read'> & { extra: Extra }) {
  const [now, setNow] = useState(-1), groups = useMemo(() => (step.text.match(/\S+(?: \S+){0,3}/g) ?? []), [step]), [wpm, setWpm] = useState(kept.wpm), end = now >= groups.length;
  useEffect(() => { if (now < 0 || end) return; const t = setTimeout(() => setNow(now + 1), countWords(groups[now]) * 60000 / wpm); return () => clearTimeout(t); }, [now, end, groups, wpm]);
  if (now < 0) return <><Order text="Read with the light. The text goes away, then you get one question." /><p className="gm-count"><b>{wpm}</b><span>words a minute</span></p><div className="gm-row"><button className="gm-soft" disabled={wpm <= 90} onClick={() => setWpm(wpm - 10)}>Slower</button><button className="gm-soft" disabled={wpm >= 350} onClick={() => setWpm(wpm + 10)}>Faster</button></div><button className="gm-go" onClick={() => setNow(0)}>Start reading</button></>;
  if (!end) return <p className="gm-text tr-read">{groups.map((g, i) => <Fragment key={i}><span className={i === now ? 'now' : i < now ? 'seen' : ''}>{g}</span> </Fragment>)}</p>;
  return <><p className="gm-big">{step.ask}</p><Choose options={step.options} over={over} done={right => { const next = speedAfter(wpm, right); keep({ wpm: next }); done(right, `${step.why} Your next text: ${next} words a minute.`); }} />{over && <details className="tr-model"><summary>Read the text again</summary>{step.text}</details>}</>;
}

function Side({ step: { topic: t }, done, over }: Props<'side'>) {
  const [side, setSide] = useState<'agree' | 'disagree' | ''>(''), [picks, setPicks] = useState<string[]>([]), [all] = useState(() => shuffle([...t.agree, ...t.disagree, t.off])), good: string[] = side ? t[side] : [];
  if (!side) return <><Order text="Choose your side. Both are fine." /><p className="gm-text">{t.ask}</p><div className="gm-row"><button className="gm-go" onClick={() => setSide('agree')}>Yes, I agree</button><button className="gm-go" onClick={() => setSide('disagree')}>No, I disagree</button></div></>;
  return <><Order text={`You say ${side === 'agree' ? 'yes' : 'no'}. Tap the two reasons that help your side.`} /><p className="gm-big">{t.ask}</p>
    <div className="gm-picks">{all.map(r => <button key={r} type="button" aria-pressed={picks.includes(r)} disabled={over} className={`gm-pick ${over ? (good.includes(r) ? 'is-right' : picks.includes(r) ? 'is-wrong' : '') : picks.includes(r) ? 'tr-on' : ''}`} onClick={() => setPicks(picks.includes(r) ? picks.filter(x => x !== r) : [...picks.slice(-1), r])}>{r}</button>)}</div>
    {!over && <button className="gm-go" disabled={picks.length < 2} onClick={() => done(picks.every(p => good.includes(p)))}>Check</button>}</>;
}

function Write({ step: { topic: t }, done, over, extra: { kept, keep } }: Props<'write'> & { extra: Extra }) {
  const [text, setText] = useState(kept.drafts[t.ask] ?? ''), list = checklist(text, t);
  return <><Order text="Now write it. Use your side and your two reasons." /><p className="gm-big">{t.ask}</p><Reasons t={t} />
    <div className="tr-form"><textarea rows={t.words[0] > 100 ? 12 : 7} value={text} readOnly={over} onChange={e => { setText(e.target.value); keep({ drafts: { ...kept.drafts, [t.ask]: e.target.value } }); }} aria-label="Your text" placeholder="Start writing here" />
      <ul className="tr-list">{list.map(c => <li key={c.name} className={c.ok ? 'ok' : ''}><b>{c.ok ? '✓' : '○'}</b>{c.name}</li>)}</ul>
      {!over && <button className="gm-go" disabled={!text.trim()} onClick={() => done(list.every(c => c.ok))}>{list.every(c => c.ok) ? 'Finish' : 'Finish anyway'}</button>}</div></>;
}
const Reasons = ({ t }: { t: Topic }) => <details className="tr-model"><summary>Show the reasons again</summary><b>Yes</b>{t.agree.join(' ')}<b>No</b>{t.disagree.join(' ')}</details>;
