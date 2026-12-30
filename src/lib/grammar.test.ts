import assert from 'node:assert/strict';
import test from 'node:test';
import { asked, check, due, isBuilt, lessons, review, score90, stars } from './grammar.ts';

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
