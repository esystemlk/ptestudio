import assert from 'node:assert/strict';
import test from 'node:test';
import { asked, check, due, huntParts, isBuilt, lessons, readSeconds, review, score90, stars } from './grammar.ts';
import { allLevels, askedLevel, LEVELS, levels } from './grammar-levels.ts';

test('every grammar question can be answered', () => {
  assert.equal(lessons.length, 12);
  for (const l of lessons) {
    assert.deepEqual([l.play.length, l.pte.length], [15, 5], l.id);
    assert.deepEqual(l.see.map(t => t.at).sort(), l.see.map((_, i) => i), l.id);
    for (const x of [...l.play, ...l.pte]) {
      const name = JSON.stringify(x);
      assert.ok(x.why, name);
      if (x.k === 'drop' || x.k === 'bridge') assert.equal(x.text.split('{}').length, 2, name);
      if ('options' in x) assert.equal(new Set(x.options).size, x.options.length, name);
      if (x.k === 'fix') assert.ok(x.text.split(' ')[x.wrong] && x.text !== x.right, name);
      if (x.k === 'sort') assert.ok(x.words.every(([, b]) => x.baskets[b]) && x.baskets.every((_, b) => x.words.some(w => w[1] === b)), name);
      if (x.k === 'speed') assert.ok(x.cards.length === 10 && x.cards.every(([a, b]) => a !== b) && x.cards.filter(c => c[1]).length === 5, name);
      if (x.k === 'build') for (const a of x.alt ?? []) assert.deepEqual([...a].sort(), x.tiles.map((_, i) => i), name);
    }
  }
});
test('the sentence builder takes the other right orders too', () => {
  const x = lessons[0].play[0]; if (x.k !== 'build') throw new Error('build first');
  assert.ok(isBuilt(x, [0, 1, 2, 3]) && isBuilt(x, [3, 0, 1, 2]));
  assert.ok(!isBuilt(x, [1, 0, 2, 3]) && !isBuilt(x, [0, 1, 2]));
});
test('grammar stars', () => assert.deepEqual([undefined, 0, 45, 63, 81, score90(20, 20)].map(s => stars(s)), [0, 0, 1, 2, 3, 3]));
test('mistakes come back the next day until they are right', () => {
  const key = asked(lessons[3])[2].key, wrong = review({}, key, false, '2026-12-30');
  assert.deepEqual(due(wrong, '2026-12-30'), []);
  assert.deepEqual(due(wrong, '2026-12-31').map(q => q.key), [key]);
  assert.deepEqual(review(wrong, key, true, '2026-12-31'), {});
  assert.deepEqual(due({ 'old-lesson:99': '2026-01-01' }, '2026-12-31'), []);
});
test('the starting check has one question from every lesson', () => assert.deepEqual(check().map(q => q.key.split(':')[0]), lessons.map(l => l.id)));
test('every level has 10 questions that can be answered', () => {
  const size = { easy: [2, 6], medium: [7, 12], hard: [12, 20], hell: [8, 30] }, count = { easy: 2, medium: 3, hard: 4, hell: 4 };
  for (const id of Object.keys(levels)) {
    assert.ok(lessons.some(l => l.id === id));
    for (const v of LEVELS) {
      const list = askedLevel(`${id}-${v.id}`).map(q => q.item), kinds = list.map(x => x.k); assert.equal(list.length, 10, id + v.id);
      assert.ok((['rain', 'chain', 'link', 'hunt', 'type'] as const).every(k => kinds.includes(k)), `${id} ${v.id} ${kinds}`);
      for (const x of list) {
        const name = `${v.id} ${JSON.stringify(x)}`; assert.ok(x.why, name);
        const long = (n: number) => assert.ok(n >= size[v.id][0] && n <= size[v.id][1], `${n} words: ${name}`), differ = (o: string[]) => assert.equal(new Set(o).size, o.length, name);
        if (x.k === 'rain') { differ(x.words.map(w => w[0])); assert.ok(x.words.length >= 8 && x.words.filter(w => w[1]).length >= 4, name); }
        if (x.k === 'chain') { x.parts.forEach(differ); assert.ok(x.parts.some(p => p.length > 1), name); long(x.parts.map(p => p[0]).join(' ').split(' ').length); }
        if (x.k === 'link') { differ(x.pairs.map(p => p[0])); differ(x.pairs.map(p => p[1])); assert.ok(x.pairs.length >= 3 && x.pairs.every(p => p[0] && p[1]), name); }
        if (x.k === 'hunt') { const p = huntParts(x.text), bad = p.filter(q => q.options.length); bad.forEach(q => { differ(q.options); assert.equal(q.options.length, 3, name); }); assert.ok(bad.length >= (v.id === 'easy' ? 1 : 2), name); long(p.map(q => q.options[1] ?? q.text).join(' ').split(' ').length); }
        if (x.k === 'type') { assert.match(x.answer, /^[a-z]{2,13}$/, name); assert.equal(x.text.split('{}').length, 2, name); long(x.text.split(' ').length); }
        if (x.k === 'drop') { assert.equal(x.options.length, count[v.id], name); assert.equal(x.text.split('{}').length, 2, name); differ(x.options); long(x.text.split(' ').length); }
        if (x.k === 'pick') { assert.equal(x.options.length, count[v.id], name); differ(x.options); }
      }
    }
  }
  assert.deepEqual(askedLevel('order-nothing'), []); assert.deepEqual(askedLevel('nothing-easy'), []);
  const key = 'match-hell:3'; assert.deepEqual(due({ [key]: '2026-12-30' }, '2026-12-31', allLevels()).map(q => q.key), [key]);
});
test('Time Dial, Stack It and Squeeze It can be answered', () => {
  const all = allLevels(), size = { easy: [4, 8], medium: [8, 18], hard: [12, 26], hell: [15, 34] }, lines = { easy: 3, medium: 3, hard: 4, hell: 5 }; assert.equal(all.length, 480);
  for (const { key, item: x } of all) {
    const level = key.split(/[-:]/)[1] as keyof typeof size, name = `${key} ${JSON.stringify(x)}`;
    if (x.k === 'dial') for (const t of x.turns) { assert.ok(t.text.split('{}').length === 2 && [0, 1, 2].includes(t.when), name); assert.ok(t.options.length >= 2 && new Set(t.options).size === t.options.length, name); }
    if (x.k === 'stack') { assert.equal(x.lines.length, lines[level], name); assert.ok(x.lines.every((l, i) => /[.?]$/.test(l) && l.split('*').length === (i ? 3 : 1)), name); }
    if (x.k === 'squeeze') { const p = huntParts(x.text), n = x.text.split(' ').length; assert.ok(p.some(q => q.options.length) && p.every(q => q.options.length < 2), name); assert.ok(n >= size[level][0] && n <= size[level][1], `${n} ${name}`); }
    assert.ok(readSeconds(x) >= 20 && readSeconds(x) <= 60, name);
  }
  for (const k of ['dial', 'stack', 'squeeze']) assert.ok(all.filter(q => q.item.k === k).length >= 8, k);
});
