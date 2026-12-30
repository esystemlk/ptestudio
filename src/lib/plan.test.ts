import test from 'node:test';
import assert from 'node:assert/strict';
import { daysLeft, makePlan, weekReport } from './plan.ts';
import { pickTest, SKILL_PLAN, skillCount } from './skill-test.ts';

const now = new Date(2026, 11, 30, 23, 30); // a Wednesday
const base = { exam: '', goal: 20, skills: {}, ai: true };

test('days to the exam', () => {
  assert.deepEqual([daysLeft('2026-12-30', now), daysLeft('2027-01-02', now), daysLeft('2026-12-29', now), daysLeft('', now)], [0, 3, null, null]);
});

test('the plan fits the time, follows the weak skill and ends at the exam', () => {
  for (const goal of [10, 20, 30]) for (const ai of [true, false]) for (const weak of ['speaking', 'writing', 'reading', 'listening']) {
    const p = makePlan({ ...base, goal, ai, weak }, now);
    for (const d of p.days.filter(d => d.kind === 'practice')) {
      assert.ok(d.items.length, `${goal} ${ai} ${weak} ${d.key} is empty`);
      assert.ok(d.items.reduce((n, i) => n + i.minutes, 0) <= goal);
      assert.ok(ai || d.items.every(i => !i.task.ai)); // free students never get a locked task
    }
    assert.deepEqual(p.days.filter(d => d.kind === 'mock').map(d => d.key), ['2027-01-02']); // Saturday
  }
  assert.equal(makePlan({ ...base, weak: 'reading', skills: { reading: 70, listening: 40 } }, now).focus, 'listening');
  assert.equal(makePlan({ ...base, weak: 'reading', skills: { listening: 40 } }, now).focus, 'reading');
  assert.deepEqual(makePlan({ ...base, exam: '2027-01-02' }, now).days.slice(0, 4).map(d => d.kind), ['mock', 'practice', 'light', 'exam']);
  assert.equal(makePlan({ ...base, exam: '2026-01-01' }, now).left, null);
});

test('the weekly report counts this week and the week before', () => {
  const r = weekReport({ days: { '2026-12-30': ['read-aloud:1', 'write-from-dictation:2'], '2026-12-24': ['read-aloud:1'], '2026-12-23': ['read-aloud:9'] }, scores: { 'read-aloud:1': 60, 'write-from-dictation:2': 90 } }, now);
  assert.deepEqual([r.questions, r.before, r.days], [3, 1, 2]);
  assert.deepEqual(r.skills[0], { id: 'speaking', n: 1, average: 60 });
  assert.equal(r.skills[2].average, null);
});

test('tests share no question and skip mock questions, predictions and missing sound', () => {
  const q = (id: string, more = {}) => ({ id, audioUrl: 'a', imageUrl: 'i', ...more });
  const banks = Object.fromEntries([...SKILL_PLAN.listening, ...SKILL_PLAN.speaking].map(s => [s.type, [q(`${s.type}__m1-1`), q('a', { prediction: true }), q('b', { group: 'prediction' }), ...Array.from({ length: 20 }, (_, i) => q(`${s.type}-${i + 10}`)), ...(s.look ? [q('0', { audioUrl: '' })] : [])]]));
  for (const kind of ['speaking', 'listening'] as const) {
    const ids = ['1', '2', '3', '4', '5'].flatMap(no => pickTest(kind, no, banks).map(x => x.q.id));
    assert.equal(ids.length, skillCount(kind) * 5);
    assert.equal(new Set(ids).size, ids.length);
    assert.ok(ids.every(id => /-\d\d$/.test(id) && !id.includes('__m')));
  }
});
