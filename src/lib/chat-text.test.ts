import test from 'node:test';
import assert from 'node:assert/strict';
import { audioType, blocks, bold } from './chat-text.ts';

test('Leo’s text becomes headings, lists and paragraphs', () => {
  assert.deepEqual(blocks('### Plan\nOne\ntwo\n\nThree\n- a\n\n- b\n2. c\n3) d'), [
    { kind: 'h', lines: ['Plan'] }, { kind: 'p', lines: ['One', 'two'] }, { kind: 'p', lines: ['Three'] },
    { kind: 'ul', lines: ['a', 'b'] }, { kind: 'ol', lines: ['c', 'd'], start: 2 }]);
  assert.deepEqual(blocks('**Bold** start'), [{ kind: 'p', lines: ['**Bold** start'] }]);
  assert.deepEqual(bold('a **b** c'), [{ text: 'a ', strong: false }, { text: 'b', strong: true }, { text: ' c', strong: false }]);
  assert.deepEqual(bold('2 ** 3'), [{ text: '2 ** 3', strong: false }]);
});
test('WhatsApp voice notes are recognised', () => {
  assert.equal(audioType('PTT-1.opus', ''), 'audio/ogg'); assert.equal(audioType('a.M4A', 'video/mp4'), 'audio/mp4');
  assert.equal(audioType('x', 'audio/webm'), 'audio/webm'); assert.equal(audioType('x.pdf', 'application/pdf'), '');
});
