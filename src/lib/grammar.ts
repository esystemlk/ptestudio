// The grammar lessons. PTE Studio and smartlabs.lk have the same file. No AI: every answer is here.

/** What a word is. Every kind keeps one colour everywhere, so the colours teach too. */
export type Kind = 'noun' | 'verb' | 'adjective' | 'adverb' | 'link' | 'other';
export type Tile = [text: string, kind: Kind];
export type Item =
  /** alt: other right orders, as positions in `tiles`. */
  | { k: 'build'; tiles: Tile[]; alt?: number[][]; end?: string; why: string }
  /** {} is the gap. The first option is the right one; the page mixes them. */
  | { k: 'drop' | 'bridge'; text: string; options: string[]; why: string }
  | { k: 'pick'; ask: string; options: string[]; why: string }
  /** wrong: position of the mistake. */
  | { k: 'fix'; text: string; wrong: number; right: string; why: string }
  | { k: 'sort'; baskets: string[]; words: [string, number][]; why: string }
  | { k: 'time'; text: string; when: 0 | 1 | 2; why: string }
  | { k: 'speed'; cards: [text: string, right?: string][]; why: string };
export interface Lesson {
  id: string; title: string; line: string; colour: string;
  /** The animated card. `from` becomes `to`; `at` is the place before the words move. */
  see?: { from: string; to: string; kind: Kind; at: number }[];
  points?: [rule: string, example: string][];
  play?: Item[]; pte?: Item[]; pteName?: string; practice?: string; practiceName?: string;
}
export const TIMES = ['Past', 'Now', 'Future'];

const ORDER: Lesson = {
  id: 'order', title: 'Sentence order', line: 'Put every word in its place.', colour: 'orange',
  see: [{ from: 'she', to: 'she', kind: 'noun', at: 3 }, { from: 'goes', to: 'goes', kind: 'verb', at: 1 }, { from: 'to work', to: 'to work', kind: 'other', at: 0 }, { from: 'every day', to: 'every day', kind: 'adverb', at: 2 }],
  points: [['Start with who. Then say the action.', 'She works.'], ['Next say what or where. Say when at the end.', 'She works in a bank on Mondays.'], ['Always, usually and never go before the action.', 'She never eats meat.']],
  play: [
    { k: 'build', tiles: [['she', 'noun'], ['drinks', 'verb'], ['tea', 'noun'], ['every morning', 'adverb']], alt: [[3, 0, 1, 2]], why: 'Who, action, what, when.' },
    { k: 'build', tiles: [['my brother', 'noun'], ['works', 'verb'], ['in a bank', 'other']], why: 'Who, action, where.' },
    { k: 'time', text: 'She called me last night.', when: 0, why: '“Last night” is finished, so it is past.' },
    { k: 'time', text: 'I will send the form tomorrow.', when: 2, why: '“Will” and “tomorrow” show the future.' },
    { k: 'time', text: 'They live in Colombo.', when: 1, why: 'It is true now.' },
    { k: 'build', tiles: [['the students', 'noun'], ['finished', 'verb'], ['the test', 'noun'], ['yesterday', 'adverb']], alt: [[3, 0, 1, 2]], why: '“Yesterday” goes at the end or at the start, not in the middle.' },
    { k: 'bridge', text: 'I stayed at home {} I was ill.', options: ['because', 'but', 'so'], why: '“Because” gives the reason.' },
    { k: 'bridge', text: 'He studied hard, {} he failed the test.', options: ['but', 'so', 'because'], why: '“But” joins two ideas that do not match.' },
    { k: 'bridge', text: 'It was raining, {} we took a taxi.', options: ['so', 'but', 'because'], why: '“So” gives the result.' },
    { k: 'fix', text: 'She very likes this song.', wrong: 1, right: 'She likes this song very much.', why: '“Very much” goes at the end.' },
    { k: 'fix', text: 'I go always to work by bus.', wrong: 2, right: 'I always go to work by bus.', why: '“Always” goes before the action.' },
    { k: 'build', tiles: [['he', 'noun'], ['never', 'adverb'], ['eats', 'verb'], ['meat', 'noun']], why: '“Never” goes before the action.' },
    { k: 'fix', text: 'He is plays cricket on Sundays.', wrong: 1, right: 'He plays cricket on Sundays.', why: 'Use “is playing” or “plays”, not “is plays”.' },
    { k: 'build', tiles: [['we', 'noun'], ['are', 'verb'], ['waiting', 'verb'], ['for the bus', 'other']], why: '“Are” comes before “waiting”.' },
    { k: 'speed', cards: [['She likes coffee.'], ['Likes she coffee.', 'She likes coffee.'], ['I usually walk to work.'], ['They playing football now.', 'They are playing football now.'], ['Where do you live?'], ['We had lunch at noon.'], ['He not drink milk.', 'He does not drink milk.'], ['My phone is new.'], ['Is very hot today.', 'It is very hot today.'], ['I to work walk.', 'I walk to work.']], why: 'Every sentence needs who and an action.' },
  ],
  pteName: 'Write from Dictation and Summarize Written Text', practice: 'write-from-dictation', practiceName: 'Write from Dictation',
  pte: [
    { k: 'build', tiles: [['the library', 'noun'], ['closes', 'verb'], ['at six', 'other'], ['on Fridays', 'adverb']], alt: [[0, 1, 3, 2], [3, 0, 1, 2]], why: 'Who or what first, then the action, then the time.' },
    { k: 'pick', ask: 'Which one is a full sentence?', options: ['Many cities are growing fast because people want better jobs.', 'Because people want better jobs in big cities.', 'Many cities growing fast because of better jobs.'], why: 'A full sentence needs who and a complete action: “cities are growing”.' },
    { k: 'build', tiles: [['students', 'noun'], ['must', 'verb'], ['submit', 'verb'], ['the report', 'noun'], ['by Monday', 'adverb']], alt: [[4, 0, 1, 2, 3]], why: '“Must” comes before the action.' },
    { k: 'pick', ask: 'Solar power is cheap. It does not work at night. Which sentence joins both ideas correctly?', options: ['Solar power is cheap, but it does not work at night.', 'Solar power is cheap, it does not work at night.', 'Solar power is cheap because it does not work at night.'], why: 'A comma alone cannot join two sentences, and “because” changes the meaning.' },
    { k: 'fix', text: 'In my opinion, is education the best investment.', wrong: 3, right: 'In my opinion, education is the best investment.', why: 'It is not a question, so “education” comes before “is”.' },
  ],
};

const WORDS: Lesson = {
  id: 'words', title: 'Four kinds of words', line: 'Noun, verb, adjective, adverb.', colour: 'violet',
  see: [{ from: 'he', to: 'he', kind: 'noun', at: 0 }, { from: 'drives', to: 'drives', kind: 'verb', at: 1 }, { from: 'careful', to: 'carefully', kind: 'adverb', at: 2 }],
  points: [['A noun is a person, place or thing. A verb is an action.', 'The driver stopped.'], ['An adjective tells us about a noun.', 'a careful driver'], ['An adverb tells us how. It often ends in -ly.', 'He drives carefully.']],
  play: [
    { k: 'sort', baskets: ['Noun', 'Verb', 'Adjective'], words: [['teacher', 0], ['explain', 1], ['beautiful', 2], ['city', 0], ['decide', 1], ['difficult', 2]], why: 'Things are nouns, actions are verbs, and adjectives describe.' },
    { k: 'drop', text: 'He drives {}.', options: ['carefully', 'careful', 'care'], why: 'How does he drive? Carefully.' },
    { k: 'drop', text: 'She is a {} singer.', options: ['beautiful', 'beautifully', 'beauty'], why: 'It describes the noun “singer”, so use an adjective.' },
    { k: 'fix', text: 'He speaks English very good.', wrong: 4, right: 'He speaks English very well.', why: '“Well” tells us how he speaks.' },
    { k: 'build', tiles: [['the', 'other'], ['new', 'adjective'], ['teacher', 'noun'], ['speaks', 'verb'], ['slowly', 'adverb']], alt: [[4, 0, 1, 2, 3], [0, 1, 2, 4, 3]], why: 'The adjective goes before the noun.' },
    { k: 'fix', text: 'It was a really success meeting.', wrong: 4, right: 'It was a really successful meeting.', why: 'Use an adjective before the noun “meeting”.' },
    { k: 'sort', baskets: ['Adjective', 'Adverb'], words: [['slow', 0], ['slowly', 1], ['happily', 1], ['careful', 0], ['happy', 0], ['carefully', 1]], why: 'Many adverbs are an adjective with -ly.' },
    { k: 'drop', text: 'We need to {} a hotel today.', options: ['choose', 'choice', 'chosen'], why: 'After “need to”, use a verb.' },
    { k: 'fix', text: 'She sings beautiful.', wrong: 2, right: 'She sings beautifully.', why: 'How does she sing? Use an adverb.' },
    { k: 'drop', text: 'Her {} was very clear.', options: ['explanation', 'explain', 'explained'], why: 'After “her”, use a noun.' },
    { k: 'build', tiles: [['our', 'other'], ['busy', 'adjective'], ['office', 'noun'], ['closes', 'verb'], ['early', 'adverb']], why: 'Adjective, noun, verb, adverb.' },
    { k: 'fix', text: 'They made a quickly decision.', wrong: 3, right: 'They made a quick decision.', why: '“Decision” is a noun, so use the adjective “quick”.' },
    { k: 'drop', text: 'The children played {} in the garden.', options: ['happily', 'happy', 'happiness'], why: 'How did they play? Happily.' },
    { k: 'fix', text: 'I will advice you about the course.', wrong: 2, right: 'I will advise you about the course.', why: '“Advice” is the noun. “Advise” is the verb.' },
    { k: 'speed', cards: [['She runs fast.'], ['He runs fastly.', 'He runs fast.'], ['I heard a loudly noise.', 'I heard a loud noise.'], ['She spoke quietly.'], ['This road is danger.', 'This road is dangerous.'], ['I need your help.'], ['He is a very intelligence man.', 'He is a very intelligent man.'], ['The food smells good.'], ['They arrived late.'], ['I am interest in science.', 'I am interested in science.']], why: '“Fast” and “late” do not change: they are adjectives and adverbs.' },
  ],
  pteName: 'Fill in the Blanks (R&W)', practice: 'rw-fill-in-the-blanks', practiceName: 'Fill in the Blanks',
  pte: [
    { k: 'drop', text: 'The government plans to {} public transport over the next five years.', options: ['improve', 'improvement', 'improved', 'improving'], why: 'After “plans to”, use the simple verb.' },
    { k: 'drop', text: 'Regular exercise has a {} effect on mental health.', options: ['positive', 'positively', 'positivity', 'position'], why: 'Before the noun “effect”, use an adjective.' },
    { k: 'drop', text: 'Prices rose {} after the storm damaged the crops.', options: ['sharply', 'sharp', 'sharpness', 'sharpen'], why: 'How did prices rise? Use an adverb.' },
    { k: 'drop', text: 'The {} of a new medicine takes many years.', options: ['development', 'develop', 'developed', 'developer'], why: 'After “the” and before “of”, use a noun. The process takes years, not the person.' },
    { k: 'drop', text: 'Scientists have {} observed the birds for ten years.', options: ['carefully', 'careful', 'care', 'caring'], why: 'It tells us how they observed, so use an adverb.' },
  ],
};

const COUNT: Lesson = {
  id: 'count', title: 'One or many', line: 'Things we can count, and things we cannot.', colour: 'teal',
  see: [{ from: 'two', to: 'two', kind: 'other', at: 0 }, { from: 'child', to: 'children', kind: 'noun', at: 1 }, { from: 'is', to: 'are', kind: 'verb', at: 2 }, { from: 'here', to: 'here', kind: 'adverb', at: 3 }],
  points: [['More than one? Most nouns take -s.', 'one book, two books'], ['Some nouns change in a different way.', 'one child, two children'], ['Some nouns are never counted, so they have no -s.', 'information, advice, furniture']],
  play: [
    { k: 'sort', baskets: ['One', 'More than one'], words: [['child', 0], ['women', 1], ['person', 0], ['children', 1], ['woman', 0], ['people', 1]], why: 'Child, children. Woman, women. Person, people.' },
    { k: 'drop', text: 'There are three {} in the room.', options: ['people', 'person', 'peoples'], why: 'One person, three people.' },
    { k: 'fix', text: 'I need some informations about the visa.', wrong: 3, right: 'I need some information about the visa.', why: '“Information” has no -s.' },
    { k: 'drop', text: 'She gave me some useful {}.', options: ['advice', 'advices', 'advise'], why: '“Advice” is a noun we cannot count, so it has no -s.' },
    { k: 'build', tiles: [['these', 'other'], ['two', 'other'], ['boxes', 'noun'], ['are', 'verb'], ['heavy', 'adjective']], why: '“These” and “are” go with more than one.' },
    { k: 'fix', text: 'Every students has a locker.', wrong: 1, right: 'Every student has a locker.', why: 'After “every”, use one: “every student”.' },
    { k: 'sort', baskets: ['We can count it', 'We cannot count it'], words: [['book', 0], ['information', 1], ['chair', 0], ['advice', 1], ['ticket', 0], ['furniture', 1]], why: 'Two books, but not “two informations”.' },
    { k: 'drop', text: '{} books are on the table.', options: ['These', 'This', 'That'], why: 'This book, these books.' },
    { k: 'fix', text: 'There is many cars on the road.', wrong: 1, right: 'There are many cars on the road.', why: '“Many cars” is more than one, so use “are”.' },
    { k: 'drop', text: 'How {} water do you drink?', options: ['much', 'many', 'few'], why: 'We cannot count water, so use “much”.' },
    { k: 'build', tiles: [['how many', 'other'], ['people', 'noun'], ['work', 'verb'], ['here', 'adverb']], end: '?', why: 'Use “how many” with things we can count.' },
    { k: 'fix', text: 'One of my friend lives in Perth.', wrong: 3, right: 'One of my friends lives in Perth.', why: 'After “one of my”, use more than one: “friends”.' },
    { k: 'drop', text: 'He has two {}.', options: ['children', 'childs', 'childrens'], why: 'One child, two children.' },
    { k: 'fix', text: 'She bought two new furnitures.', wrong: 4, right: 'She bought two new pieces of furniture.', why: 'We cannot count furniture. We count “pieces of furniture”.' },
    { k: 'speed', cards: [['I saw two womans.', 'I saw two women.'], ['We need some money.'], ['These shoe are new.', 'These shoes are new.'], ['Three buses came late.'], ['I have many homeworks.', 'I have a lot of homework.'], ['He eats an apple every day.'], ['Much people like tea.', 'Many people like tea.'], ['The children are asleep.'], ['She has a lot of friends.'], ['I work every days.', 'I work every day.']], why: 'Look at the noun first: one, many, or not counted?' },
  ],
  pteName: 'Write from Dictation and Fill in the Blanks', practice: 'write-from-dictation', practiceName: 'Write from Dictation',
  pte: [
    { k: 'drop', text: 'The university offers several {} for new students.', options: ['courses', 'course', 'coursing'], why: '“Several” means more than one. In dictation, a missing -s loses the mark.' },
    { k: 'drop', text: 'The {} of electricity has increased this year.', options: ['cost', 'costs', 'costing'], why: '“Has” goes with one thing: “the cost has”.' },
    { k: 'fix', text: 'The report includes many useful suggestion for teachers.', wrong: 5, right: 'The report includes many useful suggestions for teachers.', why: '“Many” needs more than one: “suggestions”.' },
    { k: 'fix', text: 'The research show that sleep improves memory.', wrong: 2, right: 'The research shows that sleep improves memory.', why: '“Research” is not counted, so use “shows”.' },
    { k: 'pick', ask: 'Which sentence has no mistake?', options: ['Much progress has been made in this field.', 'Many progress have been made in this field.', 'Much progresses has been made in this field.'], why: 'We cannot count progress, so: “much progress has”.' },
  ],
};

/** All 12 places on the map. A lesson without `play` is not ready yet. */
export const lessons: Lesson[] = [ORDER, WORDS, COUNT,
  { id: 'match', title: 'Who does it?', line: 'She goes, they go.', colour: 'pink' }, { id: 'articles', title: 'a, an, the', line: 'Small words, big marks.', colour: 'yellow' }, { id: 'tenses', title: 'Time travel', line: 'Past, now and future.', colour: 'orange' },
  { id: 'prepositions', title: 'in, on, at', line: 'And other little words.', colour: 'violet' }, { id: 'forms', title: 'Word families', line: 'Success, succeed, successful.', colour: 'teal' }, { id: 'pairs', title: 'Best friends', line: 'Words that go together.', colour: 'pink' },
  { id: 'links', title: 'Linking words', line: 'Because, although, however.', colour: 'yellow' }, { id: 'pointers', title: 'He, it, this', line: 'What do they point to?', colour: 'orange' }, { id: 'join', title: 'One strong sentence', line: 'Join ideas like a writer.', colour: 'violet' },
];

export const buildText = (words: string[], end = '.') => { const s = words.join(' '); return s[0].toUpperCase() + s.slice(1) + end; };
/** order: the tile numbers in the student's order. */
export const isBuilt = (item: Extract<Item, { k: 'build' }>, order: number[]) => [item.tiles.map((_, i) => i), ...(item.alt ?? [])].some(a => a.length === order.length && a.every((x, i) => x === order[i]));
/** 0 to 90, like every other score. */
export const score90 = (good: number, of: number) => (of ? Math.round((good / of) * 90) : 0);
export const stars = (score = -1) => (score >= 81 ? 3 : score >= 63 ? 2 : score >= 45 ? 1 : 0);
