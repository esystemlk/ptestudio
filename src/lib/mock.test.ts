import test from 'node:test';
import assert from 'node:assert/strict';
import { answerText, clock, rightText } from './mock.ts';

test('mock answers read as words', () => {
  assert.equal(answerText({ type: 'reorder-paragraphs', answer: ['b', 'a'], source: { paragraphs: ['First', 'Second'], paragraphIds: ['a', 'b'] } }), '1. Second\n2. First');
  assert.equal(answerText({ type: 'highlight-incorrect-words', answer: [2, 0], source: { transcript: ['x', 'y', 'z'] } }), 'x, z');
  assert.equal(answerText({ type: 'highlight-correct-summary', answer: 's2', source: { summaries: [{ id: 's2', text: 'Two' }] } }), 'Two');
  assert.equal(answerText({ type: 'fill-blanks', answer: ['cat', ''], source: {} }), '1. cat\n2. (empty)');
  assert.equal(rightText({ correctSummaryId: 's1', summaries: [{ id: 's1', text: 'One' }] }), 'One');
  assert.deepEqual([clock(125000), clock(-5), clock(84 * 60000)], ['2:05', '0:00', '84:00']);
});
