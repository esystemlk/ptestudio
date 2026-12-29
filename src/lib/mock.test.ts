import test from 'node:test';
import assert from 'node:assert/strict';
import { answerText, clock, questionTime, rightText } from './mock.ts';

test('mock answers read as words', () => {
  assert.equal(answerText({ type: 'reorder-paragraphs', answer: ['b', 'a'], source: { paragraphs: ['First', 'Second'], paragraphIds: ['a', 'b'] } }), '1. Second\n2. First');
  assert.equal(answerText({ type: 'highlight-incorrect-words', answer: [2, 0], source: { transcript: ['x', 'y', 'z'] } }), 'x, z');
  assert.equal(answerText({ type: 'highlight-correct-summary', answer: 's2', source: { summaries: [{ id: 's2', text: 'Two' }] } }), 'Two');
  assert.equal(answerText({ type: 'fill-blanks', answer: ['cat', ''], source: {} }), '1. cat\n2. (empty)');
  assert.equal(rightText({ correctSummaryId: 's1', summaries: [{ id: 's1', text: 'One' }] }), 'One');
  assert.deepEqual([clock(125000), clock(-5), clock(84 * 60000)], ['2:05', '0:00', '84:00']);
});

const times = [{ count: 2, part: 0, prepare: 25, respond: 40 }, { count: 1, part: 0, prepare: 0, respond: 1200 }, { count: 4, part: 1, prepare: 0, respond: 0 }];
test('each question has its own clock', () => {
assert.deepEqual(questionTime({ current: 2, partEndsAt: 9e6, questionStartedAt: 0, questionEndsAt: 1200000 }, times, 60000), { shared: false, total: 1200000, left: 1140000 }); // essay: its own 20 minutes
assert.deepEqual(questionTime({ current: 3, partEndsAt: 400000, questionStartedAt: 0, questionEndsAt: 400000 }, times, 30000), { shared: true, total: 100000, left: 70000 }); // reading: 4 share the section
assert.equal(questionTime({ current: 6, partEndsAt: 400000, questionStartedAt: 350000, questionEndsAt: 400000 }, times, 360000)!.left, 40000); // the last one gets all that is left
assert.equal(questionTime({ current: 7, partEndsAt: 1, questionStartedAt: 0, questionEndsAt: 1 }, times, 0), null);
});
