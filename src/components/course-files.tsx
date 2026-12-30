'use client';
import { useEffect, useState } from 'react';
import { collection, getDocs, query, where } from 'firebase/firestore';
import { db } from '@/firebase';
import { MAIN_SITE } from '@/lib/api';
import { useStudio } from './studio';
import { Icon } from './ui';

interface File { id: string; title?: string; url?: string; resourceType?: string }
/** Files of the courses the student is enrolled in: the same list as smartlabs.lk/resources. */
export function CourseFiles() {
  const { user } = useStudio(), [files, setFiles] = useState<File[] | null>(null), [failed, setFailed] = useState(false);
  useEffect(() => {
    let live = true;
    (async () => {
      const courses = (await getDocs(query(collection(db, 'users', user.uid, 'enrollments'), where('enrollmentStatus', '==', 'active')))).docs.map(d => d.data().courseId).filter(Boolean);
      // shortcut: the first 30 courses (a Firestore limit), split into groups if a student ever has more
      const found = courses.length ? (await getDocs(query(collection(db, 'resources'), where('courseId', 'in', [...new Set(courses)].slice(0, 30))))).docs.map(d => ({ ...d.data(), id: d.id }) as File) : [];
      if (live) setFiles(found);
    })().catch(() => { if (live) setFailed(true); });
    return () => { live = false; };
  }, [user.uid]);
  if (failed) return <p className="files-note" role="alert">Your course files could not be loaded. Check your connection and open this page again.</p>;
  if (!files) return <p className="files-note" role="status">Loading your course files…</p>;
  if (!files.length) return <p className="files-note">You have no course files. Files from a SmartLabs course appear here after you enrol.</p>;
  return <>{files.map(f => { const href = f.resourceType === 'html' ? `${MAIN_SITE}/resources/${f.id}` : f.url; return <div className="resource-row" key={f.id}><span className="skill-icon writing"><Icon name={f.resourceType === 'video' ? 'video' : 'document'} /></span><div><h3>{f.title || 'Course file'}</h3><p>From your course</p></div>{href && /^https:\/\//.test(href) && <a className="button secondary small row-actions" href={href} target="_blank" rel="noreferrer">Open</a>}</div>; })}</>;
}
