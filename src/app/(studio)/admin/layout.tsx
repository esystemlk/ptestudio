'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useStudio } from '@/components/studio';

const TABS: [path: string, name: string, adminOnly?: boolean][] = [['', 'Today'], ['/mocks', 'Mock tests'], ['/students', 'Paid students'], ['/payments', 'Payments', true], ['/access', 'Give access', true], ['/messages', 'Notifications', true], ['/errors', 'Errors', true], ['/questions', 'Questions']];

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const { staff, admin } = useStudio(), path = usePathname().replace('/admin', '');
  if (!staff) return <div className="page"><div className="panel empty-state"><h3>This page is for SmartLabs staff.</h3><p>Sign in with your staff account to open it.</p></div></div>;
  const here = TABS.slice(1).find(([p]) => path.startsWith(p))?.[0] ?? (path ? '/questions' : '');
  return <><nav className="desk-tabs" aria-label="Admin pages">{TABS.filter(t => admin || !t[2]).map(([p, name]) => <Link key={p} href={`/admin${p}`} className={here === p ? 'active' : ''} aria-current={here === p ? 'page' : undefined}>{name}</Link>)}</nav>{children}</>;
}
