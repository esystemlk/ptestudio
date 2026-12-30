'use client';
import { Grammar } from '@/components/grammar/grammar';
import { useStudio } from '@/components/studio';
import { earn } from '@/lib/progress';

export default function GrammarPage() {
  const { user, pte, save } = useStudio(), scores = pte.scores ?? {};
  // The best score stays: playing again can only add stars.
  const done = (id: string, score: number) => { const key = `grammar:${id}`, { xp, streak, best, lastDay, days, done } = earn(pte, key); void save({}, { xp, streak, best, lastDay, days, done, scores: { ...scores, [key]: Math.max(scores[key] ?? 0, score) } }); };
  return <Grammar uid={user.uid} best={Object.fromEntries(Object.entries(scores).filter(([k]) => k.startsWith('grammar:')).map(([k, v]) => [k.slice(8), v]))} onDone={done} practiceHref={task => `/practice/${task}`} />;
}
