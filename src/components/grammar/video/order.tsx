// Video 1, Sentence order. The words are cars, and an English sentence has four parking places.
import type { Kind } from '@/lib/grammar';
import { back, Camera, Draw, fall, inOut, mix, out, Ring, row, SIZE, spring, Text, textWidth, Tile, tileWidth, timeline, type Move, type Pose, type SceneProps, type Sound, type VideoFile } from './kit';

const { cue } = timeline('order'), LIME = '#c5f04a', SMALL = 0.62;
const NAMES = ['WHO', 'ACTION', 'WHERE', 'WHEN'], KINDS: Kind[] = ['noun', 'verb', 'other', 'adverb'], COLOURS = ['#ffc928', '#ff7cc4', '#fff', '#b99bff'], THREE: Kind[] = ['noun', 'verb', 'noun'];
// Each list is in the right order: who, action, where, when.
const ONE = ['she', 'goes', 'to work', 'every day'], TWO = ['She', 'works', 'in a bank', 'on Mondays'], MIXED = [3, 1, 0, 2];
const DROP = [cue(1, 'she'), cue(1, 'goes'), cue(1, 'to'), cue(1, 'every')], NAMED = [cue(4, 'who'), cue(5, 'action'), cue(6, 'where'), cue(7, 'when')], PARK = [cue(4, 'she'), cue(5, 'goes'), cue(6, 'to'), cue(7, 'every')];
const READ = [cue(8, 'she'), cue(8, 'goes'), cue(8, 'to'), cue(8, 'every')], AGAIN = [cue(10, 'she'), cue(10, 'works'), cue(10, 'in'), cue(10, 'on')];
const WRONG = cue(2, 'wrong'), LOT = cue(3) - 0.35, LEAVE = cue(9) - 0.3, RULE = cue(11) - 0.35, GAP = cue(11, 'before'), NEVER = cue(12, 'never');
const EXAM = cue(13) - 0.5, TYPE = cue(13, 'write', 1), TYPED = cue(14) - 0.15, CHECK = [cue(14, 'who'), cue(14, 'action'), cue(14, 'where'), cue(14, 'when')];
const TURN = cue(15) - 0.45, ASK = cue(15, 'usually'), HE = [cue(15, 'he'), cue(15, 'drinks'), cue(15, 'tea')], WAIT = cue(15, 'tea') + 0.75, LAND = cue(16, 'usually'), GOOD = cue(17);
const HEARD = ['My sister', 'studies', 'in the library', 'every evening.'], HABIT = ['Never', 'always', 'usually'];

const sounds: [number, Sound][] = [
  ...DROP.map((at): [number, Sound] => [at, 'thud']), [WRONG, 'wrong'], [LOT, 'whoosh'],
  ...NAMED.map((at): [number, Sound] => [at, 'pop']), ...PARK.flatMap((at): [number, Sound][] => [[at - 0.25, 'whoosh'], [at + 0.2, 'snap']]), [READ[3] + 0.45, 'chime'],
  [LEAVE, 'whoosh'], ...AGAIN.map((at): [number, Sound] => [at + 0.12, 'snap']), [RULE, 'whoosh'], ...HABIT.map((w): [number, Sound] => [cue(11, w), 'pop']), [GAP, 'whoosh'], [NEVER + 0.1, 'snap'], [cue(12, 'meat') + 0.4, 'chime'],
  [EXAM, 'whoosh'], ...[0, 1, 2, 3, 4, 5, 6, 7].map((n): [number, Sound] => [TYPE + n * 0.22, 'tick']), ...CHECK.map((at): [number, Sound] => [at, 'pop']), [CHECK[3] + 0.5, 'chime'],
  [TURN, 'whoosh'], [ASK, 'pop'], ...HE.map((at): [number, Sound] => [at, 'thud']), ...[0, 1, 2, 3, 4].map((n): [number, Sound] => [WAIT + n, 'tick']), [LAND + 0.1, 'snap'], [LAND + 0.7, 'chime'], [cue(17, 'play'), 'pop'],
];

function Scene({ m, wide }: SceneProps) {
  const { t } = m, { w, h } = SIZE[wide ? 'wide' : 'tall'], shake = m.shake(WRONG, 0.7, 20);
  /** The middle of parking place i. */
  const bay = (i: number) => (wide ? { x: [202, 507, 867, 1302][i], y: 410 } : { x: 600, y: 185 + i * 210 }), half = [130, 155, 185, 230];
  const cam = m.path({ x: w / 2, y: h / 2, s: 1.1 }, [0, { s: 1 }, 2.4, out], [WRONG, { s: 1.03 }, 0.25, out], [LOT, { s: 1 }, 0.7, inOut],
    ...NAMED.map((at, i): Move => [at - 0.2, wide ? { x: mix(w / 2, bay(i).x, 0.05), y: 440, s: 1.06 } : { x: 455, y: 588 + i * 14, s: 1.05 }, 0.75, inOut]), [READ[0] - 0.45, { x: w / 2, y: wide ? 400 : 510, s: 1.04 }, 0.7, inOut],
    [LEAVE, { y: h / 2, s: 1 }, 0.6, inOut], [AGAIN[0], { s: 1.04, y: wide ? 400 : 510 }, 2.4, inOut], [RULE, { x: w / 2, y: h / 2, s: 1 }, 0.5, inOut], [GAP, { s: 1.08 }, 1.4, inOut], [EXAM, { s: 1 }, 0.5, inOut], [CHECK[0] - 0.2, { s: 1.04 }, 2.6, inOut], [TURN, { s: 1 }, 0.4, inOut], [WAIT, { s: 1.06 }, 5, inOut], [LAND, { s: 1.05 }, 0.3, back], [GOOD, { s: 1.02 }, 0.8, inOut]);
  cam.y += m.float(4, 0.4);

  return <><Camera p={{ ...cam, x: cam.x + shake }} wide={wide}>
    {t < RULE + 0.7 && Parking()}
    {t < LEAVE + 0.9 && ONE.map((word, i) => Car(word, i))}
    {t > LEAVE && t < RULE + 0.8 && TWO.map((word, i) => { const b = bay(i), at = AGAIN[i], mixed = [2, 0, 3, 1], spot = mixed.indexOf(i), out: Partial<Pose> = wide ? { y: -260 } : { x: -400 }, small = wide ? SMALL : 0.5, home = { x: row(mixed.map(n => TWO[n]), 74 * small, w / 2, 20)[spot], y: wide ? 725 : 1075 };
      const p = m.path({ x: home.x, y: h + 200, s: small }, [LEAVE + 0.45 + spot * 0.09, { y: home.y }, 0.5, back], [at - 0.24, wide ? { x: b.x, s: 0.9 } : { y: b.y, s: 0.9 }, 0.24, inOut], [at - 0.08, wide ? { y: b.y, s: 1 } : { x: b.x, s: 1 }, 0.38, back], [RULE + i * 0.04, out, 0.45, fall]);
      if (t < at - 0.24) p.y += m.float(5, 1.4, spot); return <Tile key={word} size={74} kind={KINDS[i]} squash={m.hit(at + 0.18)} p={p}>{word}</Tile>; })}
    {t > WRONG - 0.1 && t < LOT + 0.5 && <Text stamp size={wide ? 170 : 134} colour="#ff9d92" p={m.path({ x: w / 2, y: wide ? 690 : 940, s: 2, r: -14, o: 0 }, [WRONG, { s: 1, r: -5, o: 1 }, 0.28, out], [LOT, { s: 0.4, o: 0 }, 0.3, fall])}>Wrong order</Text>}
    {t > RULE && t < EXAM + 0.6 && Never()}
    {t > EXAM && t < TURN + 0.6 && Dictation()}
    {t > TURN && Turn()}
  </Camera></>;

  // These are plain functions, not components: they run for every picture and keep nothing.

  /** Four places painted on the ground. Their lines are drawn, and turn lime when the sentence is right. */
  function Parking() {
    const gone = m.path({}, [RULE, wide ? { y: -1000 } : { x: -1000 }, 0.55, fall]);
    return <><Draw><g transform={`translate(${gone.x} ${gone.y})`}>{NAMES.map((_, i) => {
      const b = bay(i), draw = m.k(cue(3, 'parking') + i * 0.13, 0.5, inOut), won = Math.max(m.k(READ[i], 0.25) - m.k(LEAVE, 0.3), m.k(AGAIN[i] + 0.5, 0.25)), now = m.between(NAMED[i] - 0.2, (NAMED[i + 1] ?? READ[0]) - 0.2);
      const d = wide ? `M${b.x - half[i]} 610V145q0-25 25-25h${half[i] * 2 - 50}q25 0 25 25V610` : `M845 ${b.y - 92}H85q-25 0-25 25v134q0 25 25 25H845`;
      return <g key={i}><path d={d} fill={won ? LIME : COLOURS[i]} fillOpacity={won ? 0.22 * won : now ? 0.2 : 0} stroke="none" /><path d={d} fill="none" stroke={won > 0.5 ? LIME : '#fff'} strokeWidth={won > 0.5 ? 14 : 9} strokeLinecap="round" pathLength="1" strokeDasharray={`${draw} 1.1`} strokeOpacity={draw ? 1 : 0} /></g>; })}</g></Draw>
      {NAMES.map((name, i) => { const b = bay(i), on = m.k(NAMED[i], 0.55, spring), seen = m.k(cue(3, 'places') + i * 0.08, 0.3), later = NAMED[i + 1] ?? READ[0];
        const lit = t > READ[0] - 0.4 || m.between(NAMED[i], later);
        return <Text key={name} size={wide ? 62 : 54} colour={t < NAMED[i] ? '#cdbbf2' : COLOURS[i]} p={{ x: (wide ? b.x : 92 + textWidth(name, 54) / 2) + gone.x, y: (wide ? 212 : b.y) + gone.y, o: seen * (lit ? 1 : 0.55), s: mix(0.8, 1, on) + (m.calm ? 0 : Math.sin(Math.min(1, Math.max(0, (t - NAMED[i]) / 0.4)) * Math.PI) * (wide ? 0.4 : 0.15)) }}>{name}</Text>; })}</>;
  }

  /** One word of the first sentence: it drops in, waits below, then drives to its place. */
  function Car(word: string, i: number) {
    const spot = MIXED.indexOf(i), s = wide ? 1.14 : 1.16, b = bay(i), words = MIXED.map(n => ONE[n]);
    const start = wide ? { x: row(words, 74 * s, w / 2)[spot], y: 390 } : { x: row(words.slice(spot < 2 ? 0 : 2, spot < 2 ? 2 : 4), 74 * s, w / 2)[spot % 2], y: spot < 2 ? 380 : 620 };
    const line = { x: row(words, 74 * SMALL, w / 2, 22)[spot], y: wide ? 725 : 1075, s: SMALL }, turn = [-7, 5, -4, 8][i];
    const p = m.path({ ...start, y: -160, s }, [DROP[i] - 0.3, { y: start.y }, 0.3, fall], [WRONG, { r: turn, y: start.y + turn * 4 }, 0.4, back], [LOT + spot * 0.05, { ...line, r: 0 }, 0.6, back], [PARK[i] - 0.28, wide ? { x: b.x, s: 0.9 } : { y: b.y, s: 0.9 }, 0.3, inOut], [PARK[i] - 0.08, wide ? { y: b.y, s: 1 } : { x: b.x, s: 1 }, 0.42, back], [LEAVE + i * 0.06, wide ? { y: -260 } : { x: -400 }, 0.45, fall]);
    const right = cue(2, 'right') + spot * 0.09, wait = t > LOT + 0.8 && t < PARK[i] - 0.3;
    p.y += m.hop(right, 34, 0.35) + m.hop(READ[i], 56) + (wait ? m.float(5, 1.4, spot) : 0); p.x += t < LOT ? m.shake(WRONG, 0.7, 12) : 0;
    return <Tile key={word} size={74} kind={KINDS[i]} mood={m.between(WRONG, LOT + 0.25) ? 'bad' : ''} squash={m.hit(DROP[i], PARK[i] + 0.22)} p={p}>{i === 0 && t > PARK[0] ? 'She' : i === 3 && t < LOT ? 'Every day' : word}</Tile>;
  }

  /** The sentence opens, and "never" drops in before the action. Phones read it from top to bottom, like the parking places. */
  function Never() {
    const size = wide ? 98 : 92, all = ['She', 'never', 'eats', 'meat'], open = spots(all, size), shut = spots(['She', 'eats', 'meat'], size), from = [0, 2, 3], go: Move = [EXAM, { y: -300 }, 0.5, fall], opening: Move[] = open.map(o => [GAP, o, 0.45, back]);
    const slot = m.k(GAP, 0.4, back) - m.k(NEVER + 0.05, 0.1), eats = m.hop(cue(11, 'action'), 50), holeWide = tileWidth('never', size), tops = row(HABIT, 104, w / 2, 50), first = m.t >= NEVER - 0.3;
    return <><Draw o={slot}><rect x={open[1].x - holeWide / 2} y={open[1].y - size * 0.95} width={holeWide} height={size * 1.9} rx="28" fill="#fff" fillOpacity=".12" stroke="#fff" strokeWidth="8" strokeDasharray="26 20" strokeDashoffset={m.calm ? 0 : -t * 60} /></Draw>
      {from.map((to, n) => { const word = all[to], p = m.path({ ...shut[n], y: h + 200 }, [RULE + 0.15 + n * 0.08, { y: shut[n].y }, 0.55, back], opening[to], go); p.y += m.hop(cue(12, word), 44) + (n === 1 ? eats : 0); return <Tile key={word} size={size} kind={THREE[n]} squash={(n < 2 ? -m.hit(NEVER + 0.12) : 0) + (n === 1 ? m.hit(cue(11, 'action')) : 0)} p={p}>{word}</Tile>; })}
      <Text size={78} colour={COLOURS[1]} p={m.path(wide ? { x: open[2].x, y: open[2].y + 185, s: 0 } : { x: 645, y: open[2].y, s: 0 }, [cue(11, 'action'), { s: 1 }, 0.5, spring], [EXAM, { y: -200, o: 0 }, 0.45, fall])}>ACTION</Text>
      {HABIT.map((word, n) => { const home = wide ? { x: tops[n], y: 215 } : { x: 670, y: 130 + n * 165 }, big = wide ? 104 : 74, land: Move[] = wide ? [[NEVER - 0.24, { x: open[1].x }, 0.2, inOut], [NEVER - 0.12, { y: open[1].y, s: size / big }, 0.24, fall]] : [[NEVER - 0.24, { y: open[1].y }, 0.2, inOut], [NEVER - 0.12, { x: open[1].x, s: size / big }, 0.24, fall]];
        const p = m.path({ ...home, s: 0, r: -12 }, [cue(11, word), { s: 1, r: 0 }, 0.5, spring], ...(n ? [[NEVER - 0.1, { s: 0, o: 0 }, 0.3, fall] as Move] : [...land, go]));
        p.y += first ? (n ? 0 : m.hop(NEVER + 0.3, 44)) : m.float(7, 1.3, n) + m.hop(GAP + n * 0.08, 24); return <Tile key={word} size={big} kind="adverb" squash={n ? 0 : m.hit(NEVER + 0.12)} p={p}>{n === 0 && t > NEVER - 0.05 ? 'never' : word}</Tile>; })}</>;
  }
  /** Places of the words of a sentence: in a row, or in a column on a phone. */
  function spots(words: string[], size: number, gap = 0.3, middle = 620) { const xs = row(words, size, w / 2, size * gap), high = size * (1.95 + gap); return words.map((_, i) => (wide ? { x: xs[i], y: 530 } : { x: 296, y: middle + (i - (words.length - 1) / 2) * high })); }

  /** The answer box of the test. The words are typed, then each group gets its colour and its name. */
  function Dictation() {
    const p = m.path({ x: 0, y: h + 60, r: 3 }, [EXAM + 0.1, { y: 0, r: 0 }, 0.7, back], [TURN, { y: h + 200 }, 0.4, fall]), size = wide ? 92 : 82, left = wide ? 120 : 50, top = wide ? 60 : 60, all = HEARD.join(' '), wd = HEARD.map(x => textWidth(x, size)), apart = 70, tag = wide ? 58 : 48;
    const letters = m.calm ? (t > TYPE ? 99 : 0) : Math.floor(Math.max(0, ((t - TYPE) / (TYPED - TYPE)) * (all.length + 2)));
    const at = (i: number) => (wide ? { x: w / 2 - (wd[i < 2 ? 0 : 2] + wd[i < 2 ? 1 : 3] + apart) / 2 + (i % 2 ? wd[i - 1] + apart : 0), y: i < 2 ? 420 : 660 } : { x: left + 60, y: 375 + i * 205 }); let from = 0;
    return <div className="gv-layer" style={{ transform: `translate(${p.x}px,${p.y}px) rotate(${p.r}deg)` }}><div className="gv-paper" style={{ left, top, width: w - left * 2, height: wide ? 740 : 1060 }}><b style={{ fontSize: 56 }}>Write from Dictation</b><i>{Array.from({ length: wide ? 30 : 16 }, (_, n) => <u key={n} style={{ height: t > TYPE - 0.9 && t < TYPED ? (m.calm ? 40 : 16 + 66 * Math.abs(Math.sin(t * 7 + n * 1.7) * Math.sin(n * 0.9 + t * 2))) : 12 }} />)}</i></div>
      {HEARD.map((part, i) => { const { x, y } = at(i), seen = part.slice(0, Math.max(0, letters - from)), typing = t < CHECK[0] && letters >= from && letters <= from + part.length; from += part.length + 1; const on = m.k(CHECK[i], 0.45, spring);
        return <div key={part}>{on > 0 && <span className={`gv-mark ${KINDS[i]}`} style={{ left: x - 20, top: y - size * 0.72 + m.hop(CHECK[i], 22), width: (wd[i] + 40) * Math.min(1, on), height: size * 1.44 }} />}<span className="gv-typed" style={{ left: x, top: y + m.hop(CHECK[i], 22) + m.hop(cue(14, 'check') + i * 0.16, 18), fontSize: size }}>{seen}{typing && <em />}</span>
          <Text size={tag} colour="#1a1240" p={{ x: wide ? x + textWidth(NAMES[i], tag) / 2 : w - left - 40 - textWidth(NAMES[i], tag) / 2, y: wide ? y - 105 : y - (i === 3 ? 100 : 0), s: on, r: (1 - on) * -20 }}>{NAMES[i]}</Text></div>; })}
      <Draw><path d={wide ? 'M1330 130l40 40 80-86' : 'M745 124l24 24 50-56'} fill="none" stroke="#3f9a1c" strokeWidth="22" strokeLinecap="round" strokeLinejoin="round" pathLength="1" strokeDasharray={`${m.k(CHECK[3] + 0.5, 0.35)} 1.1`} strokeOpacity={t > CHECK[3] + 0.5 ? 1 : 0} /></Draw></div>;
  }

  /** "usually" looks at every gap while the ring counts, then drops into the right one. */
  function Turn() {
    const size = wide ? 98 : 92, all = ['He', 'usually', 'drinks', 'tea'], open = spots(all, size, 0.3, 570), shut = spots(['He', 'drinks', 'tea'], size, wide ? 0.95 : 0.64, 570), from = [0, 2, 3], end = cue(17, 'play'), side = (i: number) => (wide ? tileWidth(all[from[i]], size) / 2 : size * 0.97), axis = wide ? 'x' : 'y', edge = size * (wide ? 0.48 : 0.32);
    const gaps = [shut[0][axis] - side(0) - edge, (shut[0][axis] + side(0) + shut[1][axis] - side(1)) / 2, (shut[1][axis] + side(1) + shut[2][axis] - side(2)) / 2, shut[2][axis] + side(2) + edge];
    const look: Move[] = [0, 1, 2, 3, 2].map((n, i) => [WAIT + 0.15 + i * 0.95, wide ? { x: Math.max(280, Math.min(w - 280, gaps[n])) } : { y: gaps[n] }, 0.55, back]);
    const p = m.path(wide ? { x: w / 2, y: 290, s: 0, r: -10 } : { x: 690, y: 600, s: 0, r: -10 }, [ASK, { s: wide ? 1 : 0.84, r: 0 }, 0.5, spring], ...look, [LAND - 0.25, wide ? { x: open[1].x } : { y: open[1].y }, 0.25, inOut], [LAND - 0.12, { ...open[1], s: 1 }, 0.26, fall]);
    p.y += t < LAND - 0.3 ? m.float(8, 1.6) : m.hop(GOOD + 0.08, 50);
    const word = m.path({ x: w / 2, y: h / 2, s: 3, r: -8, o: 0 }, [TURN + 0.15, { s: 1, r: 0, o: 1 }, 0.35, back], [cue(15, 'where') - 0.1, { y: wide ? 105 : 90, s: 0.46 }, 0.5, inOut], [LAND, { y: -200 }, 0.4, fall]), say = wide ? { x: w / 2, y: 230 } : { x: 685, y: 570 };
    return <><Text size={wide ? 250 : 190} colour={LIME} p={word}>Your turn</Text>
      <Draw o={m.k(HE[2] + 0.4, 0.3) - m.k(LAND - 0.2, 0.15)}>{gaps.map((g, i) => { const near = m.calm ? 0 : Math.max(0, 1 - Math.abs(p[axis] - g) / 90); return <g key={i} transform={`translate(${wide ? g : 296} ${wide ? 530 : g + 7}) scale(${1 + near * 0.45})`}><circle r={size * 0.2} fill={near > 0.5 ? LIME : 'none'} stroke={LIME} strokeWidth="6" strokeDasharray={near > 0.5 ? undefined : '9 8'} /></g>; })}</Draw>
      {from.map((to, n) => { const q = m.path({ ...shut[n], y: -200 }, [HE[n] - 0.3, { y: shut[n].y }, 0.3, fall], [LAND - 0.2, open[to], 0.4, back]); q.y += m.hop(cue(16, all[to]), 36) + m.hop(GOOD + to * 0.08, 50); return <Tile key={to} size={size} kind={THREE[n]} squash={m.hit(HE[n]) - (n < 2 ? m.hit(LAND + 0.12) : 0)} p={q}>{all[to]}</Tile>; })}
      <Tile size={size} kind="adverb" squash={m.hit(LAND + 0.12)} p={p}>usually</Tile>
      <Draw o={m.k(LAND + 0.5, 0.05)}><path d={wide ? `M${open[0].x - side(0)} 690H${open[3].x + side(2)}` : `M46 ${open[0].y - 80}V${open[3].y + 80}`} stroke={LIME} strokeWidth="16" strokeLinecap="round" pathLength="1" strokeDasharray={`${m.k(LAND + 0.5, 0.5, inOut)} 1.1`} /></Draw>
      <Ring m={m} at={WAIT} x={wide ? w / 2 : 296} y={wide ? 770 : 1080} />
      <Text size={wide ? 140 : 120} colour={LIME} p={m.path({ ...say, s: 0, r: -8 }, [GOOD, { s: 1, r: 0 }, 0.6, spring], [end - 0.12, { s: 0 }, 0.12, fall])}>Good!</Text>
      <Text size={wide ? 140 : 72} p={m.path({ ...say, s: 0 }, [end, { s: 1 }, 0.6, spring])}>Now play!</Text></>;
  }
}
export default { Scene, sounds } satisfies VideoFile;
