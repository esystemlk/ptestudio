'use client';
import { useStudio } from '@/components/studio';
import { Lessons } from '@/components/lessons/lessons';
import { earn } from '@/lib/progress';

export default function LessonsPage() {
  const { user, pte, save } = useStudio(), scores = pte.scores ?? {};
  const done = (id: string, score: number) => { const key = `lessons:${id}`, { xp, streak, best, lastDay, days, done } = earn(pte, key); void save({}, { xp, streak, best, lastDay, days, done, scores: { ...scores, [key]: Math.max(scores[key] ?? 0, score) } }); };
  return <Lessons uid={user.uid} best={Object.fromEntries(Object.entries(scores).filter(([k]) => k.startsWith('lessons:')).map(([k, v]) => [k.slice(8), v]))} onDone={done} practiceHref={task => `/practice/${task}`} />;
}
