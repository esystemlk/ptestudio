import { FieldValue, getFirestore, type DocumentData } from 'firebase-admin/firestore';
import { balances } from '@/lib/credits';
import { cleanGrant, DAY, extend, improvement, isLifetime, mockState, ms, payment, today, totals, type MockDoc } from '@/lib/desk';
import { app } from '@/lib/server/admin';
import { no, staffOf, type Who } from '@/lib/server/bank';

// The admin dashboard. Every request checks the role again; payments, access and errors are for admins and developers only.
export const dynamic = 'force-dynamic';
export const maxDuration = 60;

const db = () => getFirestore(app());
const users = () => db().collection('users'), full = () => db().collection('pte_full_mock_attempts'), errors = () => db().collection('site_errors');
const STAFF = ['admin', 'developer', 'teacher'];
const nameOf = (d?: DocumentData) => String(d?.displayName || d?.name || d?.email || 'Student').slice(0, 80);

async function people(ids: string[]) {
  const list = [...new Set(ids)].filter(Boolean), out = new Map<string, DocumentData>();
  for (let i = 0; i < list.length; i += 300) for (const s of await db().getAll(...list.slice(i, i + 300).map(id => users().doc(id)))) if (s.exists) out.set(s.id, s.data()!);
  return out;
}

const mockNo = (id: unknown) => (String(id).endsWith('-2') ? '2' : '1');
type Doc = FirebaseFirestore.QueryDocumentSnapshot;
const mockRow = (d: Doc, who: Map<string, DocumentData>, now: number) => {
  const a = d.data() as MockDoc & DocumentData, state = mockState(a, now), q = a.questions?.[a.current];
  return { id: d.id, uid: a.userId, name: nameOf(who.get(a.userId)), mock: mockNo(a.mockId), state, current: a.current, total: a.questions?.length ?? 0, type: q?.type ?? '', part: q?.part ?? 2,
    partEndsAt: a.partEndsAt, startedAt: a.createdAt, movedAt: a.questionStartedAt, marked: a.scoredIndices?.length ?? 0, finishedAt: a.scoredAt ?? 0, results: a.results ?? null };
};
const attempts = async (q: FirebaseFirestore.Query, now: number) => {
  const docs = (await q.get()).docs.filter(d => !d.data().replacedAt), who = await people(docs.map(d => d.data().userId));
  return docs.map(d => mockRow(d, who, now)).sort((a, b) => b.startedAt - a.startedAt);
};
const open = (now: number) => attempts(full().where('status', 'in', ['in_progress', 'submitted']), now);

/** Everyone with a running package or credits, or who has paid for PTE. */
async function paying(now: number) {
  const soon = new Date(now), [ai, mock, credits, mocks, orders] = await Promise.all([
    users().where('universalMonthlyExpiry', '>', soon).get(), users().where('mockMonthlyExpiry', '>', soon).get(),
    users().where('universalPaidCredits', '>', 0).get(), users().where('mockPaidCredits', '>', 0).get(),
    db().collection('payment_orders').where('paymentStatus', '==', 'success').get(),
  ]);
  const found = new Map<string, DocumentData>();
  for (const s of [ai, mock, credits, mocks]) s.docs.forEach(d => found.set(d.id, d.data()));
  const buyers = orders.docs.map(d => payment(d.id, d.data(), '')).filter(p => p.pte).map(p => p.uid);
  (await people(buyers.filter(id => !found.has(id)))).forEach((d, id) => found.set(id, d));
  return found;
}
const until = (d: DocumentData, now: number) => { const [ai, mock] = balances(d, now); return { ai: ai.expires, mock: mock.expires, aiCredits: ai.paid, mockCredits: mock.paid, staff: STAFF.includes(d.role) }; };
const lastSeen = (d: DocumentData) => Math.max(ms(d.lastLogin), ms(d.pteStudio?.lastDay));

const views: Record<string, (p: URLSearchParams, who: Who, now: number) => Promise<unknown>> = {
  async home(_p, who, now) {
    const start = today(now), [list, scored, plans, orders, bad] = await Promise.all([
      open(now), full().where('scoredAt', '>=', start).count().get(), users().where('universalMonthlyExpiry', '>', new Date(now)).count().get(),
      who.admin ? db().collection('payment_orders').where('paymentStatus', '==', 'success').get() : null, who.admin ? errors().where('fixedAt', '==', null).count().get() : null,
    ]);
    const paid = orders?.docs.map(d => payment(d.id, d.data(), '')).filter(p => p.pte);
    return { live: list.filter(m => m.state === 'live'), marking: list.filter(m => m.state === 'marking').length, stuck: list.filter(m => m.state === 'stuck').length, finished: scored.data().count, plans: plans.data().count,
      money: paid && { today: totals(paid.filter(p => p.at >= start)), month: totals(paid.filter(p => p.at >= now - 30 * DAY)) }, errors: bad?.data().count };
  },
  live: async (_p, _w, now) => ({ list: await open(now) }),
  results: async (_p, _w, now) => ({ list: (await attempts(full().orderBy('createdAt', 'desc').limit(300), now)).filter(m => m.state === 'scored') }),
  async students(_p, who, now) {
    const [found, scored] = await Promise.all([paying(now), full().where('status', '==', 'scored').select('userId', 'createdAt', 'results').get()]);
    const mocks = new Map<string, { at: number; score: number }[]>();
    scored.docs.forEach(d => { const a = d.data(); if (a.results?.overall) mocks.set(a.userId, [...(mocks.get(a.userId) ?? []), { at: a.createdAt, score: a.results.overall }]); });
    return { list: [...found].map(([uid, d]) => {
      const list = (mocks.get(uid) ?? []).sort((a, b) => a.at - b.at);
      return { uid, name: nameOf(d), email: who.admin ? String(d.email ?? '') : '', ...until(d, now), target: Number(d.targetScore) || null, exam: ms(d.examDate), seen: lastSeen(d),
        done: Object.values(d.pteStudio?.done ?? {}).reduce<number>((n, v) => n + (Number(v) || 0), 0), mocks: list.length, first: list[0]?.score ?? null, latest: list.at(-1)?.score ?? null };
    }).sort((a, b) => b.seen - a.seen) };
  },
  async student(p, who, now) {
    const uid = p.get('uid') ?? '';
    if (!/^[\w-]{1,128}$/.test(uid)) return null;
    const [snap, tests, mocks, leo, orders] = await Promise.all([
      users().doc(uid).get(), db().collection('test_results').where('userId', '==', uid).get(), attempts(full().where('userId', '==', uid), now), db().collection('pte_leo').doc(uid).get(),
      who.admin ? db().collection('payment_orders').where('userId', '==', uid).get() : null,
    ]);
    const d = snap.data();
    if (!d) return null;
    const kinds: Record<string, number> = {};
    for (const n of leo.data()?.notes ?? []) kinds[n.kind] = (kinds[n.kind] ?? 0) + 1;
    return { uid, name: nameOf(d), email: who.admin ? String(d.email ?? '') : '', ...until(d, now), target: Number(d.targetScore) || null, exam: ms(d.examDate), seen: lastSeen(d), joined: ms(d.createdAt),
      types: improvement(tests.docs.map(t => t.data()).filter(t => t.testType === 'PTE Academic').map(t => ({ type: String(t.testId), score: Number(t.score), at: ms(t.completedAt) }))),
      mocks, mistakes: Object.entries(kinds).sort((a, b) => b[1] - a[1]), payments: orders?.docs.map(o => payment(o.id, o.data(), '')).filter(x => x.status === 'success').sort((a, b) => b.at - a.at) };
  },
  async payments() {
    const docs = (await db().collection('payment_orders').where('paymentStatus', 'in', ['success', 'chargedback', 'amount_mismatch']).get()).docs, who = await people(docs.map(d => d.data().userId));
    return { list: docs.map(d => payment(d.id, d.data(), nameOf(who.get(d.data().userId) ?? { displayName: d.data().fullName }))).sort((a, b) => b.at - a.at) };
  },
  // shortcut: reads every account's name and email for one search (about 1,400 now), use a search index past 20,000.
  async find(p, _w, now) {
    const q = (p.get('q') ?? '').trim().toLowerCase();
    if (q.length < 3) return { list: [] };
    const all = await users().select('email', 'displayName', 'name').get();
    const hits = all.docs.filter(d => `${d.data().displayName ?? ''} ${d.data().name ?? ''} ${d.data().email ?? ''}`.toLowerCase().includes(q)).slice(0, 20), who = await people(hits.map(d => d.id));
    return { list: [...who].map(([uid, d]) => ({ uid, name: nameOf(d), email: String(d.email ?? ''), ...until(d, now) })) };
  },
  async given() {
    const docs = (await db().collection('admin_actions').orderBy('timestamp', 'desc').limit(200).get()).docs.filter(d => d.data().source === 'pte-studio').slice(0, 30), who = await people(docs.flatMap(d => [d.data().performedBy, d.data().targetUid]));
    return { list: docs.map(d => { const a = d.data(); return { id: d.id, what: String(a.description), by: nameOf(who.get(a.performedBy)), to: nameOf(who.get(a.targetUid)), at: ms(a.timestamp) }; }) };
  },
  async errors() {
    const docs = (await errors().orderBy('last', 'desc').limit(200).get()).docs, who = await people(docs.flatMap(d => (d.data().cases ?? []).map((c: { uid: string | null }) => c.uid ?? '')));
    return { list: docs.map(d => { const e = d.data(); return { id: d.id, ...e, cases: (e.cases ?? []).map((c: { uid: string | null }) => ({ ...c, name: c.uid ? nameOf(who.get(c.uid)) : '' })) }; }) };
  },
};
const ADMIN_ONLY = ['payments', 'find', 'given', 'errors'];

export async function GET(req: Request) {
  const who = await staffOf(req);
  if (!who) return no('Staff only.', 403);
  const p = new URL(req.url).searchParams, view = p.get('view') ?? '';
  if (!Object.hasOwn(views, view)) return no('This page does not exist.', 404);
  if (ADMIN_ONLY.includes(view) && !who.admin) return no('Only an admin can see this.', 403);
  const now = Date.now(), data = await views[view](p, who, now);
  return data ? Response.json({ now, admin: who.admin, ...data }, { headers: { 'Cache-Control': 'no-store' } }) : no('This student was not found.', 404);
}

export async function POST(req: Request) {
  const who = await staffOf(req);
  if (!who?.admin) return no('Only an admin can do this.', 403);
  const b = await req.json().catch(() => null);
  if (b?.action === 'fixed' || b?.action === 'reopen') {
    if (!/^[0-9a-f]{40}$/.test(b.id) || !(await errors().doc(b.id).get()).exists) return no('This error is no longer here.', 404);
    await errors().doc(b.id).update({ fixedAt: b.action === 'fixed' ? Date.now() : null, fixedBy: who.name });
    return Response.json({ ok: true });
  }
  const uid = String(b?.uid ?? '');
  if (!/^[\w-]{1,128}$/.test(uid)) return no('Choose a student first.', 400);
  const grant = b?.action === 'give' ? cleanGrant(b) : null;
  if (typeof grant === 'string') return no(grant, 400);
  if (!grant && b?.action !== 'remove') return no('Unknown action.', 400);
  // `once` comes from the open form, so a double tap or a repeated request cannot give the time twice.
  if (!/^[\w-]{20,60}$/.test(String(b.once ?? ''))) return no('Please open the form again.', 400);

  const ref = users().doc(uid), log = db().collection('admin_actions').doc(`studio-${b.once}`), now = Date.now();
  const done = await db().runTransaction(async tx => {
    const [snap, before] = await Promise.all([tx.get(ref), tx.get(log)]);
    if (!snap.exists) return null;
    if (before.exists) return String(before.data()!.description);
    const d = snap.data()!, was = { ai: ms(d.universalMonthlyExpiry), mock: ms(d.mockMonthlyExpiry), bundle: ms(d.bundleExpiry) }, patch: Record<string, unknown> = {};
    let description = 'Removed the package';
    if (grant) {
      const day = (t: number) => (isLifetime(t) ? 'for life' : `until ${new Date(t + 5.5 * 3_600_000).toISOString().slice(0, 10)}`), ai = extend(was.ai, grant.days, now);
      if (grant.access !== 'none') patch.universalMonthlyExpiry = new Date(ai);
      if (grant.access === 'all') patch.mockMonthlyExpiry = new Date(extend(was.mock, grant.days, now));
      if (grant.mocks) patch.mockPaidCredits = FieldValue.increment(grant.mocks);
      description = [grant.access !== 'none' && `Gave ${grant.access === 'all' ? 'All Unlimited' : 'Practice Unlimited'} ${day(ai)}`, grant.mocks && `${grant.access === 'none' ? 'Gave' : 'and'} ${grant.mocks} mock credit${grant.mocks === 1 ? '' : 's'}`].filter(Boolean).join(' ');
    } else { patch.universalMonthlyExpiry = null; patch.mockMonthlyExpiry = null; if (was.bundle > now) patch.bundleExpiry = null; }
    tx.update(ref, patch);
    tx.create(log, { type: 'universal_credits', source: 'pte-studio', action: grant ? 'grant_plan' : 'clear_plan', performedBy: who.uid, targetUid: uid, before: was, days: grant?.days ?? null, amount: grant?.mocks ?? null, description, timestamp: new Date(now) });
    return description;
  });
  return done ? Response.json({ done }) : no('This account was not found.', 404);
}
