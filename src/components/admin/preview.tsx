'use client';
import { useState } from 'react';
import { hasAudio, type BankQuestion } from '@/lib/bank';
import { inWords, isAudio, script, type Question } from '@/lib/questions';
import type { Task } from '@/lib/tasks';
import { AutoAnswer } from '../practice/answers';
import { AudioControl, usePrompt } from '../practice/audio';

const ignore = () => {};
/** The question with the same parts a student gets. Nothing is marked, saved or charged. */
export function Preview({ task, q: raw }: { task: Task; q: BankQuestion }) {
  const [q] = useState<Question>(() => ({ ...raw, id: 'preview', prediction: undefined })), [graded, setGraded] = useState(false), prompt = usePrompt(task, q), auto = !task.ai && task.id !== 'write-from-dictation';
  const right = inWords(task, q).right;
  return <div className="question-preview"><h3>What students see</h3>
    {hasAudio(task) && <AudioControl prompt={prompt} disabled={false} />}
    {/* eslint-disable-next-line @next/next/no-img-element */}
    {task.id === 'describe-image' && <img className="question-image" src={q.imageUrl} alt="Question" />}
    {!isAudio(task) && task.ai && task.id !== 'describe-image' && <div className="passage">{q.topic ?? q.situation ?? q.passage ?? q.text}</div>}
    {auto && <AutoAnswer key={String(graded)} task={task} q={q} graded={graded} onMark={ignore} />}
    {graded && !auto && right && <p className="note-text"><b>Right answer:</b> {right}</p>}
    {graded && isAudio(task) && <p className="note-text"><b>Recording:</b> {script(task, q)}</p>}
    {(auto || isAudio(task)) && <button type="button" className="button secondary small" onClick={() => setGraded(!graded)}>{graded ? 'Hide answers' : 'Show answers'}</button>}
  </div>;
}
