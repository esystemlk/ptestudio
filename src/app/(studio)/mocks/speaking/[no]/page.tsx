import { notFound } from 'next/navigation';
import { SpeakingTest } from '@/components/mock/skill';
import { SKILL_TESTS } from '@/lib/skill-test';

export const metadata = { title: 'Speaking test' };
export default async function Page({ params }: { params: Promise<{ no: string }> }) { const { no } = await params; if (!SKILL_TESTS.includes(no)) notFound(); return <SpeakingTest no={no} />; }
