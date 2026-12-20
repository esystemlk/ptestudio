// A result the student chose to keep. Deleted after 5 days. Anyone with its link can read it, so it never holds a name or email.
import type { Feedback } from './feedback.ts';

export const KEEP_DAYS = 5;
export const MAX_AUDIO = 4 * 1024 * 1024;
export interface Saved { task: string; title: string; question: string; answer: string; right: string; score: string; imageUrl: string; feedback: Feedback | null }
export interface SavedRow extends Saved { id: string; createdAt: number; expiresAt: number; audio: boolean }

const text = (v: unknown, max = 20000) => (typeof v === 'string' ? v.slice(0, max) : '');
const num = (v: unknown) => (Number.isFinite(Number(v)) ? Number(v) : 0);
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const many = <T>(v: unknown, make: (x: any) => T): T[] => (Array.isArray(v) ? v.slice(0, 60).map(x => make(x ?? {})) : []);

/** Only known fields, only plain text and numbers: this comes from a browser and is shown on a public page. */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function clean(v: any): Saved | null {
  const f = v?.feedback;
  const out: Saved = {
    task: text(v?.task, 60), title: text(v?.title, 120), question: text(v?.question), answer: text(v?.answer), right: text(v?.right), score: text(v?.score, 20),
    imageUrl: /^https:\/\/(firebasestorage|storage)\.googleapis\.com\//.test(v?.imageUrl) ? text(v.imageUrl, 2000) : '',
    feedback: !f || typeof f !== 'object' ? null : {
      score: num(f.score), max: num(f.max) || 1, title: text(f.title, 200), text: text(f.text, 4000),
      rows: many(f.rows, r => ({ name: text(r.name, 100), score: num(r.score), max: num(r.max) || 1, comment: text(r.comment, 2000) })),
      lists: many(f.lists, l => ({ name: text(l.name, 100), items: many(l.items, x => text(x, 1000)) })),
      notes: many(f.notes, n => ({ name: text(n.name, 100), text: text(n.text, 8000) })),
    },
  };
  return out.title && out.question ? out : null;
}
