import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import test from 'node:test';
import { coachOf, DRAWN, faces, team } from './art.ts';
import { tasks } from './tasks.ts';

test('every picture exists and every question type has its own animal', () => {
  const need = [...faces.map((_, i) => `faces/${DRAWN + i}`), ...team.flatMap(([who]) => ['hello', 'right', 'think'].map(p => `team/${who}-${p}`))];
  for (const name of need) assert.ok(existsSync(`public/studio/${name}.webp`), name);
  for (const [, , id] of team) assert.ok(tasks.some(t => t.id === id), id);
  assert.equal(coachOf('summarize-written-text'), 'fox');
  assert.equal(coachOf('summarize-spoken-text'), 'elephant');
});
