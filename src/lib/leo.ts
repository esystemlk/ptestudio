// What Leo says without asking the AI again: a short message made from the marking the student already has.
import type { Saved } from './saved.ts';

// The same shapes as src/lib/leo.ts on smartlabs.lk, which checks everything before it is sent.
export interface LeoFix { kind: string; wrong: string; right: string; why: string }
export interface LeoDrill { question: string; options: string[]; answer: number; why: string }
export interface LeoReview { message: string; good: string; fixes: LeoFix[]; better: string; tip: string; drills: LeoDrill[] }
export interface LeoNote extends LeoFix { at: number; task: string }

export type Pose = 'welcome' | 'coach' | 'thinker' | 'celebrate';
const first = (s = '') => s.match(/^.*?[.!?](?=\s|$)/)?.[0] ?? s;

/** The weakest part of an AI score, or how the right-or-wrong answer went. */
export function leoSays(d: Pick<Saved, 'score' | 'feedback'>): { pose: Pose; text: string } {
  const f = d.feedback;
  if (f) {
    const low = [...f.rows].filter(r => r.max > 0).sort((a, b) => a.score / a.max - b.score / b.max)[0];
    if (!low || low.score / low.max >= 0.8) return { pose: 'celebrate', text: 'Every part of this answer is strong. Keep this standard in the next one.' };
    const why = low.comment ? first(low.comment.trim()) : '';
    return { pose: 'coach', text: `${low.name} needs the most work here: ${Math.round(low.score)} out of ${low.max}.${why && why.length <= 220 ? ` ${why}` : ''}` };
  }
  const [got, of] = d.score.split('/').map(Number);
  if (of && got >= of) return { pose: 'celebrate', text: 'Everything is right. Well done!' };
  const lost = of - got;
  return { pose: 'thinker', text: of > 1 ? `You lost ${lost} mark${lost === 1 ? '' : 's'} of ${of}. Look at the marked parts and ask yourself why the right answer fits.` : 'Not right this time. Look at the marked answer and find the words that prove it.' };
}

/** One exact thing to do before answering, by question type. */
export const TIPS: Record<string, string> = {
  'read-aloud': 'Look for commas and full stops first. Pause there, and nowhere else.', 'repeat-sentence': 'Listen for the meaning in two or three groups of words, not word by word.',
  'describe-image': 'Say what the picture is, then the biggest point, then one more point, then a short ending.', 'retell-lecture': 'Write down only key words. Then join them into full sentences.',
  'answer-short-question': 'Answer in one or two words. Do not explain.', 'summarize-group-discussion': 'Note who says what. One idea for each speaker is enough.',
  'respond-to-situation': 'Decide who you are talking to first. It tells you how polite to be.', 'summarize-written-text': 'Find the main idea of each paragraph, then join them in one sentence.',
  'write-essay': 'Plan two reasons and one example for each before you write.', 'rw-fill-in-the-blanks': 'Read the words just before and after the gap. Which choice goes with them?',
  'reading-mcq-multiple': 'Choose only what the text proves. A wrong choice loses a mark.', 'reorder-paragraphs': 'Find the sentence that needs nothing before it. Then follow words like “this”, “it” and “however”.',
  'fill-in-the-blanks': 'Decide the kind of word first: noun, verb or adjective.', 'reading-mcq-single': 'Read the question first, then look for the lines that answer it.',
  'summarize-spoken-text': 'Note the topic, two main points and the ending. Then write 50 to 70 words.', 'write-from-dictation': 'Write the first letters of each word while you listen. Then check every -s and -ed.',
  'listening-mcq-multiple': 'Choose only what you heard. A wrong choice loses a mark.', 'listening-fill-in-the-blanks': 'Type fast while you listen. Check the spelling at the end.',
  'highlight-correct-summary': 'Look for the summary with the main idea. Others are true but too small.', 'listening-mcq-single': 'Listen for the whole message, not one word you know.',
  'select-missing-word': 'Follow the topic. The last sentence tells you how it must end.', 'highlight-incorrect-words': 'Follow the words with your finger and stay with the speaker.',
};
