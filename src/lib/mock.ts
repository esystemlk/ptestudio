// Shapes of the smartlabs.lk mock tests (GET and POST /api/full-mock and /api/mock/*). The exam, its clock and its marking all run there.
export type Answer = string | string[] | number[];
export interface MockTask { type: string; label: string; count: number; prepare: number; respond: number; part: number; /** seconds before the recording plays */ look?: number }
export interface Scores { overall: number; listening: number; reading: number; speaking: number; writing: number }
export interface FullPast { id: string; status: 'in_progress' | 'submitted' | 'scored'; createdAt: number; results: Scores | null }
export interface FullMeta { credits: { unlimited: boolean; remaining: number }; aiReady: boolean; admin?: boolean; attemptId: string | null; tasks: MockTask[]; total: number; parts: { label: string; seconds: number }[]; history: FullPast[] }
export interface FullQuestion {
  type: string; part: number; audioUrl: string; imageUrl: string; text?: string | string[]; question?: string; options?: string[]; summaries?: { id: string; text: string }[];
  blanks?: { id: string; options: string[] }[]; wordBank?: string[]; paragraphs?: { id: string; text: string }[]; answer: Answer; played: boolean; responseStartsAt: number;
}
/* eslint-disable @typescript-eslint/no-explicit-any */
export interface Reviewed { index: number; type: string; part: number; answer: Answer; audioUrl: string; imageUrl: string; referenceAudioUrl: string; lecturerNote: string; source: any; score: { raw: number; max: number; percent: number; detail?: any } }
export interface FullExam {
  id: string; mock: string; status: 'in_progress' | 'submitted' | 'scored'; current: number; total: number; serverNow: number; partEndsAt: number; questionStartedAt: number; questionEndsAt: number;
  pending: number[]; scored: number; results: Scores | null; question: FullQuestion | null; review?: Reviewed[];
}

/** 125000 -> 2:05 */
export const clock = (ms: number) => { const s = Math.max(0, Math.ceil(ms / 1000)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
export const wordCount = (s: string) => (s.trim().match(/\S+/g) ?? []).length;

export const HOW: Record<string, string> = {
  'read-aloud': 'Read the text aloud. Recording starts by itself after the preparation time.', 'repeat-sentence': 'Listen once, then repeat the sentence exactly.',
  'describe-image': 'Study the image, then describe its main information.', 'retell-lecture': 'Listen once, prepare, then retell the lecture in your own words.',
  'answer-short-question': 'Listen once and answer in one or a few words.', 'summarize-group-discussion': 'Listen once, prepare, then summarise what each speaker said.',
  'respond-to-situation': 'Read and listen to the situation, then say what you would say.', swt: 'Summarise the passage in one sentence of 5 to 75 words.',
  'write-essay': 'Write 200 to 300 words about the topic.', 'summarize-spoken-text': 'Listen once and write a summary of 50 to 70 words.',
  'write-from-dictation': 'Listen once and type the sentence exactly.', 'highlight-incorrect-words': 'Listen once and tap each word that differs from the recording. A wrong choice loses a mark.',
  'reorder-paragraphs': 'Use the arrows to put the paragraphs in order.', 'fill-blanks': 'Tap a word to fill the next gap, or choose one in the gap.', 'rw-fill-blanks': 'Choose the word that fits each gap best.',
  'listening-fill-blanks': 'Listen once and type the missing words.', 'mcq-multiple': 'Choose every right answer. A wrong choice loses a mark.', 'listening-mcq-multiple': 'Listen once and choose every right answer. A wrong choice loses a mark.',
};
