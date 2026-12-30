import Link from 'next/link';
import { CourseFiles } from '@/components/course-files';
import { Heading, Icon } from '@/components/ui';
import { MAIN_SITE } from '@/lib/api';
import { tasks } from '@/lib/tasks';

export const metadata = { title: 'Exam guide and resources' };
const PEARSON = 'https://www.pearsonpte.com/pte-academic/test-format';
/** Section times: pearsonpte.com, checked 30 December 2026. */
const parts = [
  { name: 'Part 1. Speaking and writing', time: '76 to 84 minutes', has: ['speaking', 'writing'], text: 'It starts with a short introduction about yourself that is not scored.' },
  { name: 'Part 2. Reading', time: '23 to 30 minutes', has: ['reading'], text: 'One clock for the whole part, so do not stay too long on one question.' },
  { name: 'Part 3. Listening', time: '31 to 39 minutes', has: ['listening'], text: 'Every recording plays once. Take notes while you listen.' },
];
const videos = [['axkn_Piyza4', 'Inside the PTE test centre'], ['k-L-y-UUQFc', 'How to book your PTE exam'], ['WX7H1rD4xi4', 'How to create a myPTE account'], ['G8Tb6gdKGvQ', 'IELTS or PTE?'], ['x1B40yzyWYE', 'More exam guidance']];
const day = [
  ['The week before', ['Take your last full mock three days before the exam, not the night before.', 'Check that the name on your booking is the same as the name on your ID.', 'Find the test centre on a map and plan how to get there.']],
  ['On the day', ['Bring the ID that your booking asks for. For most people it is a passport.', 'Arrive early. Your booking email says when to be there.', 'Leave your phone, watch and notes in the locker.', 'Test the headphones and microphone carefully before you start.']],
  ['In the test', ['Speak at your normal volume. Other people will be speaking too.', 'Start speaking after the beep and do not stop for long. The microphone closes after a silence.', 'Answer every question. An empty answer gets no marks.', 'After it: most results come in about two days. A score is valid for two years.']],
] as const;

export default function ExamGuide() {
  return <div className="page"><Heading title="Exam guide and resources" text="How PTE Academic works, what to do on test day, and your study files." />
    <div className="section-heading"><h2>The test: about 2 hours, 3 parts</h2><a className="text-button" href={PEARSON} target="_blank" rel="noreferrer">Official Pearson format</a></div>
    <div className="card-grid">{parts.map(p => <section className="panel exam-part" key={p.name}><h3>{p.name}</h3><p><Icon name="clock" /> {p.time}</p><p>{p.text}</p><ul>{tasks.filter(t => p.has.includes(t.section)).map(t => <li key={t.id}><Link href={`/practice/${t.id}`}>{t.name}</Link></li>)}</ul></section>)}</div>
    <div className="section-heading" id="day"><h2>Test day list</h2></div>
    <div className="card-grid">{day.map(([title, list]) => <section className="panel exam-part" key={title}><h3>{title}</h3><ul>{list.map(x => <li key={x}>{x}</li>)}</ul></section>)}</div>
    <div className="section-heading"><h2>Watch before you book</h2></div>
    <div className="card-grid">{videos.map(([id, title]) => <section className="panel exam-video" key={id}><iframe src={`https://www.youtube-nocookie.com/embed/${id}`} title={title} loading="lazy" allow="encrypted-media; picture-in-picture; fullscreen" allowFullScreen /><h3>{title}</h3></section>)}</div>
    <div className="notice"><Icon name="help" /><span>Rules and dates can change. Always check your booking on the official Pearson website.</span></div>
    <div className="section-heading"><h2>Study files</h2></div>
    <section className="panel"><CourseFiles />
      {[['PTE essay topics 2026', 'essay-topics-2026'], ['PTE workshop document', 'workshop-document']].map(([name, path]) => <div className="resource-row" key={path}><span className="skill-icon writing"><Icon name="document" /></span><div><h3>{name}</h3><p>Opens on smartlabs.lk</p></div><a className="button secondary small row-actions" href={`${MAIN_SITE}/resources/${path}`} target="_blank" rel="noreferrer">Open</a></div>)}</section></div>;
}
