// What a correct question looks like, for all 22 task types. Uploads, the admin forms and the server all use these same checks.
// The saved shape is the one smartlabs.lk and the mobile app already read from pte_questions: never rename a field here.
import { wrongWords } from './mark.ts';
import type { Question } from './questions';
import type { Task } from './tasks';

export const MAX_UPLOAD = 200, MAX_MEDIA = 4 * 1024 * 1024;
type Raw = Record<string, unknown>;
/** no and month: only for predictions. */
export interface BankQuestion extends Omit<Question, 'id' | 'prediction' | 'group'> { prediction?: boolean; no?: number; month?: string; category?: string }
export type Status = 'draft' | 'live' | 'hidden';
export interface BankRow { id: string; status: Status; by?: string; createdAt: number; q: BankQuestion }

/** The text field each task cannot work without. */
const MAIN: Record<string, keyof BankQuestion> = {
  'read-aloud': 'text', 'repeat-sentence': 'text', 'write-from-dictation': 'text', 'retell-lecture': 'transcript', 'summarize-group-discussion': 'transcript', 'summarize-spoken-text': 'transcript',
  'answer-short-question': 'question', 'respond-to-situation': 'situation', 'summarize-written-text': 'passage', 'write-essay': 'topic',
  'rw-fill-in-the-blanks': 'passage', 'reading-mcq-multiple': 'passage', 'reading-mcq-single': 'passage', 'fill-in-the-blanks': 'passage',
  'listening-mcq-multiple': 'audioText', 'listening-mcq-single': 'audioText', 'highlight-correct-summary': 'audioText', 'highlight-incorrect-words': 'audioText', 'select-missing-word': 'audioTextStart',
};
export const mainField = (t: Task) => MAIN[t.id];
/** These need only one text, so a plain list of texts can be uploaded. */
export const isPlain = (t: Task) => ['read-aloud', 'repeat-sentence', 'write-from-dictation', 'retell-lecture', 'summarize-group-discussion', 'summarize-spoken-text', 'respond-to-situation', 'summarize-written-text', 'write-essay'].includes(t.id);
export const hasAudio = (t: Task) => t.section === 'listening' || ['repeat-sentence', 'retell-lecture', 'answer-short-question', 'summarize-group-discussion', 'respond-to-situation'].includes(t.id);

const str = (v: unknown) => (typeof v === 'string' ? v.replace(/\r\n?/g, '\n').trim() : '');
const count = (s: string) => s.split(/\s+/).filter(Boolean).length;
const fileUrl = (v: string) => /^https:\/\/(firebasestorage|storage)\.googleapis\.com\/\S{1,2000}$/.test(v);
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** Checks one question and keeps only known fields. Any problem means nothing is saved for it. */
export function clean(task: Task, raw: unknown): { q: BankQuestion; problems: string[] } {
  const r = (raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {}) as Raw, problems: string[] = [], q: BankQuestion = {};
  const bad = (p: string) => { problems.push(p); };
  const text = (key: string, name = key, min = 1) => {
    const v = str(r[key]);
    if (!v) bad(`“${name}” is missing.`);
    else if (v.length > 20000) bad(`“${name}” is too long.`);
    else if (count(v) < min) bad(`“${name}” is too short.`);
    return v;
  };
  const list = (key: string, min: number, max = 20) => {
    const v = Array.isArray(r[key]) ? (r[key] as unknown[]).map(str) : [];
    if (v.length < min || v.length > max || v.some(x => !x || x.length > 5000)) { bad(`“${key}” needs ${min} to ${max} filled-in lines.`); return v.filter(Boolean); }
    return v;
  };
  const unique = (v: string[], key: string) => { if (new Set(v).size !== v.length) bad(`“${key}” has the same line twice.`); };
  const choices = (many: boolean) => {
    q.options = list('options', 2, 10); unique(q.options, 'options');
    const right = many ? list('correctAnswers', 1, 10) : [text('correctAnswer')];
    unique(right, 'correctAnswers');
    if (right.some(x => x && !q.options!.includes(x))) bad('The right answer must be exactly the same as one of the options.');
    if (many && q.options.length && right.length >= q.options.length) bad('At least one option must be wrong.');
    if (many) q.correctAnswers = right; else q.correctAnswer = right[0];
  };
  const gaps = (s: string) => s.split('{BLANK}').length - 1;

  switch (task.id) {
    case 'describe-image': if (!str(r.imageUrl)) bad('Add an image.'); q.describe = str(r.describe).slice(0, 5000); break;
    case 'answer-short-question': q.question = text('question'); q.answer = text('answer'); break;
    case 'write-essay': q.topic = str(r.topic) || str(r.text) || str(r.content); if (count(q.topic) < 5) bad('“topic” is missing or too short.'); if (q.topic.length > 20000) bad('“topic” is too long.'); break;
    case 'write-from-dictation': case 'repeat-sentence': q.text = text('text', 'text', 3); break;
    case 'read-aloud': q.text = text('text', 'text', 5); break;
    case 'respond-to-situation': q.situation = text('situation', 'situation', 5); break;
    case 'summarize-written-text': q.passage = text('passage', 'passage', 20); break;
    case 'retell-lecture': case 'summarize-group-discussion': case 'summarize-spoken-text': q.transcript = text('transcript', 'transcript', 20); break;
    case 'reading-mcq-multiple': case 'reading-mcq-single': q.passage = text('passage', 'passage', 5); q.question = text('question'); choices(task.id === 'reading-mcq-multiple'); break;
    case 'listening-mcq-multiple': case 'listening-mcq-single': q.audioText = text('audioText', 'audioText', 5); q.question = text('question'); choices(task.id === 'listening-mcq-multiple'); break;
    case 'select-missing-word': q.audioTextStart = text('audioTextStart', 'audioTextStart', 3); choices(false); break;
    case 'reorder-paragraphs': q.paragraphs = list('paragraphs', 3, 10); unique(q.paragraphs, 'paragraphs'); break;
    case 'rw-fill-in-the-blanks': {
      q.passage = text('passage', 'passage', 5);
      const found = [...q.passage.matchAll(/\{(\d+)\}/g)].map(m => m[1]), blanks = Array.isArray(r.blanks) ? (r.blanks as Raw[]) : [];
      if (!blanks.length || found.length !== blanks.length || found.some((n, i) => n !== String(i + 1))) bad('The passage must have gaps {1}, {2}, {3} in order, with one entry in “blanks” for each.');
      q.blanks = blanks.slice(0, 20).map((b, i) => {
        const options = Array.isArray(b?.options) ? (b.options as unknown[]).map(str) : [], correctAnswer = str(b?.correctAnswer);
        if (options.length < 2 || options.length > 10 || options.some(o => !o) || new Set(options).size !== options.length || !options.includes(correctAnswer)) bad(`Gap ${i + 1} needs 2 or more different options, and the right answer must be one of them.`);
        return { id: String(i + 1), options, correctAnswer };
      });
      break;
    }
    case 'fill-in-the-blanks':
      q.passage = text('passage', 'passage', 5); q.correctWords = list('correctWords', 1); q.extraWords = r.extraWords === undefined ? [] : list('extraWords', 0);
      if (gaps(q.passage) !== q.correctWords.length) bad('The number of {BLANK} gaps and “correctWords” must be the same.');
      break;
    case 'listening-fill-in-the-blanks': {
      const shown = text('transcript', 'transcript', 5), words = list('correctWords', 1), parts = shown.split('{BLANK}');
      if (parts.length - 1 !== words.length) bad('The number of {BLANK} gaps and “correctWords” must be the same.');
      q.transcript = shown; q.correctWords = words; q.audioText = str(r.audioText) || parts.map((p, i) => p + (words[i] ?? '')).join('');
      if (words.some(w => !q.audioText!.toLowerCase().includes(w.toLowerCase()))) bad('Every missing word must be in “audioText”.');
      break;
    }
    case 'highlight-correct-summary': {
      q.audioText = text('audioText', 'audioText', 5);
      const all = Array.isArray(r.summaries) ? (r.summaries as Raw[]).map((s, i) => ({ id: str(s?.id) || `sum${i + 1}`, text: str(s?.text) })) : [];
      if (all.length < 2 || all.length > 10 || all.some(s => !s.text)) bad('“summaries” needs 2 to 10 filled-in lines.');
      unique(all.map(s => s.text), 'summaries'); unique(all.map(s => s.id), 'summary ids');
      q.summaries = all; q.correctSummaryId = str(r.correctSummaryId);
      if (!all.some(s => s.id === q.correctSummaryId)) bad('Choose which summary is right.');
      break;
    }
    case 'highlight-incorrect-words': {
      q.audioText = text('audioText', 'audioText', 5);
      const words = (Array.isArray(r.transcript) ? r.transcript.map(str).join(' ') : str(r.transcript)).split(/\s+/).filter(Boolean), wrong = list('incorrectWords', 1);
      q.transcript = words; q.incorrectWords = wrong;
      if (words.length !== count(q.audioText)) bad('The text on screen and the recording must have the same number of words.');
      else for (const w of wrong) if (!wrongWords(words, [w], q.audioText).length) bad(`“${w}” is not a word on screen that differs from the recording.`);
      break;
    }
  }

  for (const [key, on] of [['audioUrl', hasAudio(task)], ['imageUrl', task.id === 'describe-image']] as const) {
    const v = str(r[key]);
    if (v && on) { if (fileUrl(v)) q[key] = v; else bad(`“${key}” must be a file uploaded here first.`); }
  }
  q.prediction = r.prediction === true;
  if (q.prediction) {
    const no = Number(r.no), month = str(r.month);
    if (r.no !== undefined && r.no !== null && r.no !== '') { if (Number.isInteger(no) && no > 0 && no < 100000) q.no = no; else bad('“no” must be a whole number.'); }
    if (month) { if (/^20\d\d-(0[1-9]|1[0-2])$/.test(month)) q.month = month; else bad('“month” must look like 2026-12.'); }
  }
  const category = str(r.category).slice(0, 60);
  if (category) q.category = category;
  q.title = str(r.title).slice(0, 120) || (q.prediction ? [`Prediction${q.no ? ` ${q.no}` : ''}`, q.month && `${MONTHS[+q.month.slice(5) - 1]} ${q.month.slice(0, 4)}`].filter(Boolean).join(' · ') : '');
  return { q, problems: [...new Set(problems)] };
}

const PROMPTS = ['passage', 'topic', 'transcript', 'text', 'question', 'situation', 'describe'] as const;
/**
 * Two questions with the same key count as the same one. /api/questions on smartlabs.lk hides the second question that
 * starts with the same prompt, so this follows its field order first.
 */
export function sameKey(q: BankQuestion): string {
  const prompt = PROMPTS.map(k => q[k]).find((v): v is string => typeof v === 'string' && !!v.trim());
  return (prompt ?? q.audioText ?? q.audioTextStart ?? q.paragraphs?.join('\n') ?? q.imageUrl ?? '').trim().toLowerCase();
}

const slug: Record<string, string> = { sst: 'summarize-spoken-text', wfd: 'write-from-dictation' };
/** The taskType used inside pte_questions. */
export const dbType = (t: Task) => slug[t.type] ?? t.type;

/** The pte_questions record, the same as smartlabs.lk's own uploader writes. Essays are stored flat, the rest also under data. */
export function toDoc(task: Task, id: string, q: BankQuestion) {
  const { prediction, title = '', ...rest } = q, group = prediction ? 'prediction' : task.id === 'write-essay' ? 'topic' : null;
  const content = [...PROMPTS, 'audioText' as const, 'audioTextStart' as const].map(k => q[k]).find(v => typeof v === 'string' && v.trim()) ?? title;
  return {
    section: task.section, taskType: dbType(task), title, content: String(content), category: q.category ?? null, group, prediction: !!prediction, no: q.no ?? null, month: q.month ?? null,
    ...(task.id === 'write-essay' ? {} : { audioUrl: q.audioUrl ?? null, imageUrl: q.imageUrl ?? null, data: { ...rest, title, id } }),
  };
}
/** The opposite. Older questions have no data, only content. */
export function fromDoc(task: Task, d: Raw): BankQuestion {
  const data = (d.data && typeof d.data === 'object' ? d.data : { [task.id === 'describe-image' ? 'describe' : MAIN[task.id]]: d.content }) as BankQuestion;
  const q: BankQuestion = { ...data, title: String(d.title || data.title || ''), prediction: d.group === 'prediction' || d.prediction === true };
  for (const k of ['audioUrl', 'imageUrl', 'category', 'no', 'month'] as const) if (q[k] == null) { if (d[k] != null) Object.assign(q, { [k]: d[k] }); else delete q[k]; }
  delete (q as Raw).id;
  return q;
}
/** Questions inside the paid mocks. Nothing in the Studio may change them. */
export const isMock = (id: string, d: Raw) => id.includes('__mock') || /^mock/.test(String(d.source ?? '')) || /^mock-/.test(String(d.category ?? ''));

// ---- Admin form: gaps are typed straight into the text, inside square brackets ----
const BRACKET = /\[([^[\]]+)\]/g;
/** Text with [answers] to the stored fields. */
export function fromMarks(task: Task, s: string, extra = ''): Raw {
  const all = [...s.matchAll(BRACKET)].map(m => m[1].split('|').map(x => x.trim()).filter(Boolean)).map(p => (p.length ? p : ['']));
  let n = 0;
  if (task.id === 'rw-fill-in-the-blanks') return { passage: s.replace(BRACKET, () => `{${++n}}`), blanks: all.map(p => ({ options: [...p].sort((a, b) => a.localeCompare(b)), correctAnswer: p[0] })) };
  if (task.id === 'fill-in-the-blanks') return { passage: s.replace(BRACKET, '{BLANK}'), correctWords: all.map(p => p[0]), extraWords: extra.split(/[,\n]/).map(x => x.trim()).filter(Boolean) };
  if (task.id === 'listening-fill-in-the-blanks') return { transcript: s.replace(BRACKET, '{BLANK}'), correctWords: all.map(p => p[0]), audioText: s.replace(BRACKET, () => all[n++][0]) };
  return { transcript: s.replace(BRACKET, () => all[n++][0]), incorrectWords: all.map(p => p[0]), audioText: ((n = 0), s.replace(BRACKET, () => { const p = all[n++]; return p[1] ?? p[0]; })) };
}
export function toMarks(task: Task, q: BankQuestion): string {
  let n = 0;
  if (q.blanks) return (q.passage ?? '').replace(/\{\d+\}/g, () => { const b = q.blanks![n++]; return b ? `[${[b.correctAnswer, ...b.options.filter(o => o !== b.correctAnswer)].join('|')}]` : ''; });
  if (Array.isArray(q.transcript)) { const heard = (q.audioText ?? '').split(/\s+/).filter(Boolean), wrong = wrongWords(q.transcript, q.incorrectWords ?? [], q.audioText ?? ''); return q.transcript.map((w, i) => (wrong.includes(i) ? `[${w}|${heard[i] ?? '?'}]` : w)).join(' '); }
  return String((task.id === 'fill-in-the-blanks' ? q.passage : q.transcript) ?? '').replace(/\{BLANK\}/g, () => `[${q.correctWords?.[n++] ?? ''}]`);
}

/** Reads an uploaded file: our JSON format, or plain texts with an empty line between them. */
export function parseUpload(task: Task, s: string): unknown[] {
  const body = s.replace(/^\uFEFF/, '').trim();
  if (/^[[{]/.test(body)) {
    let v: unknown;
    try { v = JSON.parse(body); } catch { throw new Error('This file is not valid. Download the example to see the right format.'); }
    const list = Array.isArray(v) ? v : (v as Raw).questions;
    if (!Array.isArray(list)) throw new Error('The file must contain a list of questions.');
    return list;
  }
  if (!isPlain(task)) throw new Error('This question type needs the example format. Download the example first.');
  return body.split(/\n\s*\n/).map(x => x.trim()).filter(Boolean).map(x => ({ [MAIN[task.id]]: x }));
}

const lecture = 'Cities are warmer than the land around them because roads and buildings hold heat during the day and release it slowly at night. Planting trees and painting roofs white can lower the temperature.';
const four = ['Trees cool a street', 'Roads are always cold', 'White roofs reflect sunlight', 'Cities have no heat'];
/** One correct example for each type: the download on the admin page, and what an upload key can read. */
export const EXAMPLES: Record<string, Raw> = {
  'read-aloud': { text: 'The library will open two hours earlier during the examination period, so students can find a quiet place to study.' },
  'repeat-sentence': { text: 'Please return all borrowed books before the end of term.' },
  'describe-image': { imageUrl: 'https://firebasestorage.googleapis.com/v0/b/YOUR-UPLOADED-IMAGE', describe: 'Line graph of rainfall from January to December. Highest in June at 210 mm.' },
  'retell-lecture': { title: 'City heat', transcript: lecture },
  'answer-short-question': { question: 'What do we call a person who writes books?', answer: 'An author' },
  'summarize-group-discussion': { title: 'Class project', transcript: 'Anna: I think we should write about city heat, because we already have the data. Ben: That is a good idea, but we also need a map. Carla: I can draw the map if Ben writes the introduction.' },
  'respond-to-situation': { situation: 'You missed a class because you were ill. Ask your lecturer for the notes and say when you will hand in your homework.' },
  'summarize-written-text': { title: 'City heat', passage: lecture },
  'write-essay': { topic: 'Some people think cities should ban private cars. To what extent do you agree or disagree?', prediction: true, no: 1, month: '2026-12' },
  'rw-fill-in-the-blanks': { passage: 'Roads {1} heat during the day and {2} it slowly at night.', blanks: [{ options: ['hold', 'eat', 'paint'], correctAnswer: 'hold' }, { options: ['release', 'buy', 'close'], correctAnswer: 'release' }] },
  'reading-mcq-multiple': { passage: lecture, question: 'Which two statements are true?', options: four, correctAnswers: [four[0], four[2]] },
  'reorder-paragraphs': { paragraphs: ['First, the team measured the temperature in ten streets.', 'Next, they planted trees in five of those streets.', 'Finally, they measured again and compared the results.'] },
  'fill-in-the-blanks': { passage: 'Roads {BLANK} heat during the day and {BLANK} it slowly at night.', correctWords: ['hold', 'release'], extraWords: ['paint', 'borrow'] },
  'reading-mcq-single': { passage: lecture, question: 'Why are cities warmer?', options: ['Buildings hold heat', 'They have more trees', 'They are near the sea'], correctAnswer: 'Buildings hold heat' },
  'summarize-spoken-text': { title: 'City heat', transcript: lecture },
  'write-from-dictation': { text: 'The results of the survey will be published next month.' },
  'listening-mcq-multiple': { audioText: lecture, question: 'Which two statements does the speaker support?', options: four, correctAnswers: [four[0], four[2]] },
  'listening-fill-in-the-blanks': { transcript: 'Roads {BLANK} heat during the day and {BLANK} it slowly at night.', correctWords: ['hold', 'release'] },
  'highlight-correct-summary': { audioText: lecture, summaries: [{ id: 'sum1', text: 'Cities are cooler than the country.' }, { id: 'sum2', text: 'Cities store heat, but trees and white roofs help.' }], correctSummaryId: 'sum2' },
  'listening-mcq-single': { audioText: lecture, question: 'What is the speaker’s main point?', options: ['Cities hold heat and can be cooled', 'Roofs should be black', 'Trees make streets warmer'], correctAnswer: 'Cities hold heat and can be cooled' },
  'select-missing-word': { audioTextStart: 'Planting trees can lower the', options: ['temperature', 'price', 'library'], correctAnswer: 'temperature' },
  'highlight-incorrect-words': { audioText: 'Roads hold heat during the day.', transcript: 'Roads hold water during the day.', incorrectWords: ['water'] },
};
