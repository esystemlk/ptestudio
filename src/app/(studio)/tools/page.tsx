import Link from 'next/link';
import { Heading, Icon } from '@/components/ui';
import type { IconName } from '@/lib/art';
import { MAIN_SITE } from '@/lib/api';

export const metadata = { title: 'Study tools' };
const tools: [title: string, text: string, icon: IconName, skill: string, href: string, button: string][] = [
  ['Writing tests', 'Timed writing tests, separate from the full mocks.', 'pen', 'writing', '/mocks', 'See writing tests'],
  ['Reading tests', 'Two free reading tests on smartlabs.lk.', 'book', 'reading', `${MAIN_SITE}/mock-tests/pte/test-1`, 'Open reading test 1'],
  ['Know the PTE format', 'The four skills, the question types and how test day works.', 'mock', 'speaking', `${MAIN_SITE}/pte-exam-guide`, 'Open the exam guide'],
  ['Study plan', 'Plan your weeks before the exam.', 'target', 'listening', `${MAIN_SITE}/study-plan`, 'Open the study plan'],
  ['Study resources', 'Notes and downloads from SmartLabs.', 'document', 'writing', `${MAIN_SITE}/resources`, 'Open resources'],
  ['Help with PTE Studio', 'How practice, mocks, credits and saved results work.', 'help', 'reading', '/guide', 'Get help'],
];
export default function Tools() {
  return <div className="page"><Heading title="More ways to move forward." text="The useful PTE tools, in one study space." />
    <div className="tool-grid stagger">{tools.map(([title, text, icon, skill, href, button]) => <article className={`panel tool-card ${skill}`} key={title}><span className="skill-icon"><Icon name={icon} /></span><h3>{title}</h3><p>{text}</p>{href.startsWith('/') ? <Link className="button secondary" href={href}>{button}</Link> : <a className="button secondary" href={href} target="_blank" rel="noreferrer">{button}</a>}</article>)}</div></div>;
}
