'use client';
import { useCallback, useEffect, useState } from 'react';
import { collection, getDocs, query, where } from 'firebase/firestore';
import { db } from '@/firebase';
import { api } from './api';
import type { FullMeta, Scores } from './mock';
import { findTask, sections } from './tasks';

export interface Attempt { id: string; name: string; kind: string; at: number; status: string; score?: number; results?: Scores; href: string }

/** Every mock the student has taken, newest first: full mocks from smartlabs.lk, writing mocks from their own records. */
export function useAttempts(uid: string) {
  const [list, setList] = useState<Attempt[] | null>(null), [error, setError] = useState('');
  const reload = useCallback(() => {
    setError('');
    const full = async (no: string) => (await api<FullMeta>(`/api/full-mock?mock=${no}`)).history.map((h): Attempt => ({ id: h.id, name: `PTE Academic · Mock 0${no}`, kind: 'Full mock', at: h.createdAt, status: h.status, score: h.results?.overall, results: h.results ?? undefined, href: `/mocks/full/${no}?attempt=${h.id}` }));
    const writing = async () => (await getDocs(query(collection(db, 'mock_attempts'), where('userId', '==', uid)))).docs.map((d): Attempt => { const a = d.data(); return { id: d.id, name: a.mockTitle ?? 'Writing mock', kind: 'Writing mock', at: a.startedAt, status: a.status, score: a.overall?.band, href: `/mocks/writing/${encodeURIComponent(a.mockId)}${a.status === 'scored' ? `?attempt=${d.id}` : ''}` }; });
    Promise.all([full('1'), full('2'), full('3'), writing()]).then(all => setList(all.flat().sort((a, b) => b.at - a.at)), () => setError('We couldn’t load your mock tests. Check your connection and try again.'));
  }, [uid]);
  useEffect(reload, [reload]);
  return { list, error, reload };
}

/** Average of the latest practice score of each question, per skill. Skills with no score yet are left out. */
export function practiceScores(scores: Record<string, number> = {}): Partial<Scores> {
  const mean = (id: string) => { const v = Object.entries(scores).filter(([k]) => findTask(k.split(':')[0])?.section === id).map(([, n]) => n); return v.length ? Math.max(10, Math.round(v.reduce((a, b) => a + b, 0) / v.length)) : undefined; };
  return Object.fromEntries(sections.map(s => [s.id, mean(s.id)]).filter(([, v]) => v !== undefined));
}
