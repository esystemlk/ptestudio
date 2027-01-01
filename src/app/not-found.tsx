import Link from 'next/link';
import { Logo, Pic } from '@/components/ui';

export const metadata = { title: 'Page not found' };
export default function NotFound() {
  return <main className="shared"><Logo /><section className="panel empty-state"><Pic name="pip/lost" /><h1>We can’t find this page</h1><p>The link may be old. Your work is safe.</p><Link className="button" href="/">Go to my studio</Link></section></main>;
}
