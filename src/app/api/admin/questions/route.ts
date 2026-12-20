import { FieldValue } from 'firebase-admin/firestore';
import { clean, dbType, fromDoc, isMock, sameKey, toDoc, type BankRow, type Status } from '@/lib/bank';
import { batch, drafts, existing, getAll, live, log, no, staffOf } from '@/lib/server/bank';
import { findTask, tasks } from '@/lib/tasks';

/** ?type= lists one question type. Without it: how many there are of each. Mock questions are never included. */
export async function GET(req: Request) {
  if (!(await staffOf(req))) return no('Staff only.', 403);
  const type = new URL(req.url).searchParams.get('type');
  if (!type) {
    const [l, d] = await Promise.all([live().select('section', 'taskType', 'active', 'source', 'category').get(), drafts().select('task').get()]);
    const counts: Record<string, Record<Status, number>> = Object.fromEntries(tasks.map(t => [t.id, { draft: 0, live: 0, hidden: 0 }]));
    for (const x of d.docs) if (counts[x.data().task]) counts[x.data().task].draft++;
    for (const x of l.docs) { const v = x.data(), t = tasks.find(t => dbType(t) === v.taskType && t.section === v.section); if (t && !isMock(x.id, v)) counts[t.id][v.active === false ? 'hidden' : 'live']++; }
    return Response.json({ counts });
  }
  const task = findTask(type);
  if (!task) return no('Unknown question type.', 400);
  const [l, d] = await Promise.all([live().where('taskType', '==', dbType(task)).get(), drafts().where('task', '==', task.id).get()]);
  const rows: BankRow[] = [
    ...d.docs.map(x => ({ id: x.id, status: 'draft' as const, by: x.data().by, createdAt: x.data().createdAt, q: x.data().q })),
    ...l.docs.filter(x => x.data().section === task.section && !isMock(x.id, x.data())).map(x => ({ id: x.id, status: (x.data().active === false ? 'hidden' : 'live') as Status, createdAt: x.data().createdAt?.toMillis?.() ?? 0, q: fromDoc(task, x.data()) })),
  ];
  return Response.json({ rows: rows.sort((a, b) => b.createdAt - a.createdAt) });
}

/** publish and delete are for drafts; hide and show are for live questions. A live question is never deleted here. */
export async function POST(req: Request) {
  const who = await staffOf(req);
  if (!who) return no('Staff only.', 403);
  const { action, ids } = (await req.json().catch(() => null)) ?? {};
  if (!['publish', 'delete', 'hide', 'show'].includes(action) || !Array.isArray(ids) || !ids.length || ids.length > 200 || ids.some(i => typeof i !== 'string' || !/^[\w-]{1,200}$/.test(i))) return no('Choose between 1 and 200 questions.', 400);
  const onDraft = action === 'publish' || action === 'delete', list = [...new Set<string>(ids)], found = await getAll(list.map(i => (onDraft ? drafts() : live()).doc(i)));
  if (found.some(x => !x.exists)) return no('Some of these questions have changed. Reload the page and try again.', 409);
  if (!onDraft && found.some(x => isMock(x.id, x.data()!))) return no('Mock test questions cannot be changed here.', 403);

  const b = batch(), now = FieldValue.serverTimestamp();
  for (const x of found) {
    const v = x.data()!;
    if (action === 'publish') {
      const task = findTask(v.task)!;
      b.create(live().doc(x.id), { ...toDoc(task, x.id, v.q), active: true, source: 'studio', createdAt: now, updatedAt: now });
    }
    if (onDraft) b.delete(x.ref, { lastUpdateTime: x.updateTime }); // an edit made meanwhile stops the whole change
    else b.update(x.ref, { active: action === 'show', updatedAt: now });
  }
  try { await b.commit(); } catch { return no('Some of these questions have changed. Reload the page and try again.', 409); }
  await log(who, { publish: 'Published', delete: 'Deleted drafts', hide: 'Hidden', show: 'Shown again' }[action as 'publish'], found.length);
  return Response.json({ done: found.length });
}

/** Saves an edited question. */
export async function PUT(req: Request) {
  const who = await staffOf(req);
  if (!who) return no('Staff only.', 403);
  const body = await req.json().catch(() => null), task = findTask(String(body?.type));
  if (!task || typeof body.id !== 'string' || !/^[\w-]{1,200}$/.test(body.id)) return no('Unknown question.', 400);
  const ref = (body.status === 'draft' ? drafts() : live()).doc(body.id), old = (await ref.get()).data();
  if (!old || (body.status === 'draft' ? old.task !== task.id : old.taskType !== dbType(task))) return no('This question is no longer here. Reload the page.', 409);
  if (body.status !== 'draft' && isMock(body.id, old)) return no('Mock test questions cannot be changed here.', 403);
  const { q, problems } = clean(task, body.question), was = body.status === 'draft' ? old.q : fromDoc(task, old);
  if (!problems.length && sameKey(q) !== sameKey(was)) { const twice = (await existing(task)).get(sameKey(q)); if (twice) problems.push(`The same question is already in ${twice}.`); }
  if (problems.length) return no(problems.join(' '), 400);
  if (body.status === 'draft') await ref.update({ q });
  else {
    const { data, ...top } = toDoc(task, body.id, q) as ReturnType<typeof toDoc> & { data?: Record<string, unknown> };
    // Older records keep the form they have: flat ones stay flat, and fields the form does not know are kept.
    const { audioUrl: _a, imageUrl: _i, no: _n, month: _m, category: _c, ...keep } = (old.data ?? {}) as Record<string, unknown>;
    await ref.update({ ...top, ...(old.data ? { data: { ...keep, ...data, id: old.data.id ?? body.id } } : {}), updatedAt: FieldValue.serverTimestamp() });
  }
  await log(who, `Edited ${task.name}`, 1);
  return Response.json({ q });
}
