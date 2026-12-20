import { FeedbackPanel } from '@/components/practice/feedback';
import { Logo } from '@/components/ui';
import type { SavedRow } from '@/lib/saved';
import { readSaved } from '@/lib/server/admin';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Shared result', referrer: 'no-referrer' as const };
const day = (ms: number) => new Date(ms).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', timeZone: 'Asia/Colombo' });

/** Open to anyone with the link, so a lecturer needs no login. Shows no student details. */
export default async function Shared({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params, s = (await readSaved(id)) as SavedRow | null;
  if (!s) return <main className="shared"><Logo /><section className="panel empty-state"><h1>This result is no longer here</h1><p>Saved results are deleted after 5 days. Ask the student to save and share it again.</p></section></main>;
  return <main className="shared"><Logo />
    <div className="page-heading"><div><h1>{s.title}</h1><p>Answered on {day(s.createdAt)}. This page is deleted on {day(s.expiresAt)}.</p></div><strong className="big-score">{s.score}</strong></div>
    <section className="panel"><h2>Question</h2>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {s.imageUrl && <img className="question-image" src={s.imageUrl} alt="The image in this question" />}<p className="note-text">{s.question}</p></section>
    <section className="panel"><h2>Student’s answer</h2>{s.audio && <audio controls src={`/api/saved/${id}`} aria-label="The student’s spoken answer" />}{s.answer ? <p className="note-text">{s.answer}</p> : !s.audio && <p>No answer.</p>}</section>
    {s.right && <section className="panel"><h2>Right answer</h2><p className="note-text">{s.right}</p></section>}
    {s.feedback && <section className="panel"><h2>Result and feedback</h2><FeedbackPanel f={s.feedback} /></section>}
  </main>;
}
