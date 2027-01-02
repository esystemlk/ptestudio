import { Suspense } from 'react';
import { notFound } from 'next/navigation';
import { FullMock } from '@/components/mock/full';

export const metadata = { title: 'Full mock test' };
export default async function Page({ params }: { params: Promise<{ no: string }> }) {
  const { no } = await params;
  if (!['1', '2', '3'].includes(no)) notFound(); // smartlabs.lk treats any other number as mock 1
  return <Suspense><FullMock no={no} /></Suspense>;
}
