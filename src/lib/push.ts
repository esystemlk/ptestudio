// The rules behind PTE Studio's notifications. No server imports, so it can be tested on its own.
import { DAY, isLifetime } from './desk.ts';

export const KINDS = {
  practice: ['Practice reminder', 'On a day you have not opened PTE Studio.'],
  mock: ['Mock report ready', 'When all your answers are marked.'],
  plan: ['Package ending soon', 'Three days and one day before it ends.'],
  exam: ['Exam date near', 'Two weeks, one week, three days and one day before.'],
  news: ['News from SmartLabs', 'Messages our team sends.'],
} as const;
export type Kind = keyof typeof KINDS;
export const cleanOff = (v: unknown): Kind[] => (Object.keys(KINDS) as Kind[]).filter(k => Array.isArray(v) && v.includes(k));

export interface Note { title: string; body: string; url: string }
/** The day number in Sri Lanka. */
export const slDay = (t: number) => Math.floor((t + 5.5 * 3_600_000) / DAY);
const inDays = (n: number) => (n === 1 ? 'tomorrow' : `in ${n} days`);

export interface About { off: Kind[]; /** The last time the student opened the Studio or smartlabs.lk. */ seen: number; exam: number; plan: number | null; mocks: number | null }
/** At most one reminder a day, the most important first. */
export function reminder(a: About, now: number): (Note & { kind: Kind }) | null {
  const to = (t: number | null) => (t && !isLifetime(t) ? slDay(t) - slDay(now) : -1), on = (k: Kind) => !a.off.includes(k);
  const exam = to(a.exam), plan = to(a.plan), mocks = to(a.mocks), away = slDay(now) - slDay(a.seen);
  if (on('exam') && [1, 3, 7, 14].includes(exam)) return { kind: 'exam', title: `Your PTE exam is ${inDays(exam)}`, body: exam === 1 ? 'Check your passport and the test centre address. Sleep early tonight. Good luck!' : 'Practise your weakest part today. Leo can make a plan for the days left.', url: exam === 1 ? '/' : '/leo' };
  if (on('plan') && [1, 3].includes(plan)) return { kind: 'plan', title: `Your package ends ${inDays(plan)}`, body: 'Renew it to keep AI marking and Leo. New time is added after the time you have.', url: '/credits' };
  if (on('plan') && [1, 3].includes(mocks)) return { kind: 'plan', title: `Your unlimited mocks end ${inDays(mocks)}`, body: 'Take a full mock before then, or renew your package.', url: '/mocks' };
  if (on('practice') && [1, 3, 7, 14].includes(away)) return { kind: 'practice', title: away === 1 ? 'Ten minutes of PTE today?' : 'Your practice is waiting', body: away === 1 ? 'One short session keeps your English moving. Start with Pip’s pick.' : `You last practised ${away} days ago. One question is enough to start again.`, url: '/' };
  return null;
}

/** The pages a staff message can open. */
export const PAGES: [path: string, name: string][] = [['/', 'Home'], ['/practice', 'Practice'], ['/mocks', 'Mock tests'], ['/leo', 'Leo'], ['/credits', 'Credits & plans'], ['/progress', 'My progress']];
/** Checks what an admin wrote. A message when it cannot be sent. */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function cleanNote(b: any): Note | string {
  const title = typeof b?.title === 'string' ? b.title.trim() : '', body = typeof b?.body === 'string' ? b.body.trim() : '';
  if (!title || !body) return 'Write a title and a message.';
  if (title.length > 60 || body.length > 180) return 'Keep the title under 60 letters and the message under 180.';
  return PAGES.some(([p]) => p === b.url) ? { title, body, url: b.url } : 'Choose the page to open.';
}
