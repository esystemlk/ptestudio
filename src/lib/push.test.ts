import test from 'node:test';
import assert from 'node:assert/strict';
import { DAY, LIFETIME } from './desk.ts';
import { cleanNote, cleanOff, reminder, slDay, type About } from './push.ts';

const now = Date.UTC(2026, 11, 29, 13), none: About = { off: [], seen: now, exam: 0, plan: null, mocks: null };
const kind = (a: Partial<About>, at = now) => reminder({ ...none, ...a }, at)?.kind ?? null;
test('one reminder a day, the most important first', () => {
  assert.equal(kind({}), null);
  assert.deepEqual([1, 2, 3, 4, 7, 14, 15, 60].map(n => kind({ seen: now - n * DAY })), ['practice', null, 'practice', null, 'practice', 'practice', null, null]);
  assert.equal(kind({ seen: now - DAY, plan: now + DAY, exam: now + 3 * DAY }), 'exam');
  assert.equal(kind({ seen: now - DAY, plan: now + DAY, exam: now + 3 * DAY, off: ['exam'] }), 'plan');
  assert.equal(kind({ mocks: now + 3 * DAY }), 'plan');
  assert.equal(kind({ plan: LIFETIME, exam: now - DAY }), null);
  assert.equal(kind({ seen: now - DAY, off: ['practice'] }), null);
});
test('days are counted in Sri Lanka', () => {
  assert.equal(slDay(Date.UTC(2026, 11, 29, 18, 30)) - slDay(Date.UTC(2026, 11, 29, 18, 29)), 1);
  assert.match(reminder({ ...none, exam: Date.parse('2026-12-30') }, now)!.title, /tomorrow/);
  assert.equal(kind({ exam: Date.parse('2026-12-29') }), null);
});
test('a staff message is checked', () => {
  assert.deepEqual(cleanNote({ title: ' Hi ', body: 'Text', url: '/mocks', x: 1 }), { title: 'Hi', body: 'Text', url: '/mocks' });
  for (const bad of [null, {}, { title: 'a', body: 'b', url: 'https://bad.example' }, { title: 'a'.repeat(61), body: 'b', url: '/' }]) assert.equal(typeof cleanNote(bad), 'string');
  assert.deepEqual(cleanOff(['news', 'x', 'exam']), ['exam', 'news']); assert.deepEqual(cleanOff('news'), []);
});
