import Link from 'next/link';
import { Heading, Icon } from '@/components/ui';
import type { IconName } from '@/lib/art';
import { sections } from '@/lib/tasks';

export const metadata = { title: 'Getting started' };
const steps: [IconName, string, string, string, string][] = [
  ['target', 'Set your direction', 'Choose a target score in Settings. Your dashboard will keep that goal close.', '/settings', 'Set my goal'],
  ['grid', 'Find your question type', 'Open Practice, pick a skill, then choose from all 22 PTE question types.', '/practice', 'Explore practice'],
  ['mic', 'Answer in your own way', 'Speak into your microphone or type directly in the practice space.', '/practice/read-aloud', 'Try an answer'],
  ['target', 'Let Leo correct your English', 'After any answer, ask Leo to show your mistakes, explain the rule and give you short exercises. Part of every package.', '/leo', 'Meet Leo'],
  ['bookmark', 'Save what matters', 'With a package, save a result for 5 days and share its link with a lecturer. Find it in My library with your saved questions.', '/library', 'Open my library'],
  ['mock', 'Rehearse the experience', 'Read the test details, check your equipment, then take a full mock.', '/mocks', 'Explore mocks'],
  ['chart', 'Turn feedback into your next step', 'Review your attempts and mock reports, then choose what to practise next.', '/progress', 'Explore progress'],
];
export default function Guide() {
  return <div className="page"><Heading title="A little guidance. A confident start." text="Everything you need to find your way around PTE Studio."><Link className="button secondary" href="/help">Help and contact</Link></Heading>
    <div className="guide-grid stagger">{steps.map(([icon, title, text, href, cta], i) => <article className="panel guide-step" key={title}><span className={`skill-icon ${sections[i % 4].id}`}><Icon name={icon} /></span><div><h3>{title}</h3><p>{text}</p><Link className="text-button" href={href}>{cta}</Link></div></article>)}</div></div>;
}
