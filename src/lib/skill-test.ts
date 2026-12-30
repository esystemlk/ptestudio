// The speaking and listening tests: which questions each test has. The same file is used on smartlabs.lk and PTE Studio.
export type SkillKind = 'speaking' | 'listening';
export interface Step { type: string; count: number; look: number; prep: number; record: number }
const step = (type: string, count: number, look = 3, prep = 0, record = 0): Step => ({ type, count, look, prep, record });

/** In exam order. look: seconds before the recording plays. Summarize Spoken Text is left out, because it needs AI marking and this test is free. */
export const SKILL_PLAN: Record<SkillKind, Step[]> = {
  speaking: [
    step('read-aloud', 2, 0, 35, 40), step('repeat-sentence', 3, 3, 0, 15), step('describe-image', 1, 0, 25, 40), step('retell-lecture', 1, 3, 10, 40),
    step('answer-short-question', 2, 3, 0, 10), step('summarize-group-discussion', 1, 3, 10, 120), step('respond-to-situation', 1, 3, 10, 40),
  ],
  listening: [
    step('listening-mcq-multiple', 1), step('listening-fill-blanks', 2), step('highlight-correct-summary', 1), step('listening-mcq-single', 1),
    step('select-missing-word', 1), step('highlight-incorrect-words', 2), step('wfd', 3),
  ],
};
export const SKILL_TESTS = ['1', '2', '3', '4', '5'];
export const skillCount = (kind: SkillKind) => SKILL_PLAN[kind].reduce((n, s) => n + s.count, 0);

interface Q { id: string; audioUrl?: string; imageUrl?: string; group?: string; prediction?: unknown }
/** Test `no` takes its own slice of every question type, so two tests never share a question. Mock questions and predictions are left out. */
export function pickTest<T extends Q>(kind: SkillKind, no: string, banks: Record<string, T[]>): { step: Step; q: T }[] {
  return SKILL_PLAN[kind].flatMap(s => {
    const usable = (banks[s.type] ?? []).filter(q => (s.look ? q.audioUrl : s.type !== 'describe-image' || q.imageUrl) && !/__m\d-/.test(q.id) && !q.prediction && q.group !== 'prediction').sort((a, b) => (a.id < b.id ? -1 : 1));
    const from = (Number(no) - 1) * s.count;
    return usable.slice(from, from + s.count).map(q => ({ step: s, q }));
  });
}

/** Marks a question is worth, for one left empty. Write from Dictation is counted from its own word check. */
export const outOf = (q: { correctWords?: unknown[]; correctAnswers?: unknown[]; incorrectWords?: unknown[] }) => (q.correctWords ?? q.correctAnswers ?? q.incorrectWords)?.length ?? 1;
export const to90 = (got: number, of: number) => (of ? Math.round((got / of) * 90) : 0);
export const average = (scores: number[]) => (scores.length ? Math.round(scores.reduce((a, b) => a + b, 0) / scores.length) : 0);
