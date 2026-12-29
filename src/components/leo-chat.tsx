'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import { api, ApiError } from '@/lib/api';
import { audioType, blocks, bold } from '@/lib/chat-text';
import { LeoPic } from './leo';
import { meter } from './practice/recorder';
import { useStudio } from './studio';
import { Icon } from './ui';

// Leo's chat. The rules, limits and AI are on smartlabs.lk (/api/leo/chat). Files go to the AI and are not kept.
interface Marking { title: string; marks: { name: string; score: number; max: number; comment: string }[]; total: number; max: number; why: string; main: string[]; support: string[]; missed: string[]; wrong: string[] }
interface Message { from: 'student' | 'leo'; text: string; at: number; file?: 'photo' | 'audio' | 'both'; seen?: string; marking?: Marking | null; sent?: Attached[] }
interface Chat { id: string; title: string; at: number }
interface Attached { blob: Blob; kind: 'photo' | 'audio'; url: string }

const FILES = { photo: ['Photo', 'What Leo saw'], audio: ['Recording', 'What Leo heard'], both: ['Photo and recording', 'What Leo saw and heard'] };
const MAX_FILE = 4 * 1024 * 1024, MAX_RECORDING = 180;
const STARTERS: [label: string, text: string, send: boolean][] = [
  ['What are my weak points?', 'What are my weak points, and what should I do first?', true],
  ['Make my study plan', 'Make a study plan for me until my exam.', true],
  ['Give me grammar exercises', 'Give me 5 short grammar exercises about the mistakes I make. Wait for my answers, then correct them.', true],
  ['Check my essay', 'Please check my essay.\n\nQuestion: \n\nMy essay: ', false],
  ['Check my speaking', 'Please check how I describe this picture.', false],
];

const Inline = ({ s }: { s: string }) => <>{bold(s).map((x, i) => (x.strong ? <strong key={i}>{x.text}</strong> : x.text))}</>;
const Rich = ({ text }: { text: string }) => <>{blocks(text).map((b, i) => {
  if (b.kind === 'h') return <h3 key={i}><Inline s={b.lines[0]} /></h3>;
  if (b.kind === 'p') return <p key={i}><Inline s={b.lines.join('\n')} /></p>;
  const items = b.lines.map((l, j) => <li key={j}><Inline s={l} /></li>);
  return b.kind === 'ul' ? <ul key={i}>{items}</ul> : <ol key={i} start={b.start}>{items}</ol>;
})}</>;

const Points = ({ title, items, tone }: { title: string; items: string[]; tone: string }) => (items.length ? <div className={`chat-points ${tone}`}><h4>{title}</h4><ul>{items.map((x, i) => <li key={i}>{x}</li>)}</ul></div> : null);
function Marks({ m }: { m: Marking }) {
  return <section className="chat-marks" aria-label={`Leo’s marks for ${m.title}`}><header><b>{m.title}</b><strong>{m.total}/{m.max}</strong></header>
    {m.why && <p className="chat-zero" role="note">{m.why}</p>}
    <div className="chat-lists"><Points title="Main points you gave" items={m.main} tone="good" /><Points title="Supporting points you gave" items={m.support} tone="good" /><Points title="Points you missed" items={m.missed} tone="miss" /><Points title="Not correct" items={m.wrong} tone="bad" /></div>
    <dl>{m.marks.map(x => <div key={x.name}><dt>{x.name}<b>{x.score}/{x.max}</b></dt>{x.comment && <dd>{x.comment}</dd>}</div>)}</dl>
    <small>Leo’s estimate, using Pearson’s public score guide. It is not a Pearson score.</small></section>;
}

/** Smaller photos upload fast on a phone, and stay readable for the AI. */
async function shrink(file: Blob): Promise<Blob | null> {
  const img = await createImageBitmap(file).catch(() => null);
  if (!img) return null;
  const k = Math.min(1, 1600 / Math.max(img.width, img.height)), c = document.createElement('canvas');
  c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
  const g = c.getContext('2d')!; g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(img, 0, 0, c.width, c.height); img.close();
  return new Promise(r => c.toBlob(r, 'image/jpeg', 0.85));
}

export function LeoChat() {
  const { open, close, toast } = useStudio();
  const [chats, setChats] = useState<Chat[] | null>(null), [left, setLeft] = useState<number | null>(null), [problem, setProblem] = useState(''), [side, setSide] = useState(false);
  const [id, setId] = useState(''), [messages, setMessages] = useState<Message[]>([]), [loading, setLoading] = useState(false), [full, setFull] = useState(false);
  const [text, setText] = useState(''), [files, setFiles] = useState<Attached[]>([]), [busy, setBusy] = useState(false), [rec, setRec] = useState<number | null>(null), [volume, setVolume] = useState('');
  const chat = useRef(''), abort = useRef<AbortController | null>(null), media = useRef<MediaRecorder | null>(null), urls = useRef<string[]>([]), alive = useRef(true);
  const picker = useRef<HTMLInputElement>(null), box = useRef<HTMLTextAreaElement>(null), end = useRef<HTMLDivElement>(null);

  const list = useCallback(() => api<{ chats: Chat[]; left: number }>('/api/leo/chat').then(d => { setChats(d.chats); setLeft(d.left); setProblem(''); }, e => setProblem(e.message)), []);
  useEffect(() => { void list(); }, [list]);
  useEffect(() => { alive.current = true; return () => { alive.current = false; abort.current?.abort(); if (media.current?.state === 'recording') media.current.stop(); urls.current.forEach(u => URL.revokeObjectURL(u)); }; }, []);
  useEffect(() => { const b = box.current; if (b) { b.style.height = 'auto'; b.style.height = `${Math.min(b.scrollHeight, 200)}px`; } }, [text]);
  useEffect(() => { if (messages.length) end.current?.scrollIntoView({ block: messages[messages.length - 1].from === 'leo' ? 'start' : 'end' }); }, [messages]);

  const attach = (blob: Blob, kind: Attached['kind']) => { const url = URL.createObjectURL(blob); urls.current.push(url); setFiles(l => [...l.filter(x => x.kind !== kind), { blob, kind, url }].sort((a, b) => b.kind.localeCompare(a.kind))); }; // one photo and one recording, the photo first
  const show = (next: string) => { abort.current?.abort(); chat.current = next; setId(next); setMessages([]); setProblem(''); setFull(false); setSide(false); };
  const start = () => { show(''); setText(''); setFiles([]); box.current?.focus(); };
  const openChat = async (next: string) => {
    show(next); setLoading(true);
    try { const d = await api<{ messages: Message[] }>(`/api/leo/chat?id=${next}`); if (chat.current === next) setMessages(d.messages); }
    catch (e) { if (chat.current === next) setProblem((e as Error).message); } finally { if (chat.current === next) setLoading(false); }
  };
  const remove = (c: Chat) => open('Delete this chat?', <><p>“{c.title}” will be deleted. This cannot be undone.</p><div className="modal-actions"><button className="button secondary" onClick={close}>Keep it</button><button className="button" onClick={() => {
    close(); const f = new FormData(); f.set('chat', c.id); f.set('delete', 'yes');
    api('/api/leo/chat', f).then(() => { setChats(l => l && l.filter(x => x.id !== c.id)); if (chat.current === c.id) start(); }, e => toast(e.message));
  }}>Delete</button></div></>);

  const choose = async (f?: File | null) => {
    if (picker.current) picker.current.value = '';
    if (!f) return;
    if (f.type.startsWith('image/')) { const small = await shrink(f); return small ? attach(small, 'photo') : toast('This photo could not be opened. Use a JPG or PNG photo, or a screenshot.'); }
    const type = audioType(f.name, f.type);
    if (!type) return toast('Leo can open photos and audio files.');
    if (f.size < 800 || f.size > MAX_FILE) return toast('Choose an audio file smaller than 4 MB.');
    attach(new Blob([f], { type }), 'audio');
  };

  const record = async () => {
    if (media.current?.state === 'recording') return media.current.stop();
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') return toast('This browser cannot record. Add an audio file instead.');
    const s = await navigator.mediaDevices.getUserMedia({ audio: true }).catch(() => null);
    if (!s) return toast('The microphone is blocked. Allow it in your browser, or add an audio file.');
    if (!alive.current || (media.current as MediaRecorder | null)?.state === 'recording') return s.getTracks().forEach(t => t.stop());
    const type = MediaRecorder.isTypeSupported('audio/webm;codecs=opus') ? 'audio/webm;codecs=opus' : '', chunks: Blob[] = [];
    const mr = new MediaRecorder(s, { ...(type ? { mimeType: type } : {}), audioBitsPerSecond: 32000 }), closeMeter = meter(s, setVolume), from = Date.now();
    const timer = setInterval(() => { const n = Math.floor((Date.now() - from) / 1000); setRec(n); if (n >= MAX_RECORDING && mr.state === 'recording') mr.stop(); }, 250);
    mr.ondataavailable = e => { if (e.data.size) chunks.push(e.data); };
    mr.onstop = () => {
      clearInterval(timer); closeMeter(); s.getTracks().forEach(t => t.stop());
      if (!alive.current) return;
      setRec(null); const blob = new Blob(chunks, { type: mr.mimeType || 'audio/webm' });
      if (blob.size < 800) toast('That recording was empty. Check your microphone and try again.'); else attach(blob, 'audio');
    };
    media.current = mr; mr.start(); setRec(0);
  };

  // shortcut: Stop only stops the waiting. Smartlabs.lk may still finish and keep that reply, and count it. Cancel it there if students ask.
  const send = async (say = text) => {
    const words = say.trim(), sent = files;
    if (busy || loading || full || rec !== null || (!words && !sent.length)) return;
    if (sent.reduce((n, x) => n + x.blob.size, 0) > MAX_FILE) return toast('The photo and the recording are too big together. Use a shorter recording.');
    const kind = sent.length > 1 ? 'both' : sent[0]?.kind;
    const to = chat.current || crypto.randomUUID(), before = messages, me = new AbortController();
    chat.current = to; setId(to); abort.current = me; setBusy(true); setProblem(''); setText(''); setFiles([]);
    setMessages([...before, { from: 'student', text: words, at: Date.now(), file: kind, sent }]);
    const form = new FormData(); form.set('chat', to); form.set('text', words); sent.forEach(x => form.append('file', x.blob, x.kind));
    try {
      const d = await api<{ messages: [Message, Message]; left: number }>('/api/leo/chat', form, undefined, me.signal);
      setLeft(d.left);
      if (chat.current === to) setMessages([...before, { ...d.messages[0], sent }, d.messages[1]]);
      setChats(l => [{ id: to, title: l?.find(c => c.id === to)?.title ?? (words.replace(/\s+/g, ' ').slice(0, 60) || `A ${FILES[kind!][0].toLowerCase()}`), at: Date.now() }, ...(l ?? []).filter(c => c.id !== to)]);
    } catch (e) {
      // The message goes back into the box, so nothing the student wrote or recorded is lost.
      if (chat.current === to) { setMessages(before); setText(words); setFiles(sent); if (!me.signal.aborted) { setProblem((e as Error).message); setFull(e instanceof ApiError && e.status === 409); } }
    } finally { if (abort.current === me) { abort.current = null; setBusy(false); } }
  };

  const copy = (m: Message) => navigator.clipboard.writeText(m.text.replace(/\*\*(.+?)\*\*/g, '$1')).then(() => toast('Copied.'), () => toast('Your browser did not allow copying.'));
  const clock = (n: number) => `${Math.floor(n / 60)}:${String(n % 60).padStart(2, '0')}`;

  return <div className={`leo-chat ${side ? 'show-side' : ''}`}>
    <aside className="panel chat-side" aria-label="Your chats"><button className="button small" onClick={start}><Icon name="plus" />New chat</button>
      {chats?.length ? <ul>{chats.map(c => <li key={c.id} className={c.id === id ? 'active' : ''}><button className="chat-open" aria-current={c.id === id || undefined} onClick={() => void openChat(c.id)}>{c.title}<small>{new Date(c.at).toLocaleDateString()}</small></button><button className="chat-icon" aria-label={`Delete ${c.title}`} onClick={() => remove(c)}><Icon name="trash" /></button></li>)}</ul> : <p>{chats ? 'Your chats are kept here for 30 days.' : 'Opening your chats…'}</p>}</aside>
    <section className="panel chat-main" aria-label="Chat with Leo">
      <div className="chat-bar"><button className="text-button" aria-expanded={side} onClick={() => setSide(s => !s)}>{side ? 'Back to chat' : 'Past chats'}</button><button className="text-button" onClick={start}><Icon name="plus" />New chat</button></div>
      <div className="chat-log" role="log" aria-live="polite" tabIndex={0} aria-label="Messages">
        {!messages.length && (loading ? <p className="chat-note">Opening this chat…</p> : <div className="chat-hello"><LeoPic /><div><h2>What shall we work on?</h2><p>Ask about English or PTE. You can send a photo and a recording together. To check an answer, send the question too.</p>
          <div className="chat-starters">{STARTERS.map(([label, t, now]) => <button key={label} onClick={() => { if (now) void send(t); else { setText(t); box.current?.focus(); } }}>{label}</button>)}</div></div></div>)}
        {messages.map((m, i) => <article key={i} className={`chat-msg ${m.from}`} aria-label={m.from === 'leo' ? 'Leo' : 'You'} ref={i === messages.length - 1 ? end : undefined}>
          {m.sent?.map(x => (x.kind === 'photo' /* eslint-disable-next-line @next/next/no-img-element */ ? <img key={x.url} src={x.url} alt="Your photo" /> : <audio key={x.url} controls src={x.url} aria-label="Your recording" />))}
          {m.file && !m.sent && <span className="pill">{FILES[m.file][0]}, not kept</span>}
          {m.from === 'leo' ? <Rich text={m.text} /> : m.text && <p>{m.text}</p>}
          {m.seen && <details><summary>{FILES[m.file ?? 'audio'][1]}</summary><p>{m.seen}</p></details>}
          {m.marking && <Marks m={m.marking} />}
          {m.from === 'leo' && <button className="chat-icon" aria-label="Copy this message" onClick={() => void copy(m)}><Icon name="copy" /></button>}</article>)}
        {busy && <p className="chat-note chat-wait" role="status"><LeoPic pose="thinker" />Leo is thinking…</p>}
      </div>
      {problem && <div className="notice problem" role="alert"><span>{problem}</span>{full ? <button className="button small" onClick={start}>New chat</button> : !chats && <button className="button small" onClick={() => void list()}>Try again</button>}</div>}
      <form className="chat-box" onSubmit={e => { e.preventDefault(); void send(); }}>
        {files.map(x => <div className="chat-file" key={x.url}>{x.kind === 'photo' /* eslint-disable-next-line @next/next/no-img-element */ ? <img src={x.url} alt="Photo to send" /> : <audio controls src={x.url} aria-label="Audio to send" />}<button type="button" className="chat-icon" aria-label={x.kind === 'photo' ? 'Remove the photo' : 'Remove the recording'} onClick={() => setFiles(l => l.filter(f => f !== x))}><Icon name="close" /></button></div>)}
        {rec !== null && <p className="chat-rec" role="status"><b>Recording {clock(rec)}</b> {volume || 'Speak now.'}</p>}
        <textarea ref={box} rows={1} value={text} maxLength={6000} aria-label="Message to Leo" placeholder="Write to Leo" onChange={e => setText(e.target.value)}
          onPaste={e => { const f = [...e.clipboardData.files].find(x => x.type.startsWith('image/')); if (f) { e.preventDefault(); void choose(f); } }}
          onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing && matchMedia('(pointer:fine)').matches) { e.preventDefault(); void send(); } }} />
        <div className="chat-tools"><button type="button" className="chat-icon" disabled={busy || rec !== null} aria-label="Add a photo or audio file" onClick={() => picker.current?.click()}><Icon name="upload" /></button>
          <button type="button" className={`chat-icon ${rec !== null ? 'on' : ''}`} disabled={busy} aria-label={rec !== null ? 'Stop recording' : 'Record your voice'} onClick={() => void record()}><Icon name={rec !== null ? 'stop' : 'mic'} /></button>
          <small>{left !== null && `${left} messages left today`}</small>
          {busy ? <button type="button" className="chat-send" aria-label="Stop" onClick={() => abort.current?.abort()}><Icon name="stop" /></button> : <button className="chat-send" aria-label="Send" disabled={(!text.trim() && !files.length) || rec !== null || loading || full}><Icon name="send" /></button>}</div>
        <input ref={picker} type="file" multiple className="hidden-file" accept="image/*,audio/*,.opus,.m4a" tabIndex={-1} aria-label="Add a photo or audio file" onChange={e => void Promise.all([...(e.target.files ?? [])].map(choose))} />
      </form>
      <p className="chat-foot">Leo is an AI and can make mistakes. Files are not kept.</p>
    </section></div>;
}
