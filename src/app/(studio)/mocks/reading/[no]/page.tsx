import { notFound } from 'next/navigation';
import { ReadingTest } from '@/components/mock/reading';

export const metadata = { title: 'Reading test' };
export default async function Page({ params }: { params: Promise<{ no: string }> }) { const { no } = await params; if (no !== '1' && no !== '2') notFound(); return <ReadingTest no={no} />; }
