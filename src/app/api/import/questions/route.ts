import { clean, EXAMPLES, MAX_UPLOAD, sameKey, type BankQuestion } from '@/lib/bank';
import { batch, drafts, existing, log, MAX_DRAFTS, no, uploaderOf } from '@/lib/server/bank';
import { findTask, tasks } from '@/lib/tasks';

/** What to send, with one example for each question type. */
export async function GET(req: Request) {
  if (!(await uploaderOf(req))) return no('Not allowed.', 401);
  return Response.json({
    send: { type: 'one of the types below', questions: 'a list of up to ' + MAX_UPLOAD, prediction: 'true marks all of them as predictions (optional)', month: '2026-12 (optional)', check: 'true only checks and saves nothing (optional)' },
    notes: 'Everything arrives as a draft; staff publish it. If one question has a problem, nothing is saved. Upload recordings and images to /api/import/media first and use the returned url as audioUrl or imageUrl. Without audioUrl a computer voice reads the text.',
    types: tasks.map(t => ({ type: t.id, name: t.name, example: EXAMPLES[t.id] })),
  });
}

export async function POST(req: Request) {
  const who = await uploaderOf(req);
  if (!who) return no('Not allowed.', 401);
  const body = await req.json().catch(() => null), task = findTask(String(body?.type));
  if (!task) return no('Unknown question type.', 400);
  const list: unknown = body.questions;
  if (!Array.isArray(list) || !list.length || list.length > MAX_UPLOAD) return no(`Send between 1 and ${MAX_UPLOAD} questions at a time.`, 400);

  const seen = await existing(task), good: { row: number; q: BankQuestion }[] = [], problems: { row: number; text: string }[] = [];
  list.forEach((raw, i) => {
    const own = raw && typeof raw === 'object' ? raw : {}, r = clean(task, { ...own, ...(body.prediction === true ? { prediction: true, month: own.month ?? body.month } : {}) });
    const key = sameKey(r.q), twice = !r.problems.length && seen.get(key);
    if (twice) r.problems.push(`The same question is already in ${twice}.`);
    if (r.problems.length) problems.push({ row: i + 1, text: r.problems.join(' ') });
    else { seen.set(key, 'this upload'); good.push({ row: i + 1, q: r.q }); }
  });
  const report = { good: good.map(g => g.row), problems };
  if (body.check === true) return Response.json({ ...report, added: 0 });
  if (problems.length) return Response.json({ ...report, added: 0, error: `Nothing was saved: ${problems.length} question${problems.length === 1 ? ' has' : 's have'} a problem. First: question ${problems[0].row}. ${problems[0].text}` }, { status: 400 });
  if ((await drafts().count().get()).data().count + good.length > MAX_DRAFTS) return no('Too many drafts are waiting. Publish or delete some first.', 409);

  const b = batch(), at = Date.now(), ids = good.map(({ q }, i) => { const ref = drafts().doc(); b.create(ref, { task: task.id, q, by: who.name, createdAt: at - i }); return ref.id; });
  await b.commit();
  await log(who, task.name, ids.length);
  return Response.json({ ...report, added: ids.length, ids }, { status: 201 });
}
