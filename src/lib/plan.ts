// The study plan and the weekly report. Both are worked out from what the student already has (exam date, daily goal, scores, days), so nothing new is saved.
import { dayKey, type StudioState } from './progress.ts';
import { tasks, type SectionId, type Task } from './tasks.ts';

/** Minutes for one question, with time to read the feedback. */
const MINUTES: Record<string, number> = {
  'repeat-sentence': 1, 'answer-short-question': 1, 'write-from-dictation': 1, 'retell-lecture': 4, 'summarize-group-discussion': 6, 'describe-image': 3, 'respond-to-situation': 3,
  'write-essay': 25, 'summarize-written-text': 12, 'summarize-spoken-text': 12, 'reading-mcq-multiple': 4, 'reorder-paragraphs': 3,
};
const cost = (t: Task) => MINUTES[t.id] ?? 2;
const ORDER: SectionId[] = ['speaking', 'listening', 'reading', 'writing'];

export interface PlanItem { task: Task; count: number; minutes: number }
export interface PlanDay { key: string; kind: 'practice' | 'mock' | 'light' | 'exam'; items: PlanItem[] }
export interface Plan { left: number | null; focus: SectionId; days: PlanDay[] }
export interface PlanInput { exam: string; goal: number; weak?: string; skills: Partial<Record<SectionId, number>>; ai: boolean }

/** Whole days from today to the exam, or null when there is no date or it has passed. */
export function daysLeft(exam: string, now = new Date()): number | null {
  const [y, m, d] = exam.split('-').map(Number);
  if (!y || !m || !d) return null;
  const n = Math.round((Date.UTC(y, m - 1, d) - Date.UTC(now.getFullYear(), now.getMonth(), now.getDate())) / 864e5);
  return n < 0 ? null : n;
}

/** The next seven days. The same day always gets the same tasks, so the plan does not jump about. Without AI, only the question types that are free. */
export function makePlan({ exam, goal, weak, skills, ai }: PlanInput, now = new Date()): Plan {
  const left = daysLeft(exam, now), open = tasks.filter(t => ai || !t.ai), can = ORDER.filter(s => open.some(t => t.section === s));
  // The lowest score is the weak skill. Before there are scores for two skills, the student's own choice.
  const scored = can.filter(s => skills[s] !== undefined).sort((a, b) => skills[a]! - skills[b]!);
  const focus = scored.length > 1 ? scored[0] : can.includes(weak as SectionId) ? weak as SectionId : can[0], rest = can.filter(s => s !== focus);
  const today = Math.floor(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) / 864e5);
  const days = Array.from({ length: 7 }, (_, i): PlanDay => {
    const key = dayKey(i, now), n = today + i, to = left === null ? null : left - i;
    if (to === 0) return { key, kind: 'exam', items: [] };
    if (to !== null && to > 0 ? [3, 7, 14, 21, 28].includes(to) : n % 7 === 2) return { key, kind: 'mock', items: [] }; // day number 2, 9, 16… is a Saturday
    const budget = to === 1 ? Math.min(10, goal) : goal, slots = budget < 20 ? 2 : 3, items: PlanItem[] = [];
    let time = budget;
    for (let k = 0; k < slots; k++) {
      const skill = k % 2 ? rest[(n + (k >> 1)) % rest.length] : focus, pool = open.filter(t => t.section === skill && cost(t) <= time && !items.some(x => x.task === t));
      if (!pool.length) continue;
      const task = pool[(n + k) % pool.length], count = Math.max(1, Math.floor(Math.min(time, budget / slots) / cost(task)));
      items.push({ task, count, minutes: count * cost(task) }); time -= count * cost(task);
    }
    return { key, kind: to === 1 ? 'light' : 'practice', items };
  });
  return { left: left !== null && left >= 0 ? left : null, focus, days };
}

export interface Week { questions: number; before: number; days: number; bars: { key: string; n: number }[]; skills: { id: SectionId; n: number; average: number | null }[] }
/** The last seven days against the seven before them. A question counts once for each day it was practised. */
export function weekReport(s: StudioState, now = new Date()): Week {
  const list = (from: number) => Array.from({ length: 7 }, (_, i) => { const key = dayKey(from + i, now); return { key, done: s.days?.[key] ?? [] }; });
  const week = list(-6), all = [...new Set(week.flatMap(d => d.done))];
  return {
    questions: week.reduce((n, d) => n + d.done.length, 0), before: list(-13).reduce((n, d) => n + d.done.length, 0), days: week.filter(d => d.done.length).length,
    bars: week.map(d => ({ key: d.key, n: d.done.length })),
    skills: ORDER.map(id => {
      const mine = all.filter(k => tasks.find(t => t.id === k.split(':')[0])?.section === id), scores = mine.map(k => s.scores?.[k]).filter((v): v is number => v !== undefined);
      return { id, n: mine.length, average: scores.length ? Math.round(scores.reduce((a, b) => a + b, 0) / scores.length) : null };
    }),
  };
}
