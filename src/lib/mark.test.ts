import assert from 'node:assert/strict';
import test from 'node:test';
import { markBlanks, markChoices, markOrder, score90, total, wrongWords } from './mark.ts';
import { speechParts } from './speech.ts';
import { moved } from './use-order-drag.ts';
import { scoreWfd } from './wfd.ts';

test('marking', () => {
  assert.deepEqual(markChoices(['a', 'b'], ['a', 'b']), { got: 2, of: 2 });
  assert.deepEqual(markChoices(['a', 'x'], ['a', 'b']), { got: 0, of: 2 }); // a wrong pick cancels a right one
  assert.deepEqual(markChoices(['x', 'y'], ['a']), { got: 0, of: 1 }); // never below 0
  assert.deepEqual(markBlanks([' Reserve', ''], ['reserve', 'improve']), { got: 1, of: 2 });
  assert.deepEqual(markOrder(['a', 'b', 'c', 'd'], ['a', 'b', 'c', 'd']), { got: 3, of: 3 });
  assert.deepEqual(markOrder(['b', 'c', 'd', 'a'], ['a', 'b', 'c', 'd']), { got: 2, of: 3 });
  assert.deepEqual(markOrder(['d', 'c', 'b', 'a'], ['a', 'b', 'c', 'd']), { got: 0, of: 3 });
  assert.equal(score90({ got: 1, of: 2 }), 45);
  assert.deepEqual(wrongWords(['The', 'personal', 'and', 'personal', 'growth.'], ['personal'], 'The personal and social growth.'), [3]);
  assert.deepEqual(wrongWords(['A', 'vast', 'library'], ['vast'], 'A library'), [1]); // lengths differ: match by word
  assert.equal(scoreWfd('It should be free.', 'it should be free').pteScore, 90);
  assert.equal(scoreWfd('It should be free.', 'it should').correctWords, 2);
});

test('long recordings are read in full', () => {
  const text = 'One short sentence here. '.repeat(100).trim();
  const parts = speechParts(text);
  assert.ok(parts.length > 1 && parts.every(p => p.text.length <= 800));
  assert.equal(parts.map(p => p.text).join(' '), text);
  assert.deepEqual(speechParts('Speaker A: Hello.\nSpeaker B: Hi. Speaker A: Bye.', true).map(p => [p.text, p.voice]), [['Hello.', 'en-US-Neural2-F'], ['Hi.', 'en-US-Neural2-D'], ['Bye.', 'en-US-Neural2-F']]);
  assert.equal(speechParts('Note: this stays.')[0].text, 'Note: this stays.');
});

test('a whole test counts empty questions as lost marks', () => {
  assert.deepEqual(total([{ q: { blanks: [1, 2] }, mark: { got: 1, of: 2 } }, { q: { paragraphs: [1, 2, 3] }, mark: null }, { q: { correctWords: [1] } }]), { got: 1, of: 5 });
});

test('a dragged paragraph lands where it is dropped', () => {
  assert.deepEqual(moved(['a', 'b', 'c', 'd'], 0, 2), ['b', 'c', 'a', 'd']);
  assert.deepEqual(moved(['a', 'b', 'c', 'd'], 3, 0), ['d', 'a', 'b', 'c']);
});
