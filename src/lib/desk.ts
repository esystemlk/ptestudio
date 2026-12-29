// The sums and rules behind the admin dashboard. No server imports, so it can be tested on its own.
import { findTask } from './tasks.ts';

export const DAY = 86_400_000;
/** What "lifetime" is saved as. The balance checks on every SmartLabs site only compare dates. */
export const LIFETIME = Date.UTC(2099, 11, 31);
export const isLifetime = (ms: number | null) => !!ms && ms >= LIFETIME - DAY;
export const ms = (v: unknown): number => {
  if (typeof v === 'number') return Number.isFinite(v) ? v : 0;
  if (typeof v === 'string') return Date.parse(v) || 0;
  if (v instanceof Date) return v.getTime() || 0;
  return (v as { toDate?: () => Date } | null)?.toDate?.().getTime() ?? 0;
};
/** The start of today in Sri Lanka. */
export const today = (now: number) => Math.floor((now + 5.5 * 3_600_000) / DAY) * DAY - 5.5 * 3_600_000;

export interface Grant { access: 'practice' | 'all' | 'none'; days: number | 'lifetime'; mocks: number }
/** Checks what an admin asked for. A message when it cannot be given. */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function cleanGrant(b: any): Grant | string {
  const access = b?.access, days = b?.days === 'lifetime' ? 'lifetime' : Number(b?.days), mocks = Number(b?.mocks ?? 0);
  if (!['practice', 'all', 'none'].includes(access)) return 'Choose what to give.';
  if (!Number.isInteger(mocks) || mocks < 0 || mocks > 100) return 'Mock credits must be 0 to 100.';
  if (access === 'none') return mocks ? { access, days: 0, mocks } : 'Choose a package or mock credits.';
  if (days !== 'lifetime' && !(Number.isInteger(days) && days >= 1 && days <= 1095)) return 'Days must be 1 to 1095, or lifetime.';
  return { access, days, mocks };
}
/** The new end date. Time is added after what the student already has, so nobody loses paid days. */
export const extend = (current: number, days: number | 'lifetime', now: number) => (days === 'lifetime' ? LIFETIME : Math.min(LIFETIME, Math.max(now, current) + days * DAY));

export interface MockDoc { status: string; current: number; questionStartedAt: number; questionEndsAt: number; partEndsAt: number; expiresAt: number; createdAt: number }
/** 'live': the question's own time is still running. 'left': it ran out and nobody moved on, so the student has gone. 'stuck': marking has waited over 15 minutes. */
export function mockState(a: MockDoc, now: number): 'live' | 'left' | 'marking' | 'stuck' | 'scored' {
  if (a.status === 'scored') return 'scored';
  if (a.status === 'submitted') return now - a.questionStartedAt > 15 * 60_000 ? 'stuck' : 'marking';
  return now <= Math.min(a.questionEndsAt, a.partEndsAt, a.expiresAt) + 60_000 ? 'live' : 'left';
}

export interface TypeProgress { type: string; name: string; count: number; first: number; latest: number; change: number | null; last: number }
/** For each question type, the first five scores against the latest five. A change needs six scores or more, so one good day is not called progress. */
export function improvement(rows: { type: string; score: number; at: number }[]): TypeProgress[] {
  const by = new Map<string, { score: number; at: number }[]>();
  for (const r of rows) if (Number.isFinite(r.score)) by.set(r.type, [...(by.get(r.type) ?? []), r]);
  const mean = (l: { score: number }[]) => Math.round(l.reduce((n, x) => n + x.score, 0) / l.length);
  return [...by].map(([type, list]) => {
    list.sort((a, b) => a.at - b.at);
    const n = Math.min(5, Math.ceil(list.length / 2)), first = mean(list.slice(0, n)), latest = mean(list.slice(-Math.min(5, list.length)));
    return { type, name: findTask(type)?.name ?? type, count: list.length, first, latest, change: list.length >= 6 ? latest - first : null, last: list.at(-1)!.at };
  }).sort((a, b) => a.latest - b.latest);
}

/** Order types that belong to PTE; the rest are IELTS, recorded lessons and one-to-one classes. */
const PTE = ['pte_plan', 'pte_course', 'universal_credits', 'mock_credits', 'essay_credits', 'swt_credits', 'sst_credits', 'speaking_credits'];
export const isPte = (type: unknown) => PTE.includes(String(type));
const NAMES: Record<string, string> = { pte_plan: 'PTE package', pte_course: 'PTE course', universal_credits: 'AI credits', mock_credits: 'Mock credits', essay_credits: 'Essay credits', swt_credits: 'Written summary credits', sst_credits: 'Spoken summary credits', speaking_credits: 'Speaking credits', recorded_package: 'Recorded lessons', ielts_essay_credits: 'IELTS essay credits', ielts_course: 'IELTS course', one_to_one: 'One-to-one class', studio_plan: 'IELTS Studio package', studio_mock_credits: 'IELTS Studio mocks' };
export interface Payment { id: string; uid: string; name: string; what: string; amount: number; currency: string; at: number; status: string; pte: boolean }
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export const payment = (id: string, o: any, name: string): Payment => ({
  id, uid: String(o.userId ?? ''), name, what: String(o.packageName || o.packageTitle || NAMES[o.type] || o.type || 'Course'),
  // Older orders have no currency: they were all in rupees.
  amount: Number(o.amountPaid || o.paymentAmount) || 0, currency: o.currency === 'USD' ? 'USD' : 'LKR', at: ms(o.updatedAt) || ms(o.createdAt), status: String(o.paymentStatus), pte: isPte(o.type),
});
/** Money kept, one total for each currency. Rupees and dollars are never added together. */
export const totals = (list: Payment[]) => list.filter(p => p.status === 'success').reduce<Record<string, number>>((t, p) => ({ ...t, [p.currency]: (t[p.currency] ?? 0) + p.amount }), {});
