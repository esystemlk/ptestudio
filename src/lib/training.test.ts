import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import test from 'node:test';
import { allAsked, askedFor, checklist, clips, compare, daily, heardWell, PARTS, partFor, ready, remember, stops, type Memory } from './training.ts';
import { times } from './training-times.ts';

test('every training question can be answered and every clip exists', () => {
  const all = allAsked(); assert.equal(new Set(all.map(a => a.key)).size, all.length);
  for (const c of clips()) assert.ok(existsSync(`public/training/audio/${c.id}.mp3`), c.id);
  for (const { key, step: s } of all) {
    if ('clip' in s) assert.ok(clips().some(c => c.id === s.clip), key);
    if (s.k === 'play' && s.item.k === 'drop') { assert.equal(s.item.text.split('{}').length, 2, key); assert.equal(new Set(s.item.options).size, 3, key); }
    if (s.k === 'play' && s.item.k === 'link') assert.ok(s.item.pairs.length === 4 && s.item.pairs.every(p => p.length === 2 && p[1]), key);
    if (s.k === 'ear' || s.k === 'read') assert.equal(new Set(s.options).size, s.options.length, key);
    if (s.k === 'stress') assert.ok(s.strong >= 0, key);
    if (s.k === 'notes') { assert.ok(s.notes[0].split(/\s+/).length <= s.max + 2, `${key} ${s.notes[0]}`); assert.equal(s.again.split(/\. /).length, 3, key); }
    if (s.k === 'flow') { const [secs, w] = times[s.clip]; assert.equal(w.length, s.groups.join(' ').split(' ').length, key); assert.ok(w.every((t, i) => t < secs && t >= (w[i - 1] ?? 0)), key); }
  }
  for (const p of PARTS) for (const t of [p.practice]) assert.equal(partFor(t)?.id, p.id);
  assert.deepEqual([askedFor(''), askedFor('words'), askedFor('words-x'), askedFor('x-easy')], [[], [], [], []]);
});
test('a mistake comes back after 1, 3 and 7 days', () => {
  let m: Memory = remember({}, 'words-easy:0', false, '2027-01-30');
  assert.equal(m['words-easy:0'].on, '2027-01-31'); assert.equal(ready(m, '2027-01-30').length, 0); assert.equal(ready(m, '2027-01-31').length, 1);
  assert.equal(remember(m, 'words-easy:0', true, '2027-01-30'), m);
  m = remember(m, 'words-easy:0', true, '2027-01-31'); assert.equal(m['words-easy:0'].on, '2027-02-03');
  m = remember(m, 'words-easy:0', true, '2027-02-04'); assert.equal(m['words-easy:0'].on, '2027-02-11');
  assert.deepEqual(remember(m, 'words-easy:0', true, '2027-02-11'), {}); assert.deepEqual(remember({}, 'x', true, '2027-01-01'), {});
});
test('Daily 10 has ten different short questions, more from weak parts', () => {
  for (let i = 0; i < 50; i++) { const m: Memory = { 'ears-easy:1': { on: '2027-01-01', n: 0 } }, d = daily({}, m); assert.equal(new Set(d.map(x => x.key)).size, 10); assert.equal(d.filter(x => x.key.startsWith('ears-')).length, 3); assert.ok(d.some(x => x.key === 'ears-easy:1') && d.every(x => !['say', 'side', 'write', 'flow', 'notes'].includes(x.step.k))); }
});
test('a typed sentence is compared word by word', () => {
  const slips = (a: string, b: string) => compare(a, b).filter(h => h.slip).map(h => [h.word, h.typed, h.slip]);
  assert.deepEqual(slips('The shop opens at ten.', 'the shop opens at ten'), []);
  assert.deepEqual(slips('The shop opens at ten.', 'the shop open at ten'), [['opens', 'open', 'ending']]);
  assert.deepEqual(slips('He missed several classes.', 'he missed severel class'), [['several', 'severel', 'spelling'], ['classes', 'class', 'ending']]);
  assert.deepEqual(slips('It rained on Monday.', 'it rained monday'), [['on', undefined, 'missing']]);
  assert.deepEqual(slips('He likes hot soup.', 'he likes the hot soup'), [['', 'the', 'extra']]);
  assert.deepEqual(slips('He likes hot soup.', 'he likes cold soup'), [['hot', 'cold', 'wrong word']]);
  assert.equal(compare('He likes hot soup.', '').every(h => h.slip === 'missing'), true);
  assert.equal(heardWell(compare('He likes hot soup.', 'he like hot soup')), false);
});
test('long stops are found, short ones are not', () => {
  const say = (s: number) => Array(Math.round(s * 20)).fill(0.1), hush = (s: number) => Array(Math.round(s * 20)).fill(0.001);
  assert.deepEqual(stops([...hush(2), ...say(3), ...hush(0.6), ...say(3), ...hush(3)], 0.05).long, []);
  const r = stops([...hush(1), ...say(2), ...hush(1.5), ...say(2)], 0.05); assert.deepEqual(r.long, [{ secs: 1.5, at: 0.5 }]); assert.ok(Math.abs(r.spoke - 4) < 0.1);
  assert.deepEqual(stops([], 0.05), { spoke: 0, long: [] });
});
test('the writing list checks form', () => {
  const s = askedFor('writing-easy').at(-1)!.step; if (s.k !== 'write') throw new Error('write');
  assert.ok(checklist(`${'City buses should be free because people need them. '.repeat(5)}`.trim(), s.topic).every(c => c.ok)); assert.ok(!checklist('Free buses', s.topic).some(c => c.ok && !/paragraph/.test(c.name)));
});
