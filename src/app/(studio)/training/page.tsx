'use client';
import { useStudio } from '@/components/studio';
import { Training } from '@/components/training/training';
import { earn } from '@/lib/progress';

export default function TrainingPage() {
  const { user, pte, save } = useStudio(), scores = pte.scores ?? {};
  const done = (id: string, score: number) => { const key = `training:${id}`, { xp, streak, best, lastDay, days, done } = earn(pte, key); void save({}, { xp, streak, best, lastDay, days, done, scores: { ...scores, [key]: Math.max(scores[key] ?? 0, score) } }); };
  return <Training uid={user.uid} best={Object.fromEntries(Object.entries(scores).filter(([k]) => k.startsWith('training:')).map(([k, v]) => [k.slice(9), v]))} onDone={done} practiceHref={task => `/practice/${task}`} />;
}
