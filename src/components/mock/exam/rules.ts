// Logic behind the mock exam screens. PTE Studio and smartlabs.lk have the same file.
export type Answer = string | string[] | number[];
export interface ExamTask { type: string; label: string; count: number; prepare: number; respond: number; part: number; look?: number }
export interface ExamPart { label: string; seconds: number }
export interface ExamQuestion {
  type: string; part: number; audioUrl: string; imageUrl: string; text?: string | string[]; question?: string; options?: string[]; summaries?: { id: string; text: string }[];
  blanks?: { id: string; options: string[] }[]; wordBank?: string[]; paragraphs?: { id: string; text: string }[];
}
/* eslint-disable @typescript-eslint/no-explicit-any */
export interface ReviewRow { index: number; type: string; part: number; answer: Answer; audioUrl: string; imageUrl: string; referenceAudioUrl: string; lecturerNote: string; source: any; score: { raw: number; max: number; percent: number; detail?: any } }

export const GAP = /\{(?:BLANK|\d+)\}/;
export const SPOKEN = ['read-aloud', 'repeat-sentence', 'describe-image', 'retell-lecture', 'answer-short-question', 'summarize-group-discussion', 'respond-to-situation'];
export const TYPED = ['swt', 'write-essay', 'summarize-spoken-text', 'write-from-dictation'];
export const KIND = (type: string) => type === 'reorder-paragraphs' ? 'order' : type === 'fill-blanks' ? 'bank' : type.includes('fill-blanks') ? 'gaps' : type === 'highlight-incorrect-words' ? 'words' : 'choice';
/** Which skills a question type counts for, as in the marking table on smartlabs.lk (FULL_WEIGHTS). */
export const SKILLS: Record<'speaking' | 'writing' | 'reading' | 'listening', string[]> = {
  speaking: ['read-aloud', 'repeat-sentence', 'describe-image', 'retell-lecture', 'summarize-group-discussion', 'respond-to-situation'],
  writing: ['swt', 'write-essay', 'summarize-spoken-text', 'write-from-dictation'],
  reading: ['swt', 'rw-fill-blanks', 'mcq-multiple', 'reorder-paragraphs', 'fill-blanks', 'reading-mcq-single', 'highlight-correct-summary', 'highlight-incorrect-words'],
  listening: ['repeat-sentence', 'retell-lecture', 'answer-short-question', 'summarize-group-discussion', 'summarize-spoken-text', 'listening-mcq-multiple', 'listening-fill-blanks', 'highlight-correct-summary', 'listening-mcq-single', 'select-missing-word', 'highlight-incorrect-words', 'write-from-dictation'],
};

/** Written tasks with their own time are a section of their own; everything else in a part shares one clock. */
export function sections(tasks: ExamTask[], part: number) {
  const out: ExamTask[][] = [];
  for (const t of tasks.filter(t => t.part === part && t.count)) { const last = out.at(-1); if (last && own(last[0]) === own(t) && !own(t)) last.push(t); else out.push([t]); }
  return out;
}
export const own = (t: ExamTask) => TYPED.includes(t.type) && t.respond > 0;
const sum = (list: ExamTask[]) => list.reduce((n, t) => n + t.count, 0);
/** Where question `current` is. In part 1 the unscored introduction is section 1, so the count starts at 2. */
export function where(tasks: ExamTask[], current: number) {
  let start = 0;
  for (const part of [0, 1, 2]) {
    const list = sections(tasks, part), before = part === 0 ? 1 : 0;
    for (const [i, s] of list.entries()) { const count = sum(s); if (current < start + count) return { part, section: i + before, sections: list.length + before, num: current - start + 1, count }; start += count; }
  }
  return null;
}
/** Minutes of one section: its own tasks, or what is left of the part. */
export const minutes = (tasks: ExamTask[], parts: ExamPart[], part: number, s: ExamTask[]) => {
  const fixed = (l: ExamTask[]) => l.reduce((n, t) => n + (own(t) ? t.count * t.respond : 0), 0) / 60;
  return Math.round(own(s[0]) ? fixed(s) : parts[part].seconds / 60 - fixed(tasks.filter(t => t.part === part)));
};

/** Puts one id at a place in the list (counted before it was taken out), or takes it out with null. */
export function place(list: string[], id: string, to: number | null) {
  const from = list.indexOf(id), rest = list.filter(x => x !== id);
  if (to !== null) rest.splice(from >= 0 && from < to ? to - 1 : to, 0, id);
  return rest;
}
export const answered = (a: Answer) => (Array.isArray(a) ? a.some(v => v !== '') : !!a.trim());

export type Status = 'correct' | 'incorrect' | 'skipped' | 'ai';
export const statusOf = (r: ReviewRow): Status => !answered(r.answer) && !r.audioUrl ? 'skipped' : SPOKEN.includes(r.type) || (TYPED.includes(r.type) && r.type !== 'write-from-dictation') ? 'ai' : r.score.raw >= r.score.max ? 'correct' : 'incorrect';
/** A skipped answer is saved as 0 of 1. This gives what it could have earned. */
export function fullMarks(r: ReviewRow) {
  if (!r.score.detail?.skipped) return r.score.max;
  const s = r.source, t = r.type;
  return SPOKEN.includes(t) ? 90 : t === 'write-essay' ? 26 : t === 'swt' ? 9 : t === 'summarize-spoken-text' ? 12 : t === 'write-from-dictation' ? s.text.trim().split(/\s+/).length
    : t === 'reorder-paragraphs' ? s.paragraphs.length - 1 : t === 'highlight-incorrect-words' ? s.incorrectWords.length : (s.blanks ?? s.correctWords ?? s.correctAnswers)?.length ?? 1;
}

const plain = (s: string) => s.toLowerCase().replace(/[’‘]/g, "'").replace(/[^\p{L}\p{N}']/gu, '');
/** The text word by word against what was said: said, not said, or said but not in the text. */
export function compare(text: string, said: string) {
  const cut = (s: string) => s.split(/[\s\u2013\u2014-]+/).filter(w => plain(w)), a = cut(text), b = cut(said), n = b.length + 1, best = new Uint16Array((a.length + 1) * n);
  for (let i = a.length - 1; i >= 0; i--) for (let j = b.length - 1; j >= 0; j--) best[i * n + j] = plain(a[i]) === plain(b[j]) ? best[(i + 1) * n + j + 1] + 1 : Math.max(best[(i + 1) * n + j], best[i * n + j + 1]);
  const out: { word: string; kind: 'ok' | 'missing' | 'extra' }[] = [];
  for (let i = 0, j = 0; i < a.length || j < b.length;) {
    if (i < a.length && j < b.length && plain(a[i]) === plain(b[j])) { out.push({ word: a[i++], kind: 'ok' }); j++; }
    else if (j < b.length && (i === a.length || best[i * n + j + 1] >= best[(i + 1) * n + j])) out.push({ word: b[j++], kind: 'extra' });
    else out.push({ word: a[i++], kind: 'missing' });
  }
  return out;
}

/** A typed answer cut into plain pieces and mistakes with their correction. A correction whose words are not in the answer is left out. */
export function mistakes(text: string, d: any): { text: string; right?: string }[] {
  const list = (v: any) => (Array.isArray(v) ? v : []), found: { from: number; to: number; right: string }[] = [];
  const pairs = [...list(d?.vocabSpellingCorrections), ...list(d?.spellingMistakes)].map(x => [x?.incorrect, x?.correct]).concat([...list(d?.grammarCorrections), ...list(d?.grammarMistakes)].map(x => [x?.error, x?.correction]), list(d?.grammarAnalysis?.mistakes).map(x => [x?.original, x?.corrected]));
  for (const [wrong, right] of pairs) {
    if (typeof wrong !== 'string' || typeof right !== 'string' || !wrong.trim() || wrong.trim() === right.trim()) continue;
    const w = wrong.trim(), at = new RegExp(`(?<![\\p{L}\\p{N}])${w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?![\\p{L}\\p{N}])`, 'iu').exec(text)?.index ?? -1;
    if (at >= 0 && !found.some(f => at < f.to && at + w.length > f.from)) found.push({ from: at, to: at + w.length, right: right.trim() });
  }
  let pos = 0; const out: { text: string; right?: string }[] = [];
  for (const f of found.sort((a, b) => a.from - b.from)) { out.push({ text: text.slice(pos, f.from) }, { text: text.slice(f.from, f.to), right: f.right }); pos = f.to; }
  return [...out, { text: text.slice(pos) }];
}
export const points = (n: number) => String(Math.round(n * 10) / 10);
/** One line per question type, with its points added up. */
export const byType = (tasks: ExamTask[], rows: ReviewRow[]) => tasks.map(t => {
  const mine = rows.filter(r => r.type === t.type), got = mine.reduce((n, r) => n + r.score.raw, 0), max = mine.reduce((n, r) => n + fullMarks(r), 0);
  return { ...t, rows: mine, got, max, percent: mine.reduce((n, r) => n + r.score.percent, 0) / (mine.length || 1), answered: mine.filter(r => statusOf(r) !== 'skipped').length };
}).filter(t => t.rows.length);
export const level = (n: number) => (n >= 85 ? 'C2' : n >= 76 ? 'C1' : n >= 59 ? 'B2' : n >= 43 ? 'B1' : n >= 30 ? 'A2' : 'A1');
