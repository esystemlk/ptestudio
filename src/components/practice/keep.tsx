'use client';
import { useState } from 'react';
import Link from 'next/link';
import { studioApi } from '@/lib/api';
import { KEEP_DAYS, type Saved } from '@/lib/saved';
import { useStudio } from '../studio';
import { Icon } from '../ui';

export const sharedUrl = (id: string) => `${location.origin}/shared/${id}`;
export function ShareButton({ id, title }: { id: string; title: string }) {
  const { toast } = useStudio();
  const share = async () => {
    const url = sharedUrl(id);
    if (matchMedia('(pointer: coarse)').matches && navigator.share) return void navigator.share({ title, url }).catch(() => {});
    try { await navigator.clipboard.writeText(url); toast('Link copied. Send it to your lecturer.'); } catch { prompt('Copy this link for your lecturer:', url); }
  };
  return <button className="button small" onClick={() => void share()}><Icon name="upload" />Share with lecturer</button>;
}

/** Nothing is kept unless the student presses Save here. */
export function KeepResult({ data, audio }: { data: Saved; audio?: Blob }) {
  const { toast, plan } = useStudio();
  const [saved, setSaved] = useState<{ id: string; expiresAt: number } | null>(null), [busy, setBusy] = useState(false);
  const save = async () => {
    setBusy(true);
    const form = new FormData();
    form.set('data', JSON.stringify(data));
    if (audio) form.set('audio', audio, 'answer');
    try { setSaved(await studioApi('/api/saved', form)); } catch (e) { toast((e as Error).message); } finally { setBusy(false); }
  };
  if (!plan) return <div className="keep notice"><Icon name="bookmark" /><span>Saving a result and sharing it with a lecturer is part of every package. This answer is not kept.</span><Link className="button small secondary" href="/credits">See packages</Link></div>;
  return <div className="keep notice"><Icon name="bookmark" />{saved
    ? <><span>Saved in My library until {new Date(saved.expiresAt).toLocaleDateString()}. Anyone with the link can see this question, answer and result, without your name.</span><ShareButton id={saved.id} title={data.title} /></>
    : <><span>Want a lecturer to check this? Save it for {KEEP_DAYS} days, then share a link. If you don’t save it, your answer is not kept.</span><button className="button small secondary" disabled={busy} onClick={() => void save()}>{busy ? 'Saving…' : `Save for ${KEEP_DAYS} days`}</button></>}</div>;
}
