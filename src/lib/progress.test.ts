import test from 'node:test';
import assert from 'node:assert/strict';
import { badges, currentStreak, dayKey, earn, type StudioState } from './progress.ts';

test('XP, daily mission bonus, streaks and the 14-day limit', () => {
  const on = (d: number) => new Date(2026, 11, d, 23, 30);
  let s: StudioState = {};
  for (const q of ['read-aloud:1', 'read-aloud:1', 'read-aloud:2']) s = earn(s, q, on(1));
  assert.equal(s.xp, 20); // a repeat on the same day earns nothing
  s = earn(s, 'read-aloud:3', on(1));
  assert.equal(s.xp, 50); // third one completes the mission: +10 +20
  s = earn(s, 'read-aloud:4', on(1));
  assert.equal(s.xp, 60); // the bonus is paid once
  s = earn(s, 'swt:1', on(2));
  assert.equal(currentStreak(s, on(3)), 2); // still alive the next day
  assert.equal(currentStreak(s, on(4)), 0);
  s = earn(s, 'swt:1', on(5));
  assert.equal(s.streak, 1);
  assert.equal(s.best, 2);
  for (let d = 6; d < 26; d++) s = earn(s, 'swt:1', on(d));
  assert.equal(Object.keys(s.days!).length, 14);
  assert.equal(dayKey(-1, new Date(2026, 0, 1)), '2025-12-31');
});

test('badges count the right tasks', () => {
  const kinds = { 'read-aloud': 'speaking', 'write-essay': 'writing', 'reading-mcq-single': 'reading' };
  const b = Object.fromEntries(badges({ done: { 'read-aloud': 3, 'write-essay': 2 }, best: 3, scores: { a: 79, b: 78 } }, kinds).map(x => [x.name, x]));
  assert.deepEqual([b['Speaking Star'].won, b['Essay Expert'].have, b['Good Habit'].won, b['High Scorer'].have, b.Explorer.have, b['Mock Test Master'].won], [true, 2, true, 1, 2, false]);
  assert.equal(new Set(Object.keys(b)).size, 20);
});
