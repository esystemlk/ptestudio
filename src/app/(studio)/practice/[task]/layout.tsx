'use client';
import { useRef } from 'react';
import { useParams } from 'next/navigation';
import { LeoLock } from '@/components/leo';
import { useStudio } from '@/components/studio';
import { poolsFor } from '@/lib/credits';
import { tasks } from '@/lib/tasks';

/** Question types marked by AI need a package or credits. smartlabs.lk checks this again before it marks anything. */
export default function TaskLayout({ children }: { children: React.ReactNode }) {
  const { credits } = useStudio(), { task: id } = useParams(), task = tasks.find(t => t.id === id);
  const open = useRef(false); // using the last credit must not hide the result it paid for
  if (!task?.ai || poolsFor(credits, task).some(c => c.unlimited || c.paid > 0)) open.current = true;
  return open.current ? children : <LeoLock name={task!.name} section={task!.section} />;
}
