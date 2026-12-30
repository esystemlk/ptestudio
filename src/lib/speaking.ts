import { api } from './api';
import * as feedback from './feedback';
import { label, type Question } from './questions';
import type { Task } from './tasks';

const dataUri = (b: Blob) => new Promise<string>((resolve, reject) => { const r = new FileReader(); r.onload = () => resolve(String(r.result)); r.onerror = () => reject(new Error('We could not read that recording.')); r.readAsDataURL(b); });

/** AI marking of one spoken answer, for 1 credit. The same id on a retry is saved once and charged once. */
export async function markRecording(task: Task, q: Question, n: number, answer: { blob: Blob; source: string }, id: string): Promise<feedback.Feedback> {
  const expected = task.id === 'answer-short-question' ? q.answer ?? '' : '';
  const promptText = expected ? `Question: ${q.question}\nExpected answer: ${expected}` : String(q.text ?? q.describe ?? q.situation ?? q.transcript ?? q.question ?? '');
  // The built-in sample images are not in the question bank, so the recordings service cannot look them up.
  if (task.id === 'describe-image' && !q.imageUrl) return feedback.speaking(await api('/api/score-speaking', { taskType: task.type, promptText, audioDataUri: await dataUri(answer.blob) }));
  const form = new FormData();
  for (const [k, v] of Object.entries({ id, source: answer.source, taskType: task.type, title: task.name, questionId: q.id, questionLabel: label(task, q, n), promptText })) form.set(k, v);
  form.set('audio', answer.blob, 'answer');
  await api('/api/speaking-recordings', form);
  const marked = await api<{ score: unknown }>(`/api/speaking-recordings/${id}/score`, {});
  void api(`/api/speaking-recordings/${id}`, undefined, 'DELETE').catch(() => {}); // only kept if the student saves the result
  return feedback.speaking(marked.score, expected);
}
