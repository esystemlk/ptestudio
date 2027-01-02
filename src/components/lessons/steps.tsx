'use client';
// One step of a lesson. Same file on PTE Studio and smartlabs.lk.
import { useEffect, useRef, useState } from 'react';
import { BANK, chunks, pauseProblem, type Chart, type Item, type Step, type Work } from '@/lib/lessons';
import { closeTone, startTone, wakeTone } from '@/lib/start-tone';
import { useVoice } from '../training/use-voice';

interface Props { s: Step; w: Work; change: (make: (w: Work) => Partial<Work>) => void }
/** Lesson text with bold and colours. Only for texts from lib/lessons.ts. */
const Rich = ({ t, as: As = 'span', className }: { t: string; as?: 'span' | 'p'; className?: string }) => <As className={className} dangerouslySetInnerHTML={{ __html: t }} />;
const Model = ({ t, name = 'a model answer' }: { t: string; name?: string }) => <details className="ls-model"><summary>Show {name}</summary><Rich as="p" t={t} /></details>;

export function StepView({ s, w, change }: Props) {
  const p = { s, w, change };
  return <div className="ls-step">
    {s.rule && <div className="ls-rule"><b>{s.rule}</b>{s.ruleNote && <span>{s.ruleNote}</span>}</div>}
    {typeof s.example === 'string' && <div className="ls-card"><h3>Example</h3><Rich as="p" className="ls-say" t={s.example} /><p>{s.exampleNote ?? '2 subjects, 2 verbs, 1 joiner = 2 ideas'}</p></div>}
    {s.intro && <Rich as="p" className="ls-intro" t={s.intro} />}
    {s.builds && <div className="ls-card"><h3>What these lessons build</h3><ol className="ls-list">{s.builds.map(b => <li key={b}>{b}</li>)}</ol></div>}
    {s.chart && s.kind !== 'speak' && <ChartCard c={s.chart} />}
    {s.cards && s.kind !== 'pace' && <Cards s={s} />}
    {s.mistakes && <ul className="ls-cards">{s.mistakes.map(m => <li key={m.t}><h3>{m.t}</h3><p><s>{m.bad}</s></p><Rich as="p" t={`✓ ${m.good}`} /></li>)}</ul>}
    {s.map && <ol className="ls-path">{s.map.map((k, i) => { const it = s.items![i], ok = it && w.pick[`${s.id}-${i}`] === it.a; return <li key={k}><span>{k}</span>{it && <em className={ok ? 'ok' : ''}>{ok ? it.a : '?'}</em>}</li>; })}</ol>}
    {s.kind === 'quiz' && <Picks {...p} />}{s.kind === 'fix' && <Picks {...p} />}{s.kind === 'build' && <Build {...p} />}{s.kind === 'listen' && <Listen {...p} />}{s.kind === 'speak' && <Speak {...p} />}{s.kind === 'retell' && <Retell {...p} />}
    {s.kind === 'describe' && <Describe {...p} />}{s.kind === 'check' && <Count {...p} topic={s.topic!} seconds={s.seconds!} />}{s.kind === 'pace' && <Pace {...p} />}{s.kind === 'chunk' && <Chunk {...p} />}{s.kind === 'story' && <Story {...p} />}
    {s.catcher && <><h2>{s.catcher.title}</h2><p className="ls-intro">{s.catcher.note}</p><Count {...p} topic={s.catcher.topic} seconds={s.seconds!} /></>}
    {s.fields && <div className="ls-card ls-form">{s.fields.map((f, i) => <Text key={f} {...p} k={`${s.id}-${i}`} label={f} rows={s.long ? 7 : 0} />)}<p className="ls-note">Saved in this browser while you type. Nobody else sees it.</p></div>}
    {s.own && <div className="ls-card ls-form"><Text {...p} k={`${s.id}-own`} label={s.own.label} ph={s.own.ph} /></div>}
    {s.box && <div className="ls-box"><h3>{s.box.h}</h3><Rich as="p" t={s.box.p} /></div>}
    {s.tip && <div className="ls-box"><h3>Why this happens</h3><p>{s.tip}</p></div>}
    {s.homework && <div className="ls-box"><h3>Homework</h3>{s.homework.split(/ (?=2\. )/).map(h => <p key={h}>{h}</p>)}</div>}
  </div>;
}

const Cards = ({ s }: { s: Step }) => <ul className="ls-cards">{s.cards!.map(c => <li key={c.t}><h3>{c.t}</h3><p>{c.d}</p>{c.ask && <p><b>Ask: “{c.ask}”</b></p>}{c.eg && <Rich as="p" className="ls-eg" t={c.eg} />}</li>)}</ul>;
const Text = ({ w, change, k, label, ph, rows = 0 }: Props & { k: string; label: string; ph?: string; rows?: number }) => { const own = { value: w.text[k] ?? '', placeholder: ph, autoComplete: 'off', onChange: (e: { target: { value: string } }) => { const v = e.target.value; change(x => ({ text: { ...x.text, [k]: v } })); } }; return <label className="ls-text"><span>{label}</span>{rows ? <textarea rows={rows} {...own} /> : <input {...own} />}</label>; };
const Checks = ({ s, w, change }: Props) => <fieldset className="ls-card ls-checks"><legend>{s.write ? 'Check your writing' : 'Listen to yourself, then tick'}</legend>{s.checklist!.map((c, i) => { const k = `${s.id}-${i}`; return <label key={k}><input type="checkbox" checked={!!w.tick[k]} onChange={e => { const on = e.target.checked; change(x => ({ tick: { ...x.tick, [k]: on } })); }} /> {c}</label>; })}</fieldset>;

/** Choose the answer: a wrong choice can be tried again, but only the first one counts for the score. */
function Picks({ s, w, change }: Props) {
  const right = s.items!.filter((it, i) => w.pick[`${s.id}-${i}`] === it.a).length, fix = s.kind === 'fix';
  const pick = (k: string, it: Item, c: string) => change(x => ({ pick: { ...x.pick, [k]: c }, first: k in x.first ? x.first : { ...x.first, [k]: c === it.a } }));
  const gap = (it: Item, ok: boolean) => { const [a, b] = it.q.split('___'), word = a.replace(/<[^>]+>/g, '').trim() === '' || /[.?!<>] ?(<br>)?$/.test(a) ? it.a![0].toUpperCase() + it.a!.slice(1) : it.a!; return `${a}<span class="ls-gap ${ok ? 'ok' : ''}">${ok ? word : '?'}</span>${b}`; };
  return <section><div className="ls-top"><h2>{s.quizTitle ?? (fix ? 'What is the mistake?' : 'Your turn')}</h2><p role="status">{right} of {s.items!.length} right</p></div>
    <ol className="ls-rows">{s.items!.map((it, i) => { const k = `${s.id}-${i}`, p = w.pick[k], ok = p === it.a; return <li key={k}><Rich as="p" className="ls-q" t={s.gap ? gap(it, ok) : it.q} />
      <div className="ls-opts">{(it.c ?? s.choices!).map(c => <button key={c} className={p === c ? (ok ? 'yes' : 'no') : ''} aria-pressed={p === c} disabled={ok} onClick={() => pick(k, it, c)}>{c}</button>)}</div>
      {p && !ok && <p className="ls-no" role="status">{fix ? s.miss : `Try again. ${s.hint ?? ''}`}</p>}
      {fix && ok && <><Text s={s} w={w} change={change} k={k} label="Write the correct sentence" /><Model t={it.m!} /></>}</li>; })}</ol></section>;
}

const Build = (p: Props) => { const e = p.s.example as { pieces: string; answer: string }; return <><div className="ls-card"><h3>Example</h3><p>{e.pieces}</p><Rich as="p" className="ls-say" t={`→ ${e.answer}`} /></div>
  <ol className="ls-rows">{p.s.items!.map((it, i) => <li key={it.q}><p className="ls-q">{it.q}</p><p className="ls-use">Use: {it.use!.map(u => <b key={u}>{u}</b>)}</p><Text {...p} k={`${p.s.id}-${i}`} label={p.s.long ? 'Your paragraph' : 'Your sentence'} rows={p.s.long ? 7 : 0} /><Model t={it.m!} /></li>)}</ol></>; };

/** Plays clips from /lessons, one after the other. */
function useClips() {
  const [now, setNow] = useState(''), [bad, setBad] = useState(false), a = useRef<HTMLAudioElement | null>(null), turn = useRef(0);
  const stop = () => { turn.current++; a.current?.pause(); setNow(''); };
  useEffect(() => () => { turn.current++; a.current?.pause(); }, []);
  const play = (list: string[]) => {
    stop(); setBad(false); const mine = turn.current, el = a.current ??= new Audio();
    const go = (i: number) => { if (turn.current !== mine) return; if (i >= list.length) return setNow(''); setNow(list[i]); el.src = `/lessons/${list[i]}.mp3`; el.onended = () => go(i + 1); el.onerror = () => { if (turn.current === mine) { setBad(true); setNow(''); } }; el.play().catch(() => { if (turn.current === mine) { setBad(true); setNow(''); } }); };
    go(0);
  };
  return { now, play, stop, problem: bad ? <p className="ls-no" role="status">The sound did not play. Check your internet, then press play again.</p> : null };
}

const Listen = (p: Props) => { const { s } = p, { now, play, stop, problem } = useClips(), id = (i: number) => `5-${s.id}-${i}`; return <>
  <div className="ls-card"><h3>Symbols</h3><ul className="ls-signs">{s.symbols!.map(([a, b]) => <li key={a}><b>{a}</b> {b}</li>)}</ul></div>
  <p><button className="gm-go" onClick={() => (now ? stop() : play(s.items!.map((_, i) => id(i))))}>{now ? 'Stop' : `Play all ${s.items!.length} sentences`}</button></p>{problem}
  <ol className="ls-rows">{s.items!.map((it, i) => <li key={it.q} className={now === id(i) ? 'now' : ''}><button className="gm-soft" onClick={() => play([id(i)])}>Play sentence {i + 1}</button><Text {...p} k={`${s.id}-${i}`} label="Your key words" /><Model t={it.m!} name="model key words" /><Model t={it.q} name="the sentence" /></li>)}</ol></>; };

/** Prepare, beep, speak and listen back. The recording stays on this page. Without a microphone the clock still works. */
function Talk({ prep = 0, seconds, onStart }: { prep?: number; seconds: number; onStart?: () => void }) {
  const voice = useVoice(), [phase, setPhase] = useState<'idle' | 'prep' | 'beep' | 'speak'>('idle'), [left, setLeft] = useState(0), run = useRef(0), { start, stop } = voice;
  useEffect(() => () => { run.current++; closeTone(); }, []);
  const speak = async () => { const mine = run.current; setPhase('beep'); await startTone(); if (run.current !== mine) return; await start(); if (run.current !== mine) return stop(); setLeft(seconds); setPhase('speak'); };
  const begin = () => { onStart?.(); run.current++; wakeTone(); if (prep) { setLeft(prep); setPhase('prep'); } else void speak(); };
  const end = () => { run.current++; stop(); setPhase('idle'); };
  const ring = useRef(() => {}); ring.current = () => (phase === 'prep' ? void speak() : end());
  useEffect(() => { if (phase !== 'prep' && phase !== 'speak') return; const until = Date.now() + (phase === 'prep' ? prep : seconds) * 1000; const t = setInterval(() => { const n = Math.ceil((until - Date.now()) / 1000); setLeft(Math.max(0, n)); if (n <= 0) { clearInterval(t); ring.current(); } }, 200); return () => clearInterval(t); }, [phase, prep, seconds]);
  return <div className={`ls-card ls-talk ${phase}`}><p className="ls-phase" role="status">{phase === 'idle' ? `${prep ? `Prepare ${prep} seconds, then speak` : 'Speak'} ${seconds} seconds` : phase === 'prep' ? 'Prepare' : phase === 'beep' ? 'Get ready' : 'Speak now'}</p><p className="ls-clock" aria-hidden="true">{phase === 'idle' ? prep || seconds : phase === 'beep' ? '…' : left}</p>
    <div className="gm-row">{phase === 'prep' && <button className="gm-soft" onClick={() => void speak()}>Speak now</button>}<button className="gm-go" onClick={phase === 'idle' ? begin : end}>{phase === 'idle' ? (voice.take ? 'Record again' : 'Start') : 'Stop'}</button></div>
    {voice.problem && <p className="ls-no" role="status">{voice.problem} You can still practise with the clock.</p>}
    {voice.take && phase === 'idle' && <><audio controls src={voice.take.url} aria-label="Your recording" /><p className="ls-note">Only you can hear this. It is gone when you leave this step.</p></>}</div>;
}

function Speak(p: Props) {
  const { s } = p, [q, setQ] = useState(0), m = s.model as { q: string; short: string; good: string } | undefined;
  return <>{m && <div className="ls-card"><h3>{m.q}</h3><p>Too short: <s>{m.short}</s> {s.shortNote}</p><Rich as="p" t={`✓ ${m.good}`} /></div>}
    {s.starters && <div className="ls-box"><h3>Sentence starters</h3><ul className="ls-signs">{s.starters.map(x => <li key={x}>{x}</li>)}</ul></div>}
    <div className="ls-cue"><p>Question {q + 1} of {s.questions!.length}</p><h2>{s.questions![q]}</h2><button className="gm-soft" onClick={() => setQ((q + 1) % s.questions!.length)}>Next question</button></div>
    <Talk key={q} seconds={s.seconds!} /><Checks {...p} />{s.chart && <><ChartCard c={s.chart} /></>}</>;
}
const Frames = ({ list, title }: { list: string[]; title: string }) => <div className="ls-box"><h3>{title}</h3><ul className="ls-list">{list.map(f => <li key={f}>{f}</li>)}</ul></div>;

function Retell(p: Props) {
  const { s } = p, { now, play, stop, problem } = useClips(), many = s.lines!.length > 1, clip = (i: number) => `${s.id === 'pte' ? 7 : 5}-${s.id}-${i}`;
  return <><div className="ls-card"><div className="ls-opts"><button className="gm-go" onClick={() => (now ? stop() : play(s.lines!.map((_, i) => clip(i))))}>{now ? 'Stop' : many ? 'Play the discussion' : 'Play the talk'}</button>{many && s.lines!.map((l, i) => <span key={l.who} className={`ls-who ${now === clip(i) ? 'now' : ''}`}>{l.who}</span>)}</div>{problem}
    <Text {...p} k={`${s.id}-notes`} label="Your key words" rows={4} /><Model t={s.keys!} name="model key words" /><Model t={s.lines!.map(l => (many ? `<b>${l.who}:</b> ${l.text}` : l.text)).join('<br>')} name="the full text" /></div>
    {s.frames && <Frames list={s.frames} title="Useful phrases" />}<Talk prep={s.prep} seconds={s.speak!} onStart={stop} /><Checks {...p} /><Model t={s.model as string} /></>;
}
const Describe = (p: Props) => <><Frames list={p.s.frames!} title="Structure" /><div className="ls-card"><Text {...p} k={`${p.s.id}-notes`} label={p.s.write ? 'Write your 4 sentences' : 'Your notes (key words only)'} rows={p.s.write ? 7 : 3} /></div>{p.s.prep && <Talk prep={p.s.prep} seconds={p.s.speak!} />}<Checks {...p} /><Model t={p.s.model as string} /></>;

function Story(p: Props) {
  const { s } = p, [m, setM] = useState(0), [, prep, seconds] = s.modes![m];
  return <><div className="ls-cue"><h2>{s.cue!.h}</h2><p>You should say:</p><ul>{s.cue!.say.map(x => <li key={x}>{x}</li>)}</ul></div>
    <ol className="ls-cards">{s.frame!.map(([a, b, c]) => <li key={a}><h3>{a}</h3><p>{b}</p><p className="ls-eg">{c}</p></li>)}</ol>
    <div className="ls-card"><Text {...p} k={`${s.id}-notes`} label="Your key words (not full sentences)" ph="who, when, where, what I did, best part, feeling" rows={4} /></div>
    <div className="ls-opts">{s.modes!.map(([name], i) => <button key={name} className={i === m ? 'yes' : ''} aria-pressed={i === m} onClick={() => setM(i)}>{name}</button>)}</div><p>{s.goal}</p>
    <Talk key={m} prep={prep} seconds={seconds} /><Checks {...p} /><Model t={`${s.model as string}<br><br>The / marks show the chunks. About 1 minute at a steady speed.`} /></>;
}

/** Speak, listen back and count the um and ah. */
function Count({ s, w, change, topic, seconds }: Props & { topic: string; seconds: number }) {
  const n = w.count[s.id], before = s.compare ? w.count[s.compare] : undefined, set = (v: number) => change(x => ({ count: { ...x.count, [s.id]: Math.max(0, v) } }));
  return <><div className="ls-cue"><p>Your topic</p><h2>{topic}</h2></div><Talk seconds={seconds} />
    <div className="ls-card ls-count"><h3>How many fillers?</h3><p>Play your recording and tap + for every um, ah, like or repeated word.</p><div className="ls-opts"><button onClick={() => set((n ?? 0) - 1)} disabled={!n} aria-label="One less">−</button><b role="status">{n ?? '?'}</b><button onClick={() => set((n ?? 0) + 1)} aria-label="One more">+</button>{n === undefined && <button onClick={() => set(0)}>I had none</button>}</div>
      {s.compare && n !== undefined && (before === undefined ? <p>You have no count in step 1 yet.</p> : <p><b>Step 1: {before}. Now: {n}.</b> {n < before ? 'Fewer fillers than at the start. Well done!' : n === before ? 'The same as at the start. Keep practising with the homework.' : 'More than at the start: slow down and use silent pauses.'}</p>)}</div></>;
}

function Pace({ s, w, change }: Props) {
  const { now, play, stop, problem } = useClips(), it = s.items![0], k = `${s.id}-0`, p = w.pick[k], [read, setRead] = useState<{ wpm: number; i: number } | null>(null);
  useEffect(() => { if (!read) return; const words = s.reader![read.i].split(' ').length, t = setTimeout(() => setRead(read.i + 1 < s.reader!.length ? { ...read, i: read.i + 1 } : null), words * 60000 / read.wpm + 450); return () => clearTimeout(t); }, [read, s.reader]);
  return <><div className="ls-card"><h3>Which speed is best?</h3><p className="ls-q">“{it.q}”</p>{it.c!.map(c => <div key={c} className="ls-opts"><button className="ls-play" onClick={() => (now === `7-speed-${c}` ? stop() : play([`7-speed-${c}`]))}>{now === `7-speed-${c}` ? 'Stop' : `Play ${c}`}</button><button className={p === c ? (c === it.a ? 'yes' : 'no') : ''} aria-pressed={p === c} onClick={() => change(x => ({ pick: { ...x.pick, [k]: c }, first: k in x.first ? x.first : { ...x.first, [k]: c === it.a } }))}>{c} is best</button></div>)}{problem}{p && <p className={p === it.a ? 'ls-yes' : 'ls-no'} role="status">{s.feedback![p]}</p>}</div><Cards s={s} />
    <div className="ls-card"><h3>Pace reader</h3><p>Read aloud. Say each chunk while it is yellow, and pause when it moves on.</p><p className="ls-reader">{s.reader!.map((c, i) => <span key={c} className={read?.i === i ? 'now' : ''}>{c} </span>)}</p><div className="ls-opts">{s.paces!.map(([name, wpm]) => <button key={name} onClick={() => setRead(read?.wpm === wpm ? null : { wpm, i: 0 })}>{read?.wpm === wpm ? 'Stop' : `Start ${name.toLowerCase()}`}</button>)}</div></div></>;
}

function Chunk({ s, w, change }: Props) {
  const [said, setSaid] = useState<Record<string, string>>({});
  return <section><div className="ls-top"><h2>Tap where you pause</h2><p role="status">{s.items!.filter((_, i) => w.tick[`${s.id}-${i}`]).length} of {s.items!.length} right</p></div>
    <ol className="ls-rows">{s.items!.map((it, n) => { const k = `${s.id}-${n}`, { words } = chunks(it.q), cut = w.cut[k] ?? [], ok = w.tick[k];
      return <li key={k}><p className="ls-cut">{words.map((x, i) => <span key={i}>{x}{i < words.length - 1 && <button className={cut.includes(i) ? 'on' : ''} aria-pressed={cut.includes(i)} aria-label={`Pause after ${x}`} onClick={() => { setSaid({ ...said, [k]: '' }); change(o => { const c = o.cut[k] ?? []; return { cut: { ...o.cut, [k]: c.includes(i) ? c.filter(y => y !== i) : [...c, i] }, tick: { ...o.tick, [k]: false } }; }); }}>{cut.includes(i) ? '/' : ''}</button>}</span>)}</p>
        {ok ? <p className="ls-yes" role="status">Yes! Now say it with stress: <b>{it.m}</b></p> : <><button className="gm-soft" onClick={() => { const bad = pauseProblem(it.q, cut); setSaid({ ...said, [k]: bad }); if (!bad) change(o => ({ tick: { ...o.tick, [k]: true } })); }}>Check</button>{said[k] && <p className="ls-no" role="status">{said[k]}</p>}</>}</li>; })}</ol></section>;
}

const ChartCard = ({ c }: { c: Chart }) => <figure className="ls-card ls-chart"><figcaption>{c.title}</figcaption><Draw c={c} /><p className="ls-note">Made-up numbers for practice.</p>{c.say && <p><b>{c.say}</b></p>}{c.answer && <Model t={c.answer} />}{c.note && <p>{c.note}</p>}</figure>;
function Draw({ c }: { c: Chart }) {
  const W = 480, H = 250, base = H - 34, names = c.cats ?? (c.bars ?? c.points!).map(b => b[0]), sets = c.series ?? [{ name: '', vals: (c.bars ?? c.points!).map(b => b[1]) }], top = c.max ?? Math.max(...sets.flatMap(x => x.vals)), y = (v: number) => base - (v / top) * (base - 34), slot = W / names.length, wide = Math.min(74, (slot * .76) / sets.length);
  return <><svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`${c.title}. ${sets.map(x => `${x.name ? `${x.name}: ` : ''}${names.map((n, i) => `${n} ${x.vals[i]}${c.unit ?? ''}`).join(', ')}`).join('. ')}`}><line x1="0" x2={W} y1={base} y2={base} />
    {c.kind === 'line' ? <><polyline points={sets[0].vals.map((v, i) => `${slot * (i + .5)},${y(v)}`).join(' ')} />{sets[0].vals.map((v, i) => <g key={i}><circle cx={slot * (i + .5)} cy={y(v)} r="5" /><text x={slot * (i + .5)} y={y(v) - 13}>{v}</text></g>)}</> : sets.map((x, n) => x.vals.map((v, i) => { const left = slot * (i + .5) + wide * (n - sets.length / 2); return <g key={`${n}-${i}`}><rect className={`set${n}`} x={left + 1} y={y(v)} width={wide - 2} height={base - y(v)} rx="4" /><text x={left + wide / 2} y={y(v) - 8}>{v}{c.unit}</text></g>; }))}
    {names.map((n, i) => <text key={n} x={slot * (i + .5)} y={H - 10}>{n}</text>)}</svg>{c.series && <p className="ls-key">{c.series.map((x, n) => <span key={x.name}><i className={`set${n}`} />{x.name}</span>)}</p>}</>;
}

export const Bank = () => <details className="ls-card ls-bank"><summary>Word bank: words for charts, maps and pictures</summary>{BANK.map(([t, rows]) => <details key={t}><summary>{t}</summary><dl>{rows.map(([use, words, eg]) => <div key={use}><dt>{use}</dt><dd><b>{words}</b><span>{eg}</span></dd></div>)}</dl></details>)}</details>;
