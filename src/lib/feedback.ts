// Turns the different marking replies from smartlabs.lk into one shape for the feedback panel.
export interface Feedback {
  score: number; max: number; title: string; text?: string;
  rows: { name: string; score: number; max: number; comment?: string }[];
  lists: { name: string; items: string[] }[];
  notes: { name: string; text: string }[];
}
/* eslint-disable @typescript-eslint/no-explicit-any */
const num = (v: unknown) => (Number.isFinite(Number(v)) ? Number(v) : 0);
const list = (v: any, f: (x: any) => string = x => (typeof x === 'string' ? x : '')) => (Array.isArray(v) ? v.map(f).filter(Boolean) : []);
const keep = (f: Feedback): Feedback => ({ ...f, lists: f.lists.filter(l => l.items.length), notes: f.notes.filter(n => n.text) });
const fix = (wrong: any, right: any, why?: any) => (wrong && right ? `“${wrong}” → “${right}”${why ? `. ${why}` : ''}` : '');

export const speaking = (r: any, expected = ''): Feedback => keep({
  score: num(r.overall), max: 90, title: 'Your speaking score',
  rows: [
    ...(r.content == null ? [] : [{ name: 'Content', score: num(r.content), max: 90, comment: r.contentFeedback }]),
    { name: 'Oral fluency', score: num(r.fluency), max: 90, comment: r.fluencyFeedback },
    { name: 'Pronunciation', score: num(r.pronunciation), max: 90, comment: r.pronunciationFeedback },
  ],
  lists: [{ name: 'Tips', items: list(r.tips) }],
  notes: [{ name: 'Expected answer', text: expected }, { name: 'What the AI heard', text: r.transcript ?? '' }],
});

const MAX: Record<string, number> = { content: 4, form: 2, grammar: 2, vocabulary: 2, spelling: 2 };
/** Summarize Written Text and Summarize Spoken Text. */
export const summary = (r: any, formMax: number): Feedback => keep({
  score: num(r.total), max: num(r.maxTotal) || 10, title: r.summaryTitle || 'Your summary score', text: r.summaryText,
  rows: Object.keys(MAX).filter(k => r.scores?.[k] != null).map(k => ({ name: k[0].toUpperCase() + k.slice(1), score: num(r.scores[k]), max: k === 'form' ? formMax : MAX[k], comment: k === 'form' ? list(r.formReasons ?? [r.formReason]).join(' ') : undefined })),
  lists: [
    { name: 'What you did well', items: list(r.strengths) },
    { name: 'Ideas you missed', items: list(r.missingIdeas ?? r.missingKeyIdeas) },
    { name: 'How to improve', items: list(r.suggestedImprovements) },
    { name: 'Corrections', items: [...list(r.grammarCorrections ?? r.grammarMistakes, g => fix(g?.error, g?.correction, g?.rule)), ...list(r.vocabSpellingCorrections ?? r.spellingMistakes, g => fix(g?.incorrect, g?.correct, g?.explanation))] },
  ],
  notes: [{ name: 'Main topic', text: r.mainTopic ?? '' }, { name: 'Model answer', text: r.modelAnswer ?? '' }, { name: 'Why it scores well', text: r.modelAnswerWhy ?? '' }],
});

export const essay = (r: any): Feedback => keep({
  score: num(r.overallBand), max: 90, title: r.summaryTitle || 'Your essay score', text: r.summaryText,
  rows: (Array.isArray(r.criteria) ? r.criteria : []).map((c: any) => ({ name: String(c.name), score: num(c.score), max: num(c.max) || 1, comment: typeof c.comment === 'string' ? c.comment : undefined })),
  lists: [
    { name: 'What you did well', items: list(r.strengths) },
    { name: 'What to improve', items: list(r.improvements) },
    { name: 'How to fix it', items: list(r.actionableFeedback, a => [a?.issue, a?.howToFix].filter(Boolean).join(' → ')) },
    { name: 'Grammar corrections', items: list(r.grammarAnalysis?.mistakes, m => fix(m?.original, m?.corrected, m?.explanation)) },
    { name: 'Better words', items: list(r.vocabUpgrades, v => fix(v?.basic, v?.better)) },
    { name: 'To reach your target', items: r.targetScoreAnalysis?.achieved === false ? [...list(r.targetScoreAnalysis.primaryReasons), ...list([r.targetScoreAnalysis.studyPriority])] : [] },
  ],
  notes: [{ name: 'Model essay', text: r.modelEssay ?? '' }],
});
