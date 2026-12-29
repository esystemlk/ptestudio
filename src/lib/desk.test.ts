import test from 'node:test';
import assert from 'node:assert/strict';
import { cleanGrant, DAY, extend, improvement, isLifetime, LIFETIME, mockState, payment, today, totals } from './desk.ts';

const now = Date.UTC(2026, 11, 29, 9);
test('giving access never shortens what a student has', () => {
  assert.equal(extend(0, 7, now), now + 7 * DAY);
  assert.equal(extend(now + 30 * DAY, 7, now), now + 37 * DAY);
  assert.equal(extend(now - DAY, 7, now), now + 7 * DAY);
  assert.equal(extend(LIFETIME, 30, now), LIFETIME);
  assert.ok(isLifetime(extend(0, 'lifetime', now)) && !isLifetime(now + 400 * DAY) && !isLifetime(null));
});
test('only sensible grants pass', () => {
  assert.deepEqual(cleanGrant({ access: 'all', days: 30 }), { access: 'all', days: 30, mocks: 0 });
  assert.deepEqual(cleanGrant({ access: 'practice', days: 'lifetime', mocks: 2 }), { access: 'practice', days: 'lifetime', mocks: 2 });
  assert.deepEqual(cleanGrant({ access: 'none', mocks: 3 }), { access: 'none', days: 0, mocks: 3 });
  for (const bad of [null, {}, { access: 'none' }, { access: 'all' }, { access: 'all', days: 0 }, { access: 'all', days: 1.5 }, { access: 'all', days: 5000 }, { access: 'all', days: 7, mocks: -1 }, { access: 'admin', days: 7 }]) assert.equal(typeof cleanGrant(bad), 'string');
});
test('live, left, marking and stuck mocks', () => {
  const a = { status: 'in_progress', current: 3, createdAt: now - 6e5, questionStartedAt: now - 3e4, questionEndsAt: now + 3e4, partEndsAt: now + 9e5, expiresAt: now + 9e6 };
  assert.equal(mockState(a, now), 'live');
  assert.equal(mockState({ ...a, questionEndsAt: now - 61_000 }, now), 'left');
  assert.equal(mockState({ ...a, status: 'submitted' }, now), 'marking');
  assert.equal(mockState({ ...a, status: 'submitted', questionStartedAt: now - 16 * 60_000 }, now), 'stuck');
  assert.equal(mockState({ ...a, status: 'scored' }, now), 'scored');
});
test('improvement compares the first five scores with the latest five', () => {
  const rows = [40, 42, 44, 46, 48, 60, 62, 64, 66, 68].map((score, i) => ({ type: 'swt', score, at: i })).reverse();
  const [a] = improvement(rows);
  assert.deepEqual([a.name, a.count, a.first, a.latest, a.change], ['Summarize Written Text', 10, 44, 64, 20]);
  assert.equal(improvement(rows.slice(0, 3))[0].change, null);
});
test('payments keep rupees and dollars apart and leave out refunds', () => {
  const p = (o: object) => payment('x', { type: 'universal_credits', paymentStatus: 'success', paymentAmount: 10, ...o }, 'A');
  assert.deepEqual(totals([p({ currency: 'USD' }), p({ paymentAmount: 1500 }), p({ paymentStatus: 'chargedback', currency: 'USD' })]), { USD: 10, LKR: 1500 });
  assert.equal(p({}).pte, true); assert.equal(p({ type: 'ielts_course' }).pte, false);
});
test('today starts at midnight in Sri Lanka', () => assert.equal(new Date(today(now)).toISOString(), '2026-12-28T18:30:00.000Z'));
