import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import test from 'node:test';
import { DRAWN, faces } from './art.ts';
import { tasks } from './tasks.ts';
import { PARTS, partFor } from './training.ts';

test('every picture exists and every question type has its own animal', () => {
  const need = [...faces.map((_, i) => `faces/${DRAWN + i}`), ...PARTS.flatMap(({ who }) => ['hello', 'work', 'right', 'think'].map(p => `team/${who}-${p}`))];
  for (const name of need) assert.ok(existsSync(`public/studio/${name}.webp`), name);
  for (const p of PARTS) assert.ok(tasks.some(t => t.id === p.practice), p.id);
  for (const t of tasks) assert.ok(partFor(t.id), t.id);
});
