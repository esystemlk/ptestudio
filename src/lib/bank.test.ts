import assert from 'node:assert/strict';
import { test } from 'node:test';
import { clean, EXAMPLES, fromDoc, fromMarks, isMock, parseUpload, sameKey, toDoc, toMarks } from './bank.ts';
import { tasks } from './tasks.ts';

const task = (id: string) => tasks.find(t => t.id === id)!;
const problems = (id: string, change: object) => clean(task(id), { ...EXAMPLES[id], ...change }).problems;

test('every task has an example that passes, and survives being stored and read back', () => {
  assert.equal(tasks.length, 22);
  for (const t of tasks) {
    const { q, problems } = clean(t, EXAMPLES[t.id]);
    assert.deepEqual(problems, [], t.id);
    assert.ok(sameKey(q), t.id);
    const stored = toDoc(t, 'new1', q);
    assert.ok(stored.content || t.id === 'reorder-paragraphs', t.id);
    assert.equal(JSON.stringify(stored).includes('undefined'), false);
    const again = clean(t, fromDoc(t, stored));
    assert.deepEqual(again.problems, [], t.id);
    assert.deepEqual(again.q, q, t.id);
    assert.ok(clean(t, {}).problems.length, `${t.id} must refuse an empty question`);
  }
});

test('stored shape matches what smartlabs.lk and the app read', () => {
  const essay = toDoc(task('write-essay'), 'x', clean(task('write-essay'), EXAMPLES['write-essay']).q);
  assert.deepEqual([essay.taskType, essay.group, essay.no, essay.title, 'data' in essay], ['write-essay', 'prediction', 1, 'Prediction 1 · Dec 2026', false]);
  const wfd = toDoc(task('write-from-dictation'), 'x', clean(task('write-from-dictation'), EXAMPLES['write-from-dictation']).q);
  assert.deepEqual([wfd.section, wfd.taskType, wfd.content], ['listening', 'write-from-dictation', EXAMPLES['write-from-dictation'].text]);
  assert.equal(toDoc(task('summarize-spoken-text'), 'x', { transcript: 'a' }).taskType, 'summarize-spoken-text');
  assert.equal(fromDoc(task('summarize-written-text'), { content: 'Old passage', title: 'T' }).passage, 'Old passage');
});

test('wrong questions are refused', () => {
  assert.ok(problems('reading-mcq-single', { correctAnswer: 'Not an option' }).length);
  assert.ok(problems('reading-mcq-multiple', { correctAnswers: EXAMPLES['reading-mcq-multiple'].options }).length);
  assert.ok(problems('rw-fill-in-the-blanks', { passage: 'Roads {2} heat in the day and {1} it.' }).length);
  assert.ok(problems('fill-in-the-blanks', { correctWords: ['hold'] }).length);
  assert.ok(problems('highlight-incorrect-words', { incorrectWords: ['heat'] }).length);
  assert.ok(problems('highlight-correct-summary', { correctSummaryId: 'sum9' }).length);
  assert.ok(problems('reorder-paragraphs', { paragraphs: ['a', 'a', 'b'] }).length);
  assert.ok(problems('describe-image', { imageUrl: 'https://example.com/a.png' }).length);
  assert.ok(problems('write-essay', { month: '2026-13' }).length);
  for (const junk of [null, 'text', [], 5]) assert.ok(clean(task('write-essay'), junk).problems.length);
});

test('form brackets convert both ways', () => {
  for (const id of ['rw-fill-in-the-blanks', 'fill-in-the-blanks', 'listening-fill-in-the-blanks', 'highlight-incorrect-words']) {
    const t = task(id), { q } = clean(t, EXAMPLES[id]), back = clean(t, { ...q, ...fromMarks(t, toMarks(t, q), q.extraWords?.join(', ')) });
    assert.deepEqual(back.problems, [], id);
    if (id === 'rw-fill-in-the-blanks') assert.deepEqual(back.q.blanks!.map(b => b.correctAnswer), ['hold', 'release']);
    else assert.deepEqual(back.q, q, id);
  }
});

test('uploads: plain text for simple types, JSON for all, and mocks are recognised', () => {
  assert.equal(parseUpload(task('write-from-dictation'), 'One two three.\n\nFour five six.\n').length, 2);
  assert.equal(parseUpload(task('reading-mcq-single'), JSON.stringify([EXAMPLES['reading-mcq-single']])).length, 1);
  assert.throws(() => parseUpload(task('reading-mcq-single'), 'just text'));
  assert.throws(() => parseUpload(task('write-essay'), '[{broken'));
  assert.ok(isMock('read-aloud__mock1-1', {}) && isMock('x', { source: 'mock-2' }) && !isMock('read-aloud__ra1', { source: 'seed' }));
});
