import test from 'node:test';
import assert from 'node:assert/strict';
import { clean } from './saved.ts';

test('a saved result keeps known fields only', () => {
  assert.equal(clean(null), null);
  assert.equal(clean({ title: 'x' }), null);
  const s = clean({ title: 'Write Essay', question: 'Q', answer: 'x'.repeat(30000), email: 'a@b.c', imageUrl: 'javascript:alert(1)', feedback: { score: '7', rows: [null, { name: {}, score: 'x' }], lists: 'no' } })!;
  assert.equal(s.answer.length, 20000);
  assert.equal('email' in s, false);
  assert.equal(s.imageUrl, '');
  assert.deepEqual([s.feedback!.score, s.feedback!.max, s.feedback!.rows[1].name, s.feedback!.lists], [7, 1, '', []]);
});
