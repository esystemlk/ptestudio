'use client';
// Questions, AI marking, mocks and credits all stay on smartlabs.lk; the Studio calls it with the student's sign-in.
import { auth } from '@/firebase';
import { report } from './report';

export const MAIN_SITE = process.env.NEXT_PUBLIC_MAIN_SITE || 'https://www.smartlabs.lk';

/** status 402 means the student has no AI credits left. */
export class ApiError extends Error {
  constructor(message: string, public status: number) { super(message); }
}

async function send(url: string, body?: unknown, method = body === undefined ? 'GET' : 'POST', signal?: AbortSignal): Promise<Response> {
  const json = body !== undefined && !(body instanceof FormData);
  const token = await auth.currentUser?.getIdToken();
  if (!token) throw new Error('Please sign in again.');
  const res = await fetch(url, {
    method, signal, headers: { Authorization: `Bearer ${token}`, ...(json ? { 'Content-Type': 'application/json' } : {}) },
    body: json ? JSON.stringify(body) : (body as FormData | undefined),
  }).catch(e => { if (signal?.aborted) throw e; throw new Error('No connection. Check your internet and try again.'); });
  if (res.status >= 500) report('practice', `The server replied ${res.status}`, url.replace(/^https?:\/\/[^/]+/, '').split('?')[0]);
  if (!res.ok) throw new ApiError(((await res.json().catch(() => ({}))) as { error?: string }).error || 'Something went wrong. Please try again.', res.status);
  return res;
}
export const api = async <T>(path: string, body?: unknown, method?: string, signal?: AbortSignal) => (await send(MAIN_SITE + path, body, method, signal)).json() as Promise<T>;
export const apiFile = async (path: string) => (await send(MAIN_SITE + path)).blob();
/** The Studio's own server: saved results. */
export const studioApi = async <T>(path: string, body?: unknown, method?: string) => (await send(path, body, method)).json() as Promise<T>;
