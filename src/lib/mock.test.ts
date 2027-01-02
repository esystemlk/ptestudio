import test from 'node:test';
import assert from 'node:assert/strict';
import { clock } from './mock.ts';
import { byType, compare, fullMarks, minutes, mistakes, place, sections, statusOf, where, type ExamTask, type ReviewRow } from '../components/mock/exam/rules.ts';

test('the clock reads as minutes and seconds', () => assert.deepEqual([clock(125000), clock(-5), clock(84 * 60000)], ['2:05', '0:00', '84:00']));

const t = (type: string, count: number, part: number, respond = 0): ExamTask => ({ type, label: type, count, part, respond, prepare: 0 });
const tasks = [t('read-aloud', 2, 0, 40), t('repeat-sentence', 3, 0, 15), t('swt', 2, 0, 600), t('write-essay', 1, 0, 1200), t('rw-fill-blanks', 4, 1), t('summarize-spoken-text', 1, 2, 600), t('write-from-dictation', 3, 2)];
const parts = [{ label: 'A', seconds: 84 * 60 }, { label: 'B', seconds: 1800 }, { label: 'C', seconds: 43 * 60 }];
test('every question knows its part, section and number', () => {
  assert.deepEqual(where(tasks, 0), { part: 0, section: 1, sections: 4, num: 1, count: 5 });
  assert.deepEqual(where(tasks, 6), { part: 0, section: 2, sections: 4, num: 2, count: 2 });
  assert.deepEqual(where(tasks, 7), { part: 0, section: 3, sections: 4, num: 1, count: 1 });
  assert.deepEqual(where(tasks, 8), { part: 1, section: 0, sections: 1, num: 1, count: 4 });
  assert.deepEqual(where(tasks, 15), { part: 2, section: 1, sections: 2, num: 3, count: 3 });
  assert.equal(where(tasks, 16), null);
  assert.deepEqual([0, 2].map(p => sections(tasks, p).map(s => minutes(tasks, parts, p, s))), [[44, 20, 20], [10, 33]]);
});
test('paragraphs move to the place they are dropped', () => {
  assert.deepEqual(place(['a', 'b', 'c'], 'a', 2), ['b', 'a', 'c']);
  assert.deepEqual(place(['a', 'b', 'c'], 'c', 0), ['c', 'a', 'b']);
  assert.deepEqual(place(['a'], 'b', 1), ['a', 'b']);
  assert.deepEqual(place(['a', 'b'], 'a', null), ['b']);
});
test('a result is correct, incorrect, skipped or marked by AI', () => {
  const row = (type: string, answer: string | string[], raw = 0, audioUrl = '') => ({ type, answer, audioUrl, score: { raw, max: 2, percent: raw * 50 } }) as unknown as ReviewRow;
  assert.deepEqual([row('fill-blanks', ['', '']), row('fill-blanks', ['a', ''], 1), row('fill-blanks', ['a', 'b'], 2), row('read-aloud', '', 1, 'x.webm'), row('swt', 'Hi', 2), row('read-aloud', '')].map(statusOf), ['skipped', 'incorrect', 'correct', 'ai', 'ai', 'skipped']);
  const [line] = byType([t('swt', 2, 0)], [row('swt', 'Hi', 2), row('swt', '', 0)]);
  assert.deepEqual([line.got, line.max, line.percent, line.answered], [2, 4, 50, 1]);
});
test('mistakes are marked in the answer', () => {
  assert.deepEqual(compare('The well-known cat sat down.', 'the known cat um sat').map(w => w.kind[0] + ':' + w.word), ['o:The', 'm:well', 'o:known', 'o:cat', 'e:um', 'o:sat', 'm:down.']);
  const d = { spellingMistakes: [{ incorrect: 'recieve', correct: 'receive' }, { incorrect: 'he', correct: 'she' }], grammarMistakes: [{ error: 'They recieve it', correction: 'x' }, { error: 'not there', correction: 'y' }] };
  assert.deepEqual(mistakes('They recieve it. Well, he (left).', d), [{ text: 'They ' }, { text: 'recieve', right: 'receive' }, { text: ' it. Well, ' }, { text: 'he', right: 'she' }, { text: ' (left).' }]);
  assert.deepEqual(mistakes('All good.', undefined), [{ text: 'All good.' }]);
  const skipped = (type: string, source: object) => fullMarks({ type, source, score: { raw: 0, max: 1, percent: 0, detail: { skipped: true } } } as unknown as ReviewRow);
  assert.deepEqual([skipped('fill-blanks', { correctWords: ['a', 'b'] }), skipped('reorder-paragraphs', { paragraphs: ['a', 'b', 'c'] }), skipped('read-aloud', {}), skipped('reading-mcq-single', { correctAnswer: 'a' })], [2, 2, 90, 1]);
});
