import Link from 'next/link';
import { Heading, Icon } from '@/components/ui';

export const metadata = { title: 'Help and contact' };
const answers: [string, React.ReactNode][] = [
  ['The recording does not play', 'Some browsers stop sound that starts by itself. Press Play. If it happens often, use Chrome, Edge, Opera or Opera GX, and check that the tab is not muted.'],
  ['The microphone does not work', 'Allow the microphone when the browser asks. If you blocked it before, open the site settings next to the web address, set Microphone to Allow, then load the page again. Close other apps that use the microphone.'],
  ['What is free and what needs a package?', <>Twelve question types, the reading tests and the listening tests are free. AI marking, Leo’s reviews and saved results need a package or credits. <Link href="/credits">See packages</Link>.</>],
  ['What does one credit do?', 'One AI credit marks one speaking or writing answer. One mock credit starts one full mock or one writing test. If marking fails, you keep the credit.'],
  ['I paid but my credits are not here', 'Wait two minutes, then load the page again. If they are still missing, send us your payment receipt and the email you sign in with.'],
  ['Do I use the same account as smartlabs.lk?', 'Yes. Your email, credits and packages are the same on both.'],
  ['My mock closed in the middle', <>Open <Link href="/mocks">Mock tests</Link> and press Continue. The clock keeps running while you are away, and no new credit is used.</>],
  ['How long are my results kept?', 'Your scores stay in My progress. A full result that you save with a package is kept for 5 days, so your lecturer can open its link.'],
];
export default function Help() {
  return <div className="page"><Heading title="Help and contact" text="Quick answers first. If they do not help, talk to us." />
    <section className="panel">{answers.map(([q, a]) => <details className="mock-row" key={q}><summary><b>{q}</b></summary><div><p>{a}</p></div></details>)}</section>
    <div className="section-heading"><h2>Talk to SmartLabs</h2></div>
    <section className="panel">{([['send', 'WhatsApp', '070 691 4652', 'https://wa.me/94706914652', 'Send a message'], ['mic', 'Phone', '070 691 4652', 'tel:+94706914652', 'Call'], ['document', 'Email', 'info@smartlabs.lk', 'mailto:info@smartlabs.lk', 'Write an email']] as const).map(([icon, name, text, href, button]) => <div className="resource-row" key={name}><span className="skill-icon speaking"><Icon name={icon} /></span><div><h3>{name}</h3><p>{text}</p></div><a className="button secondary small row-actions" href={href} {...(href.startsWith('https') ? { target: '_blank', rel: 'noreferrer' } : {})}>{button}</a></div>)}</section>
    <div className="notice"><Icon name="clock" /><span>Monday to Friday 9:00 AM to 6:00 PM, Saturday 10:00 AM to 4:00 PM, Sri Lanka time. Tell us the page, what happened and the email you sign in with. Never send your password.</span></div>
    <div className="practice-actions"><Link className="button secondary" href="/guide">New here? See Getting started</Link></div></div>;
}
