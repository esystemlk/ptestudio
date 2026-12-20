import { Suspense } from 'react';
import { WritingMock } from '@/components/mock/writing';

export const metadata = { title: 'Writing mock test' };
export default async function Page({ params }: { params: Promise<{ id: string }> }) { return <Suspense><WritingMock id={decodeURIComponent((await params).id)} /></Suspense>; }
