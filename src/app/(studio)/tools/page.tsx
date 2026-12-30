import Link from 'next/link';
import { Heading, Icon } from '@/components/ui';
import type { IconName } from '@/lib/art';

export const metadata = { title: 'Study tools' };
const tools: [title: string, text: string, icon: IconName, skill: string, href: string, button: string][] = [
  ['Writing tests', 'Timed writing tests, separate from the full mocks.', 'pen', 'writing', '/mocks', 'See writing tests'],
  ['Reading tests', 'Two free reading tests, checked at once.', 'book', 'reading', '/mocks/reading/1', 'Open reading test 1'],
  ['Listening tests', 'Five free listening tests, checked at once.', 'headphones', 'listening', '/mocks/listening/1', 'Open listening test 1'],
  ['Speaking tests', 'Five speaking tests with exam timing, marked by AI.', 'mic', 'speaking', '/mocks/speaking/1', 'Open speaking test 1'],
  ['My study plan', 'The next seven days, planned around your exam date and your weak skill.', 'target', 'listening', '/plan', 'Open my plan'],
  ['Weekly report', 'What you did this week, next to the week before.', 'chart', 'reading', '/progress#week', 'See my week'],
  ['Exam guide and resources', 'The test format, videos, test day and your course files.', 'document', 'writing', '/exam', 'Open the guide'],
  ['Help and contact', 'Quick answers, and how to reach SmartLabs.', 'help', 'speaking', '/help', 'Get help'],
];
export default function Tools() {
  return <div className="page"><Heading title="More ways to move forward." text="The useful PTE tools, in one study space." />
    <div className="tool-grid stagger">{tools.map(([title, text, icon, skill, href, button]) => <article className={`panel tool-card ${skill}`} key={title}><span className="skill-icon"><Icon name={icon} /></span><h3>{title}</h3><p>{text}</p><Link className="button secondary" href={href}>{button}</Link></article>)}</div></div>;
}
