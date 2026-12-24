// Marking for the auto-checked tasks, with PTE's partial credit. No AI and no credits.
/** said: the student's answer in words, for saved results. */
export interface Mark { got: number; of: number; said?: string }
export const score90 = (m: Mark) => (m.of ? Math.round((m.got / m.of) * 90) : 0);

/** +1 for each right choice, -1 for each wrong one, never below 0. Single choice is the same with one answer. */
export function markChoices<T>(picked: T[], correct: T[]): Mark {
  const good = picked.filter(p => correct.includes(p)).length;
  return { got: Math.max(0, good - (picked.length - good)), of: correct.length };
}

/** A whole test. A question left empty still counts its marks. */
export const total = (items: { q: { blanks?: unknown[]; correctWords?: unknown[]; paragraphs?: unknown[] }; mark?: Mark | null }[]): Mark =>
  items.reduce((t, { q, mark }) => ({ got: t.got + (mark?.got ?? 0), of: t.of + (mark?.of ?? q.blanks?.length ?? q.correctWords?.length ?? Math.max(0, (q.paragraphs?.length ?? 0) - 1)) }), { got: 0, of: 0 });

const same = (a = '', b = '') => a.trim().toLowerCase() === b.trim().toLowerCase();
export const markBlanks = (given: string[], correct: string[]): Mark => ({ got: correct.filter((c, i) => same(given[i], c)).length, of: correct.length });

/** One mark for each neighbouring pair kept in the right order. */
export const markOrder = (given: string[], correct: string[]): Mark => ({ got: correct.slice(1).filter((c, i) => given[given.indexOf(c) - 1] === correct[i]).length, of: correct.length - 1 });

const norm = (w = '') => w.replace(/[^A-Za-z0-9']/g, '').toLowerCase();
/** Positions of the words that differ from the recording. The same word can be right in one place and wrong in another. */
export function wrongWords(shown: string[], incorrect: string[], spoken: string): number[] {
  const heard = spoken.split(/\s+/).filter(Boolean), bad = incorrect.map(norm), aligned = heard.length === shown.length;
  return shown.flatMap((w, i) => (bad.includes(norm(w)) && !(aligned && norm(heard[i]) === norm(w)) ? [i] : []));
}
