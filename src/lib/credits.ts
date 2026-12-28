// Reads the balances smartlabs.lk keeps on users/{uid}. Same field names as its src/lib/student-credits.ts.
// Display only: the server checks and deducts credits.
type Account = Record<string, unknown>;
export interface Balance { id: string; label: string; paid: number; unlimited: boolean; expires: number | null }

const count = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) ? Math.max(0, Math.floor(v)) : 0);
function ms(v: unknown): number | null {
  if (typeof v === 'number') return Number.isFinite(v) ? v : null;
  const d = v instanceof Date ? v : (v as { toDate?: () => Date } | null)?.toDate?.();
  return d && Number.isFinite(d.getTime()) ? d.getTime() : null;
}

/** A running package: Leo's reviews and saved results are part of it. */
export const hasPlan = (list: Balance[]) => list.find(b => b.id === 'ai')!.unlimited;
/** Anything paid for, credits included. Everyone else trains free: no AI, and nothing is written to the database. */
export const isPaid = (list: Balance[]) => list.some(b => b.unlimited || b.paid > 0);
const POOL: Record<string, string> = { 'write-essay': 'essay', 'summarize-written-text': 'swt', 'summarize-spoken-text': 'sst' };
/** The balances that can pay for AI marking of this question type. */
export const poolsFor = (list: Balance[], t: { id: string; section: string }) => list.filter(b => ['ai', t.section === 'speaking' ? 'speaking' : POOL[t.id]].includes(b.id));

export function balances(a: Account, now = Date.now()): Balance[] {
  const staff = ['admin', 'developer', 'teacher'].includes(String(a.role));
  const active = (...vs: unknown[]) => { const best = Math.max(0, ...vs.map(v => ms(v) ?? 0)); return best > now ? best : null; };
  const row = (id: string, label: string, paid: unknown, ...plans: unknown[]): Balance => {
    const plan = active(...plans);
    return { id, label, paid: count(paid), unlimited: staff || plan !== null, expires: staff ? null : plan };
  };
  return [
    row('ai', 'AI scoring credits', a.universalPaidCredits, a.universalMonthlyExpiry),
    row('mock', 'Mock test credits', a.mockPaidCredits, a.mockMonthlyExpiry, a.bundleExpiry),
    // Older single-task balances: only listed when the student still has some.
    ...[
      row('essay', 'Write Essay credits', a.essayPaidCredits, a.essayMonthlyExpiry),
      row('swt', 'Summarize Written Text credits', a.swtPaidCredits, a.swtMonthlyExpiry),
      row('sst', 'Summarize Spoken Text credits', a.sstPaidCredits, a.sstMonthlyExpiry),
      row('speaking', 'Speaking credits', a.speakingPaidCredits, a.speakingMonthlyExpiry),
    ].filter(b => b.paid > 0 || b.expires),
  ];
}
