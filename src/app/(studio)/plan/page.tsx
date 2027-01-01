'use client';
import Link from 'next/link';
import { Onboarding } from '@/components/dialogs';
import { useStudio } from '@/components/studio';
import { Heading, Icon, Pic, Says } from '@/components/ui';
import { practiceScores } from '@/lib/attempts';
import { poolsFor } from '@/lib/credits';
import { makePlan, type PlanDay } from '@/lib/plan';
import { countDone, dayKey } from '@/lib/progress';
import { sections, tasks } from '@/lib/tasks';

const TITLE: Record<PlanDay['kind'], string> = { practice: '', mock: 'Mock test day', light: 'Light day. Rest early.', exam: 'Exam day. Good luck!' };

export default function StudyPlan() {
  const { pte, exam, target, credits, paid, open } = useStudio(), goal = pte.goal ?? 20;
  // Plan AI tasks only for a student who can pay for the marking of all of them.
  const ai = tasks.filter(t => t.ai).every(t => poolsFor(credits, t).some(c => c.unlimited || c.paid > 0));
  const plan = makePlan({ exam, goal, weak: pte.weak, skills: practiceScores(pte.scores), ai }), focus = sections.find(s => s.id === plan.focus)!.name;
  const change = <button className="button secondary" onClick={() => open('Update your study plan', <Onboarding />)}>Change my plan</button>;
  return <div className="page"><Heading title="Your study plan" text="The next seven days. It changes by itself as your scores change.">{change}</Heading>
    <section className="panel plan-facts"><div><small>Exam</small><strong>{plan.left === null ? 'No date yet' : plan.left === 0 ? 'Today' : `${plan.left} day${plan.left === 1 ? '' : 's'} to go`}</strong></div><div><small>Target score</small><strong>{target}</strong></div><div><small>Each day</small><strong>{goal} minutes</strong></div><div><small>Main focus</small><strong>{focus}</strong></div></section>
    {plan.left === 1 ? <Says pic="pip/tomorrow" title="Your exam is tomorrow.">Pack your ID and set your alarm. Do only a little practice today.</Says> : <Says pic="pip/plan" title="One day at a time.">Start with today’s first task. The plan marks it done for you.</Says>}
    {plan.left === null && <div className="notice"><Icon name="clock" /><span>Add your exam date and the plan will count down to it.</span></div>}
    <div className="notice"><Icon name="book" /><span>New to English rules? Play one short grammar lesson before you practise.</span><Link className="button small secondary" href="/grammar">Open Grammar</Link></div>
    <div className="plan-days">{plan.days.map((d, i) => { const date = new Date(`${d.key}T00:00`); return <section className={`panel plan-day ${i ? '' : 'now'}`} key={d.key}><h2>{i === 0 ? 'Today' : date.toLocaleDateString('en-GB', { weekday: 'long' })}<small>{date.toLocaleDateString('en-GB', { day: 'numeric', month: 'long' })}</small></h2>
      {d.kind === 'light' && <Pic name="pip/rest" />}{TITLE[d.kind] && <p><b>{TITLE[d.kind]}</b></p>}
      {d.kind === 'mock' && <p>{paid ? <>Take a <Link href="/mocks">full mock</Link> if you have about 3 hours. If not, take a skill test.</> : <>Take a free <Link href="/mocks/listening/1">listening test</Link> and a free <Link href="/mocks/reading/1">reading test</Link>.</>}</p>}
      {d.kind === 'exam' && <p>Eat well, arrive early and bring your ID. <Link href="/exam#day">See the test day list</Link>.</p>}
      {d.items.map(({ task, count, minutes }) => { const done = i ? 0 : Math.min(count, countDone(pte, task.id, dayKey())), all = done === count; return <Link className="plan-item" key={task.id} href={`/practice/${task.id}`}><span className={`skill-icon ${task.section}`}><Icon name={all ? 'check' : sections.find(s => s.id === task.section)!.icon} /></span><span><b>{task.name}</b><small>{sections.find(s => s.id === task.section)!.name} · {count} question{count === 1 ? '' : 's'} · {minutes} min</small></span>{!i && <em>{all ? 'Done' : `${done}/${count}`}</em>}</Link>; })}</section>; })}</div>
    {!ai && <div className="notice"><Icon name="help" /><span>This plan uses the question types that are free to check. With a package or AI credits, it also includes speaking and writing.</span><Link className="button small secondary" href="/credits">See packages</Link></div>}</div>;
}
