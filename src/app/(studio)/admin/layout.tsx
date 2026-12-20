'use client';
import { useStudio } from '@/components/studio';

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return useStudio().staff ? children : <div className="page"><div className="panel empty-state"><h3>This page is for SmartLabs staff.</h3><p>Sign in with your staff account to add questions.</p></div></div>;
}
