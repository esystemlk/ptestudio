import type { IconName } from './art';

export type SectionId = 'speaking' | 'writing' | 'reading' | 'listening';
export const sections: { id: SectionId; name: string; icon: IconName }[] = [
  { id: 'speaking', name: 'Speaking', icon: 'mic' }, { id: 'writing', name: 'Writing', icon: 'pen' },
  { id: 'reading', name: 'Reading', icon: 'book' }, { id: 'listening', name: 'Listening', icon: 'headphones' },
];

/** id = page address; type = the smartlabs.lk question bank name (GET /api/questions?type=). */
export interface Task { id: string; type: string; name: string; section: SectionId; ai: boolean }
const t = (id: string, type: string, name: string, section: SectionId, ai = false): Task => ({ id, type, name, section, ai });
export const tasks: Task[] = [
  t('read-aloud', 'read-aloud', 'Read Aloud', 'speaking', true),
  t('repeat-sentence', 'repeat-sentence', 'Repeat Sentence', 'speaking', true),
  t('describe-image', 'describe-image', 'Describe Image', 'speaking', true),
  t('retell-lecture', 'retell-lecture', 'Retell Lecture', 'speaking', true),
  t('answer-short-question', 'answer-short-question', 'Answer Short Question', 'speaking', true),
  t('summarize-group-discussion', 'summarize-group-discussion', 'Summarize Group Discussion', 'speaking', true),
  t('respond-to-situation', 'respond-to-situation', 'Respond to a Situation', 'speaking', true),
  t('summarize-written-text', 'swt', 'Summarize Written Text', 'writing', true),
  t('write-essay', 'write-essay', 'Write Essay', 'writing', true),
  t('rw-fill-in-the-blanks', 'rw-fill-blanks', 'Fill in the Blanks (R&W)', 'reading'),
  t('reading-mcq-multiple', 'mcq-multiple', 'Multiple Choice (Multiple)', 'reading'),
  t('reorder-paragraphs', 'reorder-paragraphs', 'Re-order Paragraphs', 'reading'),
  t('fill-in-the-blanks', 'fill-blanks', 'Fill in the Blanks (Drag & Drop)', 'reading'),
  t('reading-mcq-single', 'reading-mcq-single', 'Multiple Choice (Single)', 'reading'),
  t('summarize-spoken-text', 'sst', 'Summarize Spoken Text', 'listening', true),
  t('write-from-dictation', 'wfd', 'Write from Dictation', 'listening'),
  t('listening-mcq-multiple', 'listening-mcq-multiple', 'Multiple Choice (Multiple)', 'listening'),
  t('listening-fill-in-the-blanks', 'listening-fill-blanks', 'Fill in the Blanks', 'listening'),
  t('highlight-correct-summary', 'highlight-correct-summary', 'Highlight Correct Summary', 'listening'),
  t('listening-mcq-single', 'listening-mcq-single', 'Multiple Choice (Single)', 'listening'),
  t('select-missing-word', 'select-missing-word', 'Select Missing Word', 'listening'),
  t('highlight-incorrect-words', 'highlight-incorrect-words', 'Highlight Incorrect Words', 'listening'),
];

export const navItems: { id: string; href: string; name: string; icon: IconName; paint: string }[] = [
  { id: 'home', href: '/', name: 'Overview', icon: 'home', paint: '#75caff' },
  { id: 'practice', href: '/practice', name: 'Practice', icon: 'grid', paint: '#ff94c9' },
  { id: 'lessons', href: '/lessons', name: 'Lessons', icon: 'bookmark', paint: '#b6f09c' },
  { id: 'grammar', href: '/grammar', name: 'Grammar', icon: 'book', paint: '#c9a4ff' },
  { id: 'training', href: '/training', name: 'Training', icon: 'clock', paint: '#ffb98a' },
  { id: 'leo', href: '/leo', name: 'Leo, your coach', icon: 'target', paint: '#7fe7ff' },
  { id: 'mocks', href: '/mocks', name: 'Mock tests', icon: 'mock', paint: '#ffa94a' },
  { id: 'plan', href: '/plan', name: 'My study plan', icon: 'flame', paint: '#ffc56b' },
  { id: 'tools', href: '/tools', name: 'Study tools', icon: 'sparkles', paint: '#ffdb44' },
  { id: 'library', href: '/library', name: 'My library', icon: 'folder', paint: '#60ecc1' },
  { id: 'progress', href: '/progress', name: 'My progress', icon: 'chart', paint: '#71ccff' },
  { id: 'credits', href: '/credits', name: 'Credits & plans', icon: 'wallet', paint: '#ffcd50' },
  { id: 'guide', href: '/guide', name: 'Getting started', icon: 'help', paint: '#ff98a2' },
  { id: 'settings', href: '/settings', name: 'Settings', icon: 'settings', paint: '#ada4ff' },
];

/** Pages without a place in the side menu. Search, More and Study tools show them. */
export const extraItems: typeof navItems = [
  { id: 'exam', href: '/exam', name: 'Exam guide and resources', icon: 'document', paint: '#c9b8ff' },
  { id: 'help', href: '/help', name: 'Help and contact', icon: 'help', paint: '#9be7c4' },
];

/** Shown to staff only. The server checks the role again for every request. */
export const adminItem: (typeof navItems)[number] = { id: 'admin', href: '/admin', name: 'Admin', icon: 'shield', paint: '#ffb199' };

/** Task id -> skill, for badges. */
export const taskKinds: Record<string, string> = Object.fromEntries(tasks.map(x => [x.id, x.section]));
/** Mocks name some tasks by their question bank type, some by their page id. */
export const findTask = (type: string) => tasks.find(x => x.type === type || x.id === type);
