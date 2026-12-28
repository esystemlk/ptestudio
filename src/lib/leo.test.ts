import test from 'node:test';
import assert from 'node:assert/strict';
import { leoSays, TIPS } from './leo.ts';
import { balances, hasPlan, isPaid, poolsFor } from './credits.ts';
import { isTraining, moveUp } from './progress.ts';
import { tasks } from './tasks.ts';

const f = (...rows: [string, number, number, string?][]) => ({ score: '', feedback: { score: 1, max: 1, title: '', lists: [], notes: [], rows: rows.map(([name, score, max, comment]) => ({ name, score, max, comment })) } });
test('Leo names the weakest part, or praises', () => {
  assert.match(leoSays(f(['Content', 80, 90], ['Oral fluency', 40, 90, 'You stop too often. Try longer groups.'])).text, /^Oral fluency .*40 out of 90\. You stop too often\.$/);
  assert.equal(leoSays(f(['Grammar', 2, 2], ['Content', 4, 4])).pose, 'celebrate');
  assert.equal(leoSays({ score: '3/3', feedback: null }).pose, 'celebrate');
  assert.match(leoSays({ score: '4/5', feedback: null }).text, /lost 1 mark of 5/);
  assert.match(leoSays({ score: '0/1', feedback: null }).text, /Not right/);
  assert.deepEqual(tasks.filter(t => !TIPS[t.id]), []);
});
test('free, credits and package', () => {
  const now = Date.now(), free = balances({}), some = balances({ universalPaidCredits: 3 }), old = balances({ essayPaidCredits: 1 }), plan = balances({ universalMonthlyExpiry: now + 1e6 }), over = balances({ universalMonthlyExpiry: now - 1 });
  assert.deepEqual([free, some, old, plan, over].map(isPaid), [false, true, true, true, false]);
  assert.deepEqual([free, some, old, plan, over].map(hasPlan), [false, false, false, true, false]);
  const can = (b: typeof free, id: string) => poolsFor(b, tasks.find(t => t.id === id)!).some(c => c.unlimited || c.paid > 0);
  assert.deepEqual([can(free, 'write-essay'), can(old, 'write-essay'), can(old, 'read-aloud'), can(some, 'read-aloud')], [false, true, false, true]);
});
test('free training moves to the account once the student pays', () => {
  assert.equal(isTraining({ xp: 1, scores: {} }), true);
  assert.equal(isTraining({ avatar: 1 }), false);
  assert.equal(isTraining({}), false);
  assert.deepEqual(moveUp({ xp: 10, saved: ['a'] }, { xp: 30, saved: ['a', 'b'] }), { xp: 30, saved: ['a', 'b'] });
  assert.deepEqual(moveUp({ xp: 50, saved: ['a'] }, { xp: 30, saved: ['b'] }), { saved: ['a', 'b'] }); // practised more on another device
});
