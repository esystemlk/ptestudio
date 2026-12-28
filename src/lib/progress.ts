// XP, streaks and badges, saved as one map field (pteStudio) on the student's shared users/{uid} record.
// Nothing here is worth money: credits and plans are separate, server-only fields.
export interface StudioState {
  avatar?: number; goal?: number; weak?: string; motionOff?: boolean; contrast?: boolean;
  xp?: number; streak?: number; best?: number; lastDay?: string; mocks?: number;
  /** Questions finished per task id, all time. */
  done?: Record<string, number>;
  /** Last 14 study days: yyyy-mm-dd -> "task:question" keys. */
  days?: Record<string, string[]>;
  /** Saved questions, and the latest 0 to 90 score, by "task:question". */
  saved?: string[]; scores?: Record<string, number>;
}

/** What training changes. A free student keeps these in the browser. */
const TRAINING = ['xp', 'streak', 'best', 'lastDay', 'mocks', 'done', 'days', 'saved', 'scores'];
export const isTraining = (s: object) => Object.keys(s).length > 0 && Object.keys(s).every(k => TRAINING.includes(k));
/** What to copy to the account when a free student pays. The browser started from the account, so more XP means it is ahead. */
export const moveUp = (account: StudioState, local: StudioState): Partial<StudioState> => ({
  ...((local.xp ?? 0) > (account.xp ?? 0) ? local : {}), ...(local.saved ? { saved: [...new Set([...(account.saved ?? []), ...local.saved])] } : {}),
});

export const missions = [
  { id: 'read-aloud', title: 'Read aloud', goal: 3, art: 2 },
  { id: 'write-essay', title: 'Write an essay', goal: 1, art: 3 },
  { id: 'write-from-dictation', title: 'Write from dictation', goal: 5, art: 6 },
];

/** Local calendar day, yyyy-mm-dd. */
export function dayKey(offset = 0, now = new Date()): string {
  const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() + offset);
  return [d.getFullYear(), String(d.getMonth() + 1).padStart(2, '0'), String(d.getDate()).padStart(2, '0')].join('-');
}

export const countDone = (s: StudioState, task: string, day: string) => (s.days?.[day] ?? []).filter(k => k.startsWith(task + ':')).length;
export const level = (s: StudioState) => 1 + Math.floor((s.xp ?? 0) / 100);
/** A streak survives until a whole day is missed. */
export const currentStreak = (s: StudioState, now = new Date()) => (s.lastDay === dayKey(0, now) || s.lastDay === dayKey(-1, now) ? s.streak ?? 0 : 0);

/** New state after finishing a question: 10 XP once per question per day, 20 more when a daily mission completes. */
export function earn(s: StudioState, key: string, now = new Date()): StudioState {
  const today = dayKey(0, now), list = s.days?.[today] ?? [];
  if (list.includes(key)) return s;
  const task = key.split(':')[0], goal = missions.find(m => m.id === task)?.goal;
  const streak = s.lastDay === today ? s.streak ?? 1 : currentStreak(s, now) + 1;
  const days = Object.fromEntries(Object.entries({ ...s.days, [today]: [...list, key] }).sort().slice(-14));
  return {
    ...s, days, streak, lastDay: today, best: Math.max(s.best ?? 0, streak),
    xp: (s.xp ?? 0) + 10 + (goal === countDone(s, task, today) + 1 ? 20 : 0),
    done: { ...s.done, [task]: (s.done?.[task] ?? 0) + 1 },
  };
}

export interface Badge { name: string; how: string; art: number; have: number; goal: number; won: boolean; href: string }
/** Every badge, its task, and how far the student is. `kinds` maps a task id to its skill. */
export function badges(s: StudioState, kinds: Record<string, string>): Badge[] {
  const done = s.done ?? {}, n = (...ids: string[]) => ids.reduce((t, id) => t + (done[id] ?? 0), 0);
  const skill = (k: string) => n(...Object.keys(kinds).filter(id => kinds[id] === k)), tried = Object.keys(kinds).filter(id => done[id]);
  const row = (name: string, how: string, art: number, have: number, goal: number, href: string): Badge => ({ name, how, art, goal, href, have: Math.min(have, goal), won: have >= goal });
  return [
    row('Fresh Starter', 'Finish one question', 1, n(...Object.keys(done)), 1, '/practice'),
    row('Speaking Star', 'Finish 3 speaking questions', 2, skill('speaking'), 3, '/practice/read-aloud'),
    row('Essay Expert', 'Finish 5 essays', 3, n('write-essay'), 5, '/practice/write-essay'),
    row('Seven-Day Champion', 'Practise 7 days in a row', 0, s.best ?? 0, 7, '/practice'),
    row('Mock Test Master', 'Finish a full mock test', 5, s.mocks ?? 0, 1, '/mocks'),
    row('Good Habit', 'Practise 3 days in a row', 0, s.best ?? 0, 3, '/practice'),
    row('All-Rounder', 'Practise all four skills', 4, new Set(tried.map(id => kinds[id])).size, 4, '/practice'),
    row('Clear Voice', 'Finish 10 Read Aloud', 2, n('read-aloud'), 10, '/practice/read-aloud'),
    row('Perfect Echo', 'Finish 15 Repeat Sentence', 2, n('repeat-sentence'), 15, '/practice/repeat-sentence'),
    row('Picture Talker', 'Finish 5 Describe Image', 2, n('describe-image'), 5, '/practice/describe-image'),
    row('Summary Pro', 'Finish 5 summaries', 3, n('summarize-written-text', 'summarize-spoken-text'), 5, '/practice/summarize-written-text'),
    row('Reading Detective', 'Finish 15 reading questions', 4, skill('reading'), 15, '/practice/rw-fill-in-the-blanks'),
    row('Word Catcher', 'Finish 20 Write from Dictation', 6, n('write-from-dictation'), 20, '/practice/write-from-dictation'),
    row('Sharp Listener', 'Finish 15 listening questions', 6, skill('listening'), 15, '/practice/highlight-incorrect-words'),
    row('Explorer', `Try all ${Object.keys(kinds).length} question types`, 1, tried.length, Object.keys(kinds).length, '/practice'),
    row('High Scorer', 'Score 79 or more on 10 questions', 4, Object.values(s.scores ?? {}).filter(v => v >= 79).length, 10, '/practice'),
    row('Essay Master', 'Finish 20 essays', 3, n('write-essay'), 20, '/practice/write-essay'),
    row('Century Club', 'Finish 100 questions', 5, n(...Object.keys(done)), 100, '/practice'),
    row('Thirty-Day Legend', 'Practise 30 days in a row', 0, s.best ?? 0, 30, '/practice'),
    row('Test Day Ready', 'Finish 3 full mock tests', 5, s.mocks ?? 0, 3, '/mocks'),
  ];
}
