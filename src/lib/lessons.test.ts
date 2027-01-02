import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import test from 'node:test';
import { chunks, firstTry, lessonDone, LESSONS, NEW, pauseProblem, stepDone, type Work } from './lessons.ts';

test('every lesson has 7 steps, and every question has its answer', () => {
  assert.deepEqual(LESSONS.map(l => l.id), [1, 2, 3, 4, 5, 6, 7]);
  for (const l of LESSONS) {
    assert.equal(l.steps.length, 7); assert.equal(new Set(l.steps.map(s => s.id)).size, 7);
    assert.ok(existsSync(`public/studio/team/${l.who}-hello.webp`));
    for (const s of l.steps) for (const it of s.items ?? []) {
      if (it.a) assert.equal((it.c ?? s.choices!).filter(c => c === it.a).length, 1, `${l.id} ${s.id}: ${it.q}`);
      if (s.gap) assert.equal(it.q.split('___').length, 2, it.q);
    }
  }
});
test('every sound exists', () => {
  const ids = LESSONS.flatMap(l => l.steps.flatMap(s => s.kind === 'listen' ? s.items!.map((_, i) => `${l.id}-${s.id}-${i}`) : s.kind === 'retell' ? s.lines!.map((_, i) => `${l.id}-${s.id}-${i}`) : s.kind === 'pace' ? s.items![0].c!.map(c => `${l.id}-${s.id}-${c}`) : []));
  assert.equal(ids.length, 14); for (const id of ids) assert.ok(existsSync(`public/lessons/${id}.mp3`), id);
});
test('pauses: needed, allowed and wrong', () => {
  const q = 'Last weekend / I visited my grandmother (/) in Galle.';
  assert.equal(pauseProblem(q, [1]), ''); assert.equal(pauseProblem(q, [5, 1]), ''); assert.match(pauseProblem(q, []), /weekend/); assert.match(pauseProblem(q, [1, 4]), /“my” breaks/);
  for (const s of LESSONS.flatMap(l => l.steps)) if (s.kind === 'chunk') for (const it of s.items!) { const c = chunks(it.q); assert.ok(c.need.length); assert.equal(pauseProblem(it.q, [...c.need, ...c.may]), ''); }
});
test('a lesson is finished only when all 7 steps are done', () => {
  for (const l of LESSONS) {
    const w: Work = structuredClone(NEW); assert.equal(l.steps.some(s => stepDone(s, w)), false);
    for (const s of l.steps) { s.items?.forEach((it, i) => { const k = `${s.id}-${i}`; if (it.a) { w.pick[k] = it.a; w.first[k] = i > 0; } w.text[k] = 'x'; w.tick[k] = true; }); s.fields?.forEach((_, i) => { w.text[`${s.id}-${i}`] = 'x'; }); (s.checklist ?? ['']).forEach((_, i) => { w.tick[`${s.id}-${i}`] = true; }); w.count[s.id] = 0; assert.equal(stepDone(s, w), true, `${l.id} ${s.id}`); }
    assert.ok(lessonDone(l, w)); const { good, of } = firstTry(l, w); assert.ok(good < of && good > 0);
  }
});
