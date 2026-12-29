'use client';
import { useCallback, useEffect, useState } from 'react';
import { api } from './api';
import type { Task } from './tasks';

/** A question as GET /api/questions returns it. Which fields exist depends on the task. */
export interface Question {
  id: string; title?: string; group?: string; prediction?: unknown; audioUrl?: string; imageUrl?: string; svg?: string;
  text?: string; passage?: string; topic?: string; situation?: string; describe?: string; question?: string; answer?: string;
  transcript?: string | string[]; audioText?: string; audioTextStart?: string;
  options?: string[]; correctAnswer?: string; correctAnswers?: string[];
  summaries?: { id: string; text: string }[]; correctSummaryId?: string;
  blanks?: { id: string; options: string[]; correctAnswer: string }[]; correctWords?: string[]; extraWords?: string[];
  incorrectWords?: string[]; paragraphs?: string[];
}

const cache = new Map<string, Promise<Question[]>>();
function load(type: string) {
  let list = cache.get(type);
  if (!list) {
    list = api<{ questions: Question[] }>(`/api/questions?type=${type}`).then(r => r.questions);
    list.catch(() => cache.delete(type));
    cache.set(type, list);
  }
  return list;
}

/** After staff publish, hide or edit: load this type again. */
export const forget = (type: string) => cache.delete(type);

export function useQuestions(type: string) {
  const [list, setList] = useState<Question[] | null>(null), [error, setError] = useState('');
  const reload = useCallback(() => { setError(''); load(type).then(setList, e => setError(e.message)); }, [type]);
  useEffect(() => { setList(null); reload(); }, [reload]);
  return { list, error, reload };
}

export const isAudio = (t: Task) => t.section === 'listening' || ['repeat-sentence', 'retell-lecture', 'answer-short-question', 'summarize-group-discussion'].includes(t.id);
/** What the recording says. Shown only after the answer is checked. */
export const script = (t: Task, q: Question) =>
  String((t.id === 'answer-short-question' ? q.question : q.audioText ?? q.audioTextStart ?? (typeof q.transcript === 'string' ? q.transcript : q.text ?? q.situation)) ?? '');

/** Name shown in the list. Audio tasks never show their script. */
export function label(t: Task, q: Question, n: number): string {
  const title = q.title && !/^\d+$/.test(q.title) ? q.title : '';
  const text = isAudio(t) ? title : q.topic || q.situation || title || q.question || q.text || q.passage;
  return text ? text.replace(/\{(\d+|BLANK)\}/g, '___') : `${t.id === 'describe-image' ? 'Image' : 'Question'} ${q.title || n}`;
}
export const isPrediction = (q: Question) => q.group === 'prediction' || !!q.prediction;

/** Reading test questions have ids like rw-fill-blanks__rt1-q3. Hidden ones never reach here, so the test skips them. */
export const readingTest = (no: string, banks: [Task, Question[]][]) => {
  const place = (q: Question) => Number(q.id.match(new RegExp(`__rt${no}-q(\\d+)$`))?.[1] ?? 0);
  return banks.flatMap(([task, list]) => list.filter(place).map(q => ({ task, q }))).sort((a, b) => place(a.q) - place(b.q));
};

export const numbered = (list: string[]) => list.map((x, i) => `${i + 1}. ${x || '(empty)'}`).join('\n');
/** The whole question and its right answer as plain text, for saved results. */
export function inWords(t: Task, q: Question): { question: string; right: string } {
  const gap = (s = '') => s.replace(/\{(\d+|BLANK)\}/g, '____');
  const options = (q.options ?? q.summaries?.map(s => s.text) ?? []).map(o => `- ${o}`).join('\n');
  const body = isAudio(t) ? `Recording: ${script(t, q)}` : q.topic ?? q.situation ?? q.passage ?? q.text ?? q.describe ?? '';
  const right = t.id === 'write-from-dictation' ? q.text
    : q.blanks ? numbered(q.blanks.map(b => b.correctAnswer)) : q.correctWords ? numbered(q.correctWords) : q.paragraphs ? numbered(q.paragraphs)
      : q.incorrectWords?.join(', ') ?? q.correctAnswers?.join('\n') ?? q.summaries?.find(s => s.id === q.correctSummaryId)?.text ?? q.correctAnswer ?? q.answer;
  return { question: [gap(body), t.id === 'answer-short-question' ? '' : q.question, options, t.id === 'reorder-paragraphs' ? 'Put the paragraphs in the right order.' : ''].filter(Boolean).join('\n\n'), right: String(right ?? '') };
}
