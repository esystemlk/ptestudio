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
  | { k: 'speed'; cards: [text: string, right?: string][]; why: string }
  /** Word Rain. true: catch this word. */
  | { k: 'rain'; ask: string; words: [string, boolean][]; why: string }
  /** Keep It Going. A part with one text is given; in the others the first one is right. Every wrong one must be wrong after the words before it, whatever comes next. */
  | { k: 'chain'; parts: string[][]; end?: string; why: string }
  | { k: 'link'; pairs: [string, string][]; why: string }
  /** Mistake Hunt. A mistake is written [wrong|right|another wrong one]. */
  | { k: 'hunt'; text: string; why: string }
  /** from: the word to change, like "slow" for "slowly". */
  | { k: 'type'; text: string; answer: string; from?: string; why: string }
  /** Time Dial. In options the first one is right. */
  | { k: 'dial'; turns: { text: string; when: 0 | 1 | 2; options: string[] }[]; why: string }
  /** Stack It: sentences in the right order. *Clue words* are marked. */
  | { k: 'stack'; lines: string[]; why: string }
  /** Squeeze It. [Words like this] can go, everything else must stay. */
  | { k: 'squeeze'; text: string; why: string }
  /** Listen and Build. extra: words that do not belong. plays: how often it can be heard, 0 is no limit. */
  | { k: 'hear'; text: string; extra: string[]; clip: string; plays: number; why: string };
export interface Lesson {
  id: string; title: string; line: string; colour: string;
  /** The animated card. `from` becomes `to`; `at` is the place before the words move. */
  see: { from: string; to: string; kind: Kind; at: number }[];
  points: [rule: string, example: string][];
  play: Item[]; pte: Item[]; pteName: string; practice: string; practiceName: string;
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

const MATCH: Lesson = {
  id: 'match', title: 'Who does it?', line: 'She goes, they go.', colour: 'pink',
  see: [{ from: 'she', to: 'she', kind: 'noun', at: 0 }, { from: 'go', to: 'goes', kind: 'verb', at: 1 }, { from: 'to work', to: 'to work', kind: 'other', at: 2 }, { from: 'by bus', to: 'by bus', kind: 'other', at: 3 }],
  points: [['He, she, it: add -s to the action.', 'She works. They work.'], ['I am. He, she, it is. We, you, they are.', 'They are ready.'], ['Find the real owner of the action, not the nearest word.', 'The price of the books is high.']],
  play: [
    { k: 'drop', text: 'My sister {} in Kandy.', options: ['lives', 'live', 'living'], why: 'My sister is “she”, so add -s.' },
    { k: 'sort', baskets: ['He, she, it', 'We, you, they'], words: [['goes', 0], ['have', 1], ['is', 0], ['are', 1], ['has', 0], ['go', 1]], why: 'He goes, he is, he has. They go, they are, they have.' },
    { k: 'build', tiles: [['the bus', 'noun'], ['leaves', 'verb'], ['at seven', 'other'], ['every morning', 'adverb']], alt: [[3, 0, 1, 2], [0, 1, 3, 2]], why: 'The bus is “it”, so use “leaves”.' },
    { k: 'fix', text: 'He have two brothers.', wrong: 1, right: 'He has two brothers.', why: 'I have, he has.' },
    { k: 'drop', text: 'They {} football on Saturdays.', options: ['play', 'plays', 'playing'], why: 'With “they”, the action has no -s.' },
    { k: 'fix', text: 'My parents lives in Galle.', wrong: 2, right: 'My parents live in Galle.', why: 'Parents are “they”, so no -s on the action.' },
    { k: 'drop', text: 'Everyone {} happy today.', options: ['is', 'are', 'am'], why: '“Everyone” takes “is”, like one person.' },
    { k: 'build', tiles: [['does', 'verb'], ['she', 'noun'], ['speak', 'verb'], ['English', 'noun']], end: '?', why: '“Does” already has the -s, so say “speak”.' },
    { k: 'fix', text: 'She does not likes fish.', wrong: 3, right: 'She does not like fish.', why: 'After “does not”, the action has no -s.' },
    { k: 'drop', text: 'The price of the books {} high.', options: ['is', 'are', 'were'], why: 'The price is high, not the books. One price, so “is”.' },
    { k: 'time', text: 'He works in a hospital.', when: 1, why: '“Works” shows something that is true now.' },
    { k: 'fix', text: 'There are a problem with my computer.', wrong: 1, right: 'There is a problem with my computer.', why: 'One problem, so “there is”.' },
    { k: 'build', tiles: [['one of', 'other'], ['the lifts', 'noun'], ['is', 'verb'], ['broken', 'adjective']], why: 'Only one lift is broken, so use “is”.' },
    { k: 'drop', text: 'Tom and Sara {} my friends.', options: ['are', 'is', 'be'], why: 'Two people are “they”, so use “are”.' },
    { k: 'speed', cards: [['He watches TV at night.'], ['She have a car.', 'She has a car.'], ['My friends live near me.'], ['It rain every day.', 'It rains every day.'], ['Does he work here?'], ['Do he work here?', 'Does he work here?'], ['The news is good.'], ['The dogs barks at night.', 'The dogs bark at night.'], ['We are late.'], ['People likes music.', 'People like music.']], why: 'He, she and it take -s. “News” takes “is”.' },
  ],
  pteName: 'Fill in the Blanks and Essay', practice: 'rw-fill-in-the-blanks', practiceName: 'Fill in the Blanks',
  pte: [
    { k: 'drop', text: 'The number of tourists {} every year.', options: ['increases', 'increase', 'increasing', 'have increased'], why: 'The number increases. “Number” is one thing.' },
    { k: 'drop', text: 'Many scientists {} that the climate is changing.', options: ['believe', 'believes', 'believing', 'belief'], why: 'Scientists are “they”, so use “believe”.' },
    { k: 'fix', text: 'The results of the study shows a clear change.', wrong: 5, right: 'The results of the study show a clear change.', why: 'The results show. “Study” is only the nearest word.' },
    { k: 'drop', text: 'Each student {} a card to enter the library.', options: ['needs', 'need', 'needing', 'have needed'], why: '“Each student” is one person, so add -s.' },
    { k: 'pick', ask: 'Which sentence has no mistake?', options: ['The city has many parks.', 'The city have many parks.', 'The cities has many parks.'], why: 'One city has. Two cities have.' },
  ],
};

const ARTICLES: Lesson = {
  id: 'articles', title: 'a, an, the', line: 'Small words, big marks.', colour: 'yellow',
  see: [{ from: 'I', to: 'I', kind: 'noun', at: 0 }, { from: 'bought', to: 'bought', kind: 'verb', at: 1 }, { from: 'car', to: 'a car', kind: 'noun', at: 2 }],
  points: [['Use a or an for one thing, the first time.', 'I saw a dog.'], ['Use an before a vowel sound.', 'an apple, an hour'], ['Use the when we know which one.', 'The dog was brown.']],
  play: [
    { k: 'sort', baskets: ['a', 'an'], words: [['apple', 1], ['book', 0], ['hour', 1], ['university', 0], ['egg', 1], ['car', 0]], why: 'Listen to the first sound: an hour, but a university.' },
    { k: 'drop', text: 'I bought {} umbrella yesterday.', options: ['an', 'a', 'some'], why: '“Umbrella” starts with a vowel sound.' },
    { k: 'drop', text: '{} sun is very hot today.', options: ['The', 'A', 'An'], why: 'There is only one sun, so use “the”.' },
    { k: 'fix', text: 'She is a engineer.', wrong: 2, right: 'She is an engineer.', why: '“Engineer” starts with a vowel sound.' },
    { k: 'build', tiles: [['he', 'noun'], ['is', 'verb'], ['a', 'other'], ['good', 'adjective'], ['doctor', 'noun']], why: 'The small word comes first: a good doctor.' },
    { k: 'drop', text: 'We stayed in a hotel. {} hotel was clean.', options: ['The', 'A', 'An'], why: 'The second time, we know which hotel.' },
    { k: 'fix', text: 'I waited for a hour.', wrong: 3, right: 'I waited for an hour.', why: 'We do not say the “h” in “hour”, so use “an”.' },
    { k: 'build', tiles: [['please', 'other'], ['open', 'verb'], ['the', 'other'], ['window', 'noun']], alt: [[1, 2, 3, 0]], why: '“The” goes just before the noun.' },
    { k: 'drop', text: 'My father is {} teacher.', options: ['a', 'an', 'some'], why: 'Use “a” or “an” with a job.' },
    { k: 'fix', text: 'The my phone is new.', wrong: 0, right: 'My phone is new.', why: 'Do not use “the” with “my”.' },
    { k: 'drop', text: 'This is {} best food in town.', options: ['the', 'a', 'an'], why: 'Use “the” with best, biggest and first.' },
    { k: 'fix', text: 'He works in a old building.', wrong: 3, right: 'He works in an old building.', why: 'Look at the next word: “old” starts with a vowel sound.' },
    { k: 'sort', baskets: ['the', 'No small word'], words: [['sun', 0], ['Sri Lanka', 1], ['internet', 0], ['football', 1], ['moon', 0], ['breakfast', 1]], why: 'Most countries, sports and meals have no “the”.' },
    { k: 'build', tiles: [['I', 'noun'], ['saw', 'verb'], ['an', 'other'], ['elephant', 'noun'], ['at the zoo', 'other']], alt: [[4, 0, 1, 2, 3]], why: 'An elephant: vowel sound, first time.' },
    { k: 'speed', cards: [['I need a pen.'], ['He is an honest man.'], ['She bought new car.', 'She bought a new car.'], ['The Sri Lanka is an island.', 'Sri Lanka is an island.'], ['I like music.'], ['He is best player here.', 'He is the best player here.'], ['We had the lunch at one.', 'We had lunch at one.'], ['The moon is bright tonight.'], ['It was a easy test.', 'It was an easy test.'], ['I have a brother.']], why: 'One thing needs a small word: a, an or the.' },
  ],
  pteName: 'Write from Dictation', practice: 'write-from-dictation', practiceName: 'Write from Dictation',
  pte: [
    { k: 'drop', text: 'The professor will give {} introduction to the course.', options: ['an', 'a', 'these'], why: '“Introduction” starts with a vowel sound.' },
    { k: 'drop', text: 'Students must return books to {} library before Friday.', options: ['the', 'an', 'these'], why: 'We know which library. In dictation, a missing “the” loses a mark.' },
    { k: 'fix', text: 'Climate change is a important topic in science.', wrong: 3, right: 'Climate change is an important topic in science.', why: '“Important” starts with a vowel sound.' },
    { k: 'build', tiles: [['the', 'other'], ['lecture', 'noun'], ['was about', 'verb'], ['an', 'other'], ['island', 'noun']], why: 'The lecture we know, an island for the first time.' },
    { k: 'pick', ask: 'Which sentence has no mistake?', options: ['The economy grew at a rapid rate.', 'Economy grew at rapid rate.', 'The economy grew at an rapid rate.'], why: '“Rapid” starts with an “r” sound, so use “a”.' },
  ],
};

const TENSES: Lesson = {
  id: 'tenses', title: 'Time travel', line: 'Past, now and future.', colour: 'orange',
  see: [{ from: 'I', to: 'I', kind: 'noun', at: 0 }, { from: 'have seen', to: 'saw', kind: 'verb', at: 1 }, { from: 'him', to: 'him', kind: 'noun', at: 2 }, { from: 'yesterday', to: 'yesterday', kind: 'adverb', at: 3 }],
  points: [['Finished time? Use the past.', 'I saw him yesterday.'], ['Happening now? Use am, is or are with -ing.', 'I am reading now.'], ['Started before and still true? Use have or has.', 'I have lived here for two years.']],
  play: [
    { k: 'time', text: 'We visited Kandy last month.', when: 0, why: '“Last month” is finished.' },
    { k: 'time', text: 'She is cooking now.', when: 1, why: '“Is cooking” is happening now.' },
    { k: 'time', text: 'The plane will land at ten.', when: 2, why: '“Will” shows the future.' },
    { k: 'drop', text: 'I {} him yesterday.', options: ['saw', 'have seen', 'see'], why: '“Yesterday” is finished, so use the past.' },
    { k: 'fix', text: 'She goed home early.', wrong: 1, right: 'She went home early.', why: 'Go changes to went.' },
    { k: 'drop', text: 'Be quiet. The baby {} now.', options: ['is sleeping', 'slept', 'sleep'], why: 'It is happening now: is + -ing.' },
    { k: 'build', tiles: [['they', 'noun'], ['have', 'verb'], ['lived', 'verb'], ['here', 'adverb'], ['since 2020', 'adverb']], alt: [[4, 0, 1, 2, 3]], why: 'It started in 2020 and it is still true: have lived.' },
    { k: 'time', text: 'He is going to buy a house next year.', when: 2, why: '“Going to” and “next year” show the future.' },
    { k: 'fix', text: 'I have finished my work an hour ago.', wrong: 1, right: 'I finished my work an hour ago.', why: 'With “ago”, use the past, without “have”.' },
    { k: 'drop', text: 'We {} in this house for ten years.', options: ['have lived', 'live', 'are living'], why: 'Ten years until now: have lived.' },
    { k: 'sort', baskets: ['Past', 'Future'], words: [['went', 0], ['will go', 1], ['bought', 0], ['will buy', 1], ['saw', 0], ['will see', 1]], why: 'Go, went. Buy, bought. See, saw.' },
    { k: 'fix', text: 'He will comes tomorrow.', wrong: 2, right: 'He will come tomorrow.', why: 'After “will”, use the simple word.' },
    { k: 'build', tiles: [['what', 'other'], ['did', 'verb'], ['you', 'noun'], ['do', 'verb'], ['last night', 'adverb']], end: '?', why: 'Question word, did, who, action.' },
    { k: 'drop', text: 'When I arrived, she {} dinner.', options: ['was cooking', 'is cooking', 'cooks'], why: 'It was happening at a past time: was + -ing.' },
    { k: 'speed', cards: [['I went to school yesterday.'], ['I am go to school.', 'I am going to school.'], ['She did not came.', 'She did not come.'], ['He has worked here since May.'], ['We will meet tomorrow.'], ['They have went home.', 'They have gone home.'], ['I was tired last night.'], ['She is knowing the answer.', 'She knows the answer.'], ['Did you see the film?'], ['I see him last week.', 'I saw him last week.']], why: 'Look for the time word first: yesterday, now, tomorrow, since.' },
  ],
  pteName: 'Fill in the Blanks, Essay and Respond to a Situation', practice: 'rw-fill-in-the-blanks', practiceName: 'Fill in the Blanks',
  pte: [
    { k: 'drop', text: 'The company {} its first shop in 1995.', options: ['opened', 'has opened', 'opens', 'will open'], why: '1995 is finished, so use the past.' },
    { k: 'drop', text: 'Since 2010, online shopping {} very popular.', options: ['has become', 'became', 'becomes', 'will become'], why: '“Since” needs “has” or “have”.' },
    { k: 'pick', ask: 'You missed a meeting yesterday. What do you say?', options: ['I am sorry I missed the meeting yesterday.', 'I am sorry I miss the meeting yesterday.', 'I am sorry I have miss the meeting yesterday.'], why: '“Yesterday” is finished: missed.' },
    { k: 'drop', text: 'By 2050, most people {} in large cities.', options: ['will live', 'lived', 'have lived', 'living'], why: '2050 is in the future.' },
    { k: 'fix', text: 'Last year the government build two new hospitals.', wrong: 4, right: 'Last year the government built two new hospitals.', why: 'Build changes to built in the past.' },
  ],
};

const PREPOSITIONS: Lesson = {
  id: 'prepositions', title: 'in, on, at', line: 'And other little words.', colour: 'violet',
  see: [{ from: 'we', to: 'we', kind: 'noun', at: 0 }, { from: 'meet', to: 'meet', kind: 'verb', at: 1 }, { from: 'in', to: 'on', kind: 'other', at: 2 }, { from: 'Monday', to: 'Monday', kind: 'noun', at: 3 }],
  points: [['at: a clock time or a point.', 'at six, at the door'], ['on: days, dates and surfaces.', 'on Monday, on the table'], ['in: months, years and places around you.', 'in May, in 2025, in the room']],
  play: [
    { k: 'sort', baskets: ['at', 'on', 'in'], words: [['six o’clock', 0], ['Monday', 1], ['July', 2], ['night', 0], ['5 May', 1], ['2025', 2]], why: 'At a clock time, on a day, in a month or a year. We say “at night”.' },
    { k: 'drop', text: 'The meeting starts {} nine.', options: ['at', 'on', 'in'], why: 'Use “at” with a clock time.' },
    { k: 'drop', text: 'My birthday is {} June.', options: ['in', 'on', 'at'], why: 'Use “in” with a month.' },
    { k: 'fix', text: 'I was born on 1999.', wrong: 3, right: 'I was born in 1999.', why: 'Use “in” with a year.' },
    { k: 'build', tiles: [['the keys', 'noun'], ['are', 'verb'], ['on', 'other'], ['the table', 'noun']], why: 'A table is a surface, so use “on”.' },
    { k: 'drop', text: 'She is good {} maths.', options: ['at', 'in', 'on'], why: 'Learn the pair: good at.' },
    { k: 'fix', text: 'It depends of the weather.', wrong: 2, right: 'It depends on the weather.', why: 'Learn the pair: depend on.' },
    { k: 'drop', text: 'He is waiting {} the bus.', options: ['for', 'to', 'of'], why: 'Learn the pair: wait for.' },
    { k: 'fix', text: 'We arrived to the airport early.', wrong: 2, right: 'We arrived at the airport early.', why: 'Arrive at a place, not “to” a place.' },
    { k: 'build', tiles: [['she', 'noun'], ['lives', 'verb'], ['in', 'other'], ['a small village', 'noun']], why: 'The village is around her, so use “in”.' },
    { k: 'drop', text: 'I am interested {} history.', options: ['in', 'on', 'for'], why: 'Learn the pair: interested in.' },
    { k: 'fix', text: 'They discussed about the problem.', wrong: 2, right: 'They discussed the problem.', why: '“Discuss” needs no little word after it.' },
    { k: 'drop', text: 'He has worked here {} five years.', options: ['for', 'since', 'from'], why: 'For + how long. Since + when it started.' },
    { k: 'build', tiles: [['he', 'noun'], ['listens', 'verb'], ['to', 'other'], ['the radio', 'noun'], ['at night', 'adverb']], alt: [[4, 0, 1, 2, 3]], why: 'Learn the pair: listen to.' },
    { k: 'speed', cards: [['See you on Friday.'], ['I run in the morning.'], ['He is married with a doctor.', 'He is married to a doctor.'], ['I agree with you.'], ['She is looking me.', 'She is looking at me.'], ['We went to home.', 'We went home.'], ['The shop opens at ten.'], ['I am afraid from dogs.', 'I am afraid of dogs.'], ['The picture is on the wall.'], ['Listen me, please.', 'Listen to me, please.']], why: 'Learn the little word together with its partner.' },
  ],
  pteName: 'Fill in the Blanks', practice: 'rw-fill-in-the-blanks', practiceName: 'Fill in the Blanks',
  pte: [
    { k: 'drop', text: 'The success of the project depends {} good planning.', options: ['on', 'of', 'at', 'in'], why: 'Depend on.' },
    { k: 'drop', text: 'This change had a strong effect {} small farmers.', options: ['on', 'at', 'to', 'with'], why: 'An effect on someone.' },
    { k: 'drop', text: 'Many animals are able to adapt {} cold weather.', options: ['to', 'at', 'of', 'on'], why: 'Adapt to.' },
    { k: 'drop', text: 'The study was carried out {} 2019 by a team of doctors.', options: ['in', 'on', 'at', 'to'], why: 'Use “in” with a year.' },
    { k: 'drop', text: 'Sugar is responsible {} many health problems.', options: ['for', 'of', 'to', 'with'], why: 'Responsible for.' },
  ],
};

const FORMS: Lesson = {
  id: 'forms', title: 'Word families', line: 'Success, succeed, successful.', colour: 'teal',
  see: [{ from: 'it was', to: 'it was', kind: 'verb', at: 0 }, { from: 'a', to: 'a', kind: 'other', at: 1 }, { from: 'success', to: 'successful', kind: 'adjective', at: 2 }, { from: 'plan', to: 'plan', kind: 'noun', at: 3 }],
  points: [['-tion, -ment, -ness: usually a noun.', 'action, movement, happiness'], ['-ful, -ous, -ive: usually an adjective.', 'useful, famous, active'], ['-ly: usually an adverb.', 'quickly, easily']],
  play: [
    { k: 'sort', baskets: ['Noun', 'Adjective', 'Adverb'], words: [['happiness', 0], ['famous', 1], ['easily', 2], ['movement', 0], ['useful', 1], ['quickly', 2]], why: 'Look at the end of the word: -ness, -ment, -ous, -ful, -ly.' },
    { k: 'drop', text: 'He became a {} man.', options: ['famous', 'fame', 'famously'], why: 'Before the noun “man”, use an adjective.' },
    { k: 'drop', text: 'They want to {} the old bridge.', options: ['strengthen', 'strength', 'strong'], why: 'After “want to”, use a verb.' },
    { k: 'fix', text: 'The danger dog is outside.', wrong: 1, right: 'The dangerous dog is outside.', why: 'Danger is the noun. Dangerous is the adjective.' },
    { k: 'build', tiles: [['a', 'other'], ['healthy', 'adjective'], ['diet', 'noun'], ['is', 'verb'], ['important', 'adjective']], why: 'Health is the noun. A healthy diet uses the adjective.' },
    { k: 'drop', text: 'Her {} to help was kind.', options: ['decision', 'decide', 'decided'], why: 'After “her”, use a noun.' },
    { k: 'fix', text: 'He answered polite.', wrong: 2, right: 'He answered politely.', why: 'How did he answer? Use an adverb.' },
    { k: 'drop', text: 'The bus was late, so we were very {}.', options: ['angry', 'anger', 'angrily'], why: 'After “were very”, use an adjective.' },
    { k: 'sort', baskets: ['Verb', 'Noun'], words: [['develop', 0], ['development', 1], ['decide', 0], ['decision', 1], ['explain', 0], ['explanation', 1]], why: 'The longer word with -ment, -sion or -tion is the noun.' },
    { k: 'fix', text: 'We need your agree before Friday.', wrong: 3, right: 'We need your agreement before Friday.', why: 'After “your”, use a noun.' },
    { k: 'drop', text: 'This tool is very {}.', options: ['useful', 'use', 'usefully'], why: 'After “is very”, use an adjective.' },
    { k: 'build', tiles: [['children', 'noun'], ['learn', 'verb'], ['new', 'adjective'], ['words', 'noun'], ['easily', 'adverb']], alt: [[0, 4, 1, 2, 3], [4, 0, 1, 2, 3]], why: 'How do they learn? Easily.' },
    { k: 'fix', text: 'The wealth man lives alone.', wrong: 1, right: 'The wealthy man lives alone.', why: 'Wealth is the noun. Wealthy is the adjective.' },
    { k: 'drop', text: 'Please read the rules {}.', options: ['carefully', 'careful', 'caring'], why: 'How should you read? Use an adverb.' },
    { k: 'speed', cards: [['She has great confidence.'], ['He is very confidence.', 'He is very confident.'], ['The test was difficult.'], ['It is a danger road.', 'It is a dangerous road.'], ['Smoking is harmful.'], ['She sings nice.', 'She sings nicely.'], ['We had a short discussion.'], ['He is a success lawyer.', 'He is a successful lawyer.'], ['The room was completely dark.'], ['They live happy together.', 'They live happily together.']], why: 'Ask: is it a thing, or does it describe something?' },
  ],
  pteName: 'Fill in the Blanks (R&W)', practice: 'rw-fill-in-the-blanks', practiceName: 'Fill in the Blanks',
  pte: [
    { k: 'drop', text: 'Clean water is {} for good health.', options: ['essential', 'essentially', 'essence', 'essentials'], why: 'After “is”, use the adjective.' },
    { k: 'drop', text: 'The new law led to a {} in crime.', options: ['reduction', 'reduce', 'reduced', 'reducing'], why: 'After “a” and before “in”, use a noun.' },
    { k: 'drop', text: 'Many birds are {} to changes in temperature.', options: ['sensitive', 'sensitively', 'sense', 'sensitivity'], why: 'After “are”, use the adjective: sensitive to.' },
    { k: 'drop', text: 'The team worked {} to finish the report.', options: ['efficiently', 'efficient', 'efficiency', 'effect'], why: 'How did they work? Use an adverb.' },
    { k: 'drop', text: 'Researchers {} the data from five countries.', options: ['analysed', 'analysis', 'analyst', 'analytical'], why: 'The sentence needs an action, so use a verb.' },
  ],
};

const PAIRS: Lesson = {
  id: 'pairs', title: 'Best friends', line: 'Words that go together.', colour: 'pink',
  see: [{ from: 'she', to: 'she', kind: 'noun', at: 0 }, { from: 'did', to: 'made', kind: 'verb', at: 1 }, { from: 'a mistake', to: 'a mistake', kind: 'noun', at: 2 }],
  points: [['Some words always travel together. Learn the pair, not one word.', 'pay attention'], ['make: you create something.', 'make a plan, make a mistake'], ['do: a job or an activity.', 'do homework, do research']],
  play: [
    { k: 'sort', baskets: ['make', 'do'], words: [['a mistake', 0], ['homework', 1], ['a decision', 0], ['research', 1], ['a plan', 0], ['the dishes', 1]], why: 'Make a mistake, a decision, a plan. Do homework, research, the dishes.' },
    { k: 'drop', text: 'I need to {} a decision today.', options: ['make', 'do', 'give'], why: 'Make a decision.' },
    { k: 'drop', text: 'Can you {} me a favour?', options: ['do', 'make', 'take'], why: 'Do someone a favour.' },
    { k: 'fix', text: 'He did a big mistake.', wrong: 1, right: 'He made a big mistake.', why: 'Make a mistake.' },
    { k: 'build', tiles: [['we', 'noun'], ['took', 'verb'], ['a photo', 'noun'], ['of', 'other'], ['the bridge', 'noun']], why: 'Take a photo of something.' },
    { k: 'drop', text: 'The {} rain stopped the match.', options: ['heavy', 'strong', 'big'], why: 'Heavy rain, but strong wind.' },
    { k: 'fix', text: 'She did a phone call to her mother.', wrong: 1, right: 'She made a phone call to her mother.', why: 'Make a phone call.' },
    { k: 'drop', text: 'Please {} attention to the teacher.', options: ['pay', 'do', 'take'], why: 'Pay attention.' },
    { k: 'sort', baskets: ['take', 'have'], words: [['a photo', 0], ['breakfast', 1], ['a taxi', 0], ['a problem', 1], ['notes', 0], ['fun', 1]], why: 'Take a photo, a taxi, notes. Have breakfast, a problem, fun.' },
    { k: 'fix', text: 'Open the light, please.', wrong: 0, right: 'Turn on the light, please.', why: 'Open a door. Turn on a light.' },
    { k: 'drop', text: 'There was a {} wind last night.', options: ['strong', 'heavy', 'tall'], why: 'Strong wind, but heavy rain.' },
    { k: 'build', tiles: [['they', 'noun'], ['gave', 'verb'], ['a', 'other'], ['useful', 'adjective'], ['answer', 'noun']], why: 'Give an answer.' },
    { k: 'fix', text: 'I want to say you a secret.', wrong: 3, right: 'I want to tell you a secret.', why: 'Tell a person something. Say something.' },
    { k: 'drop', text: 'She {} a good job as a nurse.', options: ['does', 'makes', 'takes'], why: 'Do a good job.' },
    { k: 'speed', cards: [['I took a shower.'], ['He made his homework.', 'He did his homework.'], ['We had a great time.'], ['She told me the truth.'], ['I did a cake.', 'I made a cake.'], ['It was a strong rain.', 'It was heavy rain.'], ['They asked a question.'], ['He said me hello.', 'He said hello to me.'], ['Let us take a break.'], ['I lost the bus, so I walked.', 'I missed the bus, so I walked.']], why: 'Each word has its best friend. Learn them together.' },
  ],
  pteName: 'Fill in the Blanks (R&W)', practice: 'rw-fill-in-the-blanks', practiceName: 'Fill in the Blanks',
  pte: [
    { k: 'drop', text: 'The government should {} action to protect the forests.', options: ['take', 'do', 'make', 'give'], why: 'Take action.' },
    { k: 'drop', text: 'Exercise plays an important {} in good health.', options: ['role', 'job', 'work', 'place'], why: 'Play a role.' },
    { k: 'drop', text: 'Scientists are {} research into new medicines.', options: ['doing', 'making', 'taking', 'giving'], why: 'Do research.' },
    { k: 'drop', text: 'Working from home can {} both money and time.', options: ['save', 'win', 'earn', 'do'], why: 'Save money, save time.' },
    { k: 'drop', text: 'The two countries {} an agreement last week.', options: ['reached', 'arrived', 'did', 'took'], why: 'Reach an agreement.' },
  ],
};

const LINKS: Lesson = {
  id: 'links', title: 'Linking words', line: 'Because, although, however.', colour: 'yellow',
  see: [{ from: 'I was tired', to: 'I was tired', kind: 'other', at: 0 }, { from: 'so', to: 'but', kind: 'link', at: 1 }, { from: 'I finished the work', to: 'I finished the work', kind: 'other', at: 2 }],
  points: [['Reason: because, since. Result: so, therefore.', 'It was late, so we left.'], ['Surprise: but, although, however.', 'Although it rained, we played.'], ['Adding: and, also, moreover.', 'It is cheap. Moreover, it is safe.']],
  play: [
    { k: 'bridge', text: 'She passed the exam {} she studied hard.', options: ['because', 'but', 'although'], why: 'Studying is the reason.' },
    { k: 'bridge', text: 'The shop was closed, {} we went home.', options: ['so', 'because', 'although'], why: 'Going home is the result.' },
    { k: 'sort', baskets: ['Reason', 'Result', 'Surprise'], words: [['because', 0], ['so', 1], ['but', 2], ['since', 0], ['therefore', 1], ['although', 2]], why: 'Because and since give a reason. So and therefore give a result.' },
    { k: 'drop', text: '{} it was raining, we played cricket.', options: ['Although', 'Because', 'So'], why: 'Playing in the rain is a surprise.' },
    { k: 'fix', text: 'Although he was ill, but he went to work.', wrong: 4, right: 'Although he was ill, he went to work.', why: 'Use “although” or “but”, never both.' },
    { k: 'build', tiles: [['we', 'noun'], ['stayed', 'verb'], ['at home', 'other'], ['because', 'link'], ['it was cold', 'other']], alt: [[3, 4, 0, 1, 2]], why: '“Because” goes just before the reason.' },
    { k: 'bridge', text: 'He has a car, {} he always walks.', options: ['but', 'so', 'because'], why: 'It is a surprise: he has a car and does not use it.' },
    { k: 'bridge', text: 'You can have tea {} coffee.', options: ['or', 'but', 'so'], why: '“Or” gives a choice.' },
    { k: 'fix', text: 'I was hungry, because I ate lunch.', wrong: 3, right: 'I was hungry, so I ate lunch.', why: 'Eating is the result, so use “so”.' },
    { k: 'drop', text: 'The phone is cheap. {}, the sound is bad.', options: ['However', 'Therefore', 'Because'], why: 'Cheap is good, bad sound is not. “However” shows the change.' },
    { k: 'drop', text: 'It was late. {}, we took a taxi.', options: ['Therefore', 'However', 'Although'], why: 'Taking a taxi is the result.' },
    { k: 'bridge', text: 'Wait here {} I come back.', options: ['until', 'because', 'but'], why: '“Until” shows when to stop waiting.' },
    { k: 'build', tiles: [['call me', 'verb'], ['when', 'link'], ['you', 'noun'], ['arrive', 'verb']], alt: [[1, 2, 3, 0]], why: '“When” goes just before the time idea.' },
    { k: 'time', text: 'I will call you when I arrive.', when: 2, why: 'After “when” we say “arrive”, but the call is in the future.' },
    { k: 'speed', cards: [['I like tea, but I do not like coffee.'], ['He ran because he was late.'], ['It was hot, because we swam.', 'It was hot, so we swam.'], ['Because it rained, so we stayed.', 'Because it rained, we stayed.'], ['She is kind and clever.'], ['Despite it rained, we went out.', 'Although it rained, we went out.'], ['I was sick, so I slept.'], ['He is ill, so he went to work.', 'He is ill, but he went to work.'], ['We can walk or take a bus.'], ['I left because of it was late.', 'I left because it was late.']], why: 'Ask: is it a reason, a result or a surprise?' },
  ],
  pteName: 'Re-order Paragraphs and Essay', practice: 'reorder-paragraphs', practiceName: 'Re-order Paragraphs',
  pte: [
    { k: 'drop', text: 'Electric cars are clean. {}, they are still expensive.', options: ['However', 'Therefore', 'Because', 'So'], why: 'A good point, then a bad point: however.' },
    { k: 'drop', text: 'The river floods every year. {}, people build their houses on high ground.', options: ['Therefore', 'However', 'Although', 'Because'], why: 'Building on high ground is the result.' },
    { k: 'pick', ask: '“Many people want to learn a language.” Which sentence comes next?', options: ['However, most of them stop after a few weeks.', 'Because most of them stop after a few weeks.', 'Although most of them stop after a few weeks.'], why: '“Because” and “although” need a second part. “However” can start a full sentence.' },
    { k: 'drop', text: 'Bees are important {} they help plants to grow.', options: ['because', 'although', 'so', 'but'], why: 'It is the reason.' },
    { k: 'pick', ask: 'Which sentence comes first?', options: ['Coffee was first grown in Africa.', 'As a result, it is now sold in every country.', 'Later, traders took it to Asia.'], why: '“As a result” and “later” need something before them.' },
  ],
};

const POINTERS: Lesson = {
  id: 'pointers', title: 'He, it, this', line: 'What do they point to?', colour: 'orange',
  see: [{ from: 'the girl', to: 'the girl', kind: 'noun', at: 0 }, { from: 'lost', to: 'lost', kind: 'verb', at: 1 }, { from: 'his', to: 'her', kind: 'other', at: 2 }, { from: 'keys', to: 'keys', kind: 'noun', at: 3 }],
  points: [['He, she, it and they point back to a name or a thing.', 'The bus is late. It is full.'], ['This and these point back to something just said.', 'It rained for a week. This caused floods.'], ['In Re-order Paragraphs, a sentence with they, it or this is almost never first.', 'They soon became popular.']],
  play: [
    { k: 'drop', text: 'My mother is a nurse. {} works at night.', options: ['She', 'He', 'It'], why: '“She” points back to my mother.' },
    { k: 'drop', text: 'I bought a bag. {} is red.', options: ['It', 'She', 'They'], why: '“It” points back to the bag.' },
    { k: 'sort', baskets: ['One', 'More than one'], words: [['he', 0], ['they', 1], ['this', 0], ['these', 1], ['it', 0], ['those', 1]], why: 'This book, these books. That book, those books.' },
    { k: 'fix', text: 'My brothers are late. He missed the bus.', wrong: 4, right: 'My brothers are late. They missed the bus.', why: 'Brothers are more than one, so use “they”.' },
    { k: 'drop', text: 'The boys lost {} ball.', options: ['their', 'them', 'they'], why: '“Their” shows whose ball it is.' },
    { k: 'build', tiles: [['this', 'other'], ['is', 'verb'], ['my', 'other'], ['new', 'adjective'], ['office', 'noun']], why: '“This” points to one thing near you.' },
    { k: 'drop', text: 'Please give {} the book.', options: ['me', 'I', 'my'], why: 'I do the action. Someone gives something to me.' },
    { k: 'fix', text: 'My friend and me went to town.', wrong: 3, right: 'My friend and I went to town.', why: 'Take the friend away: “I went to town”, not “me went”.' },
    { k: 'drop', text: 'It rained for a week. {} caused floods.', options: ['This', 'They', 'These'], why: '“This” points back to the whole idea.' },
    { k: 'fix', text: 'This shoes are too small.', wrong: 0, right: 'These shoes are too small.', why: 'Shoes are more than one, so use “these”.' },
    { k: 'pick', ask: 'My uncle met a new teacher. She was from Perth. Who was from Perth?', options: ['The teacher', 'My uncle', 'Nobody'], why: 'An uncle is “he”, so “she” points to the teacher.' },
    { k: 'build', tiles: [['she', 'noun'], ['gave', 'verb'], ['them', 'other'], ['her', 'other'], ['number', 'noun']], why: 'Gave who? Them. Whose number? Her number.' },
    { k: 'fix', text: 'The company changed it’s name.', wrong: 3, right: 'The company changed its name.', why: '“It’s” means “it is”. “Its” shows whose name.' },
    { k: 'drop', text: 'These are my books and those are {}.', options: ['yours', 'your', 'you'], why: 'No noun comes after it, so use “yours”.' },
    { k: 'speed', cards: [['Her name is Anna.'], ['Him is my friend.', 'He is my friend.'], ['They are at home.'], ['I like these song.', 'I like this song.'], ['We love our school.'], ['My car is old. He is slow.', 'My car is old. It is slow.'], ['Give it to me.'], ['Them live near us.', 'They live near us.'], ['Those birds are white.'], ['She washed she hands.', 'She washed her hands.']], why: 'Ask: who or what does this little word point to?' },
  ],
  pteName: 'Re-order Paragraphs', practice: 'reorder-paragraphs', practiceName: 'Re-order Paragraphs',
  pte: [
    { k: 'pick', ask: 'Which sentence comes first?', options: ['Penguins live in the cold south.', 'They cannot fly, but they swim very well.', 'This helps them to catch fish.'], why: '“They” and “this” need something before them.' },
    { k: 'pick', ask: '“A small town opened a new park.” Which sentence comes next?', options: ['It soon became a meeting place for families.', 'They soon became meeting places for families.', 'These parks were too expensive.'], why: 'One park, so the next sentence uses “it”.' },
    { k: 'drop', text: 'Many people work from home. {} saves time and money.', options: ['This', 'They', 'These', 'He'], why: '“This” points back to working from home.' },
    { k: 'drop', text: 'Engineers tested two bridges. {} bridges were both safe.', options: ['These', 'This', 'That', 'It'], why: 'Two bridges, so use “these”.' },
    { k: 'pick', ask: '“Two doctors studied sleep for ten years.” Which sentence comes next?', options: ['They found that it improves memory.', 'It found that they improve memory.', 'She found that these improve memory.'], why: 'Two doctors are “they”. Sleep is “it”.' },
  ],
};

const JOIN: Lesson = {
  id: 'join', title: 'One strong sentence', line: 'Join ideas like a writer.', colour: 'violet',
  see: [{ from: 'it was late', to: 'it was late', kind: 'other', at: 0 }, { from: ',', to: ', so', kind: 'link', at: 1 }, { from: 'we left', to: 'we left', kind: 'other', at: 2 }],
  points: [['A comma alone cannot join two full sentences. Add a linking word.', 'It was late, so we left.'], ['Use who for people, and which or that for things.', 'The man who called is my uncle.'], ['Summarize Written Text needs one sentence with one full stop.', 'Cities grow because people need jobs.']],
  play: [
    { k: 'bridge', text: 'It was late, {} we left.', options: ['so', 'which', 'because'], why: 'Leaving is the result.' },
    { k: 'drop', text: 'The man {} called is my uncle.', options: ['who', 'which', 'what'], why: 'Use “who” for a person.' },
    { k: 'drop', text: 'This is the phone {} I bought.', options: ['that', 'who', 'what'], why: 'Use “that” or “which” for a thing.' },
    { k: 'fix', text: 'The woman which lives here is kind.', wrong: 2, right: 'The woman who lives here is kind.', why: 'Use “who” for a person.' },
    { k: 'build', tiles: [['I', 'noun'], ['have', 'verb'], ['a friend', 'noun'], ['who', 'link'], ['speaks French', 'verb']], why: '“Who” goes just after the person.' },
    { k: 'pick', ask: 'The room is small. It is clean. Which one joins them correctly?', options: ['The room is small but clean.', 'The room is small it is clean.', 'The room is small, it is clean.'], why: 'You need a linking word, not only a comma.' },
    { k: 'bridge', text: 'I went to bed early {} I was tired.', options: ['because', 'so', 'but'], why: 'Being tired is the reason.' },
    { k: 'fix', text: 'He bought a car who is red.', wrong: 4, right: 'He bought a car that is red.', why: 'A car is a thing, so use “that” or “which”.' },
    { k: 'build', tiles: [['she', 'noun'], ['opened', 'verb'], ['the door', 'noun'], ['and', 'link'], ['walked in', 'verb']], why: 'One person, two actions, joined with “and”.' },
    { k: 'drop', text: '{} she was tired, she kept working.', options: ['Although', 'Because', 'But'], why: 'It is a surprise, so use “although”.' },
    { k: 'sort', baskets: ['who', 'which'], words: [['the teacher', 0], ['the book', 1], ['the boy', 0], ['the car', 1], ['the nurse', 0], ['the shop', 1]], why: 'Who is for people. Which is for things.' },
    { k: 'pick', ask: 'He missed the bus. He was late. Which one joins them correctly?', options: ['He missed the bus, so he was late.', 'He missed the bus, he was late.', 'He missed the bus so late.'], why: '“So” gives the result. A comma alone is not enough.' },
    { k: 'fix', text: 'I know a girl she sings well.', wrong: 4, right: 'I know a girl who sings well.', why: '“Who” joins the two ideas.' },
    { k: 'build', tiles: [['the test', 'noun'], ['was', 'verb'], ['long', 'adjective'], ['but', 'link'], ['easy', 'adjective']], alt: [[0, 1, 4, 3, 2]], why: '“But” joins two different ideas.' },
    { k: 'speed', cards: [['I was late, so I ran.'], ['It was hot, we swam.', 'It was hot, so we swam.'], ['The girl who won is ten.'], ['The book who I read was good.', 'The book that I read was good.'], ['She cooked and he cleaned.'], ['Because I was ill.', 'I stayed at home because I was ill.'], ['I saw a film that made me cry.'], ['He is old he is strong.', 'He is old, but he is strong.'], ['Walk or take the bus.'], ['The man he called is my boss.', 'The man who called is my boss.']], why: 'Two ideas need a linking word between them.' },
  ],
  pteName: 'Summarize Written Text', practice: 'summarize-written-text', practiceName: 'Summarize Written Text',
  pte: [
    { k: 'pick', ask: 'Summarize Written Text needs one sentence. Which answer is correct?', options: ['Bees are important because they help plants to grow.', 'Bees are important. They help plants to grow.', 'Bees are important, they help plants to grow.'], why: 'One sentence, one full stop, and a linking word.' },
    { k: 'build', tiles: [['many people', 'noun'], ['move', 'verb'], ['to cities', 'other'], ['because', 'link'], ['they need jobs', 'other']], alt: [[3, 4, 0, 1, 2]], why: '“Because” joins the main idea and the reason.' },
    { k: 'drop', text: 'Plastic, {} is cheap to make, harms the sea.', options: ['which', 'who', 'that', 'what'], why: 'Between commas, use “which” for a thing, not “that”.' },
    { k: 'pick', ask: 'Which answer is one sentence with no mistake?', options: ['Sleep is important, but many adults do not get enough.', 'Sleep is important, but many adults does not get enough.', 'Sleep is important, many adults do not get enough.'], why: 'It needs “but”, and adults “do not”.' },
    { k: 'fix', text: 'Tea, who is popular in Asia, may be good for health.', wrong: 1, right: 'Tea, which is popular in Asia, may be good for health.', why: 'Tea is a thing, so use “which”.' },
  ],
};

export const lessons = [ORDER, WORDS, COUNT, MATCH, ARTICLES, TENSES, PREPOSITIONS, FORMS, PAIRS, LINKS, POINTERS, JOIN];

/** A question with its name, "lesson:place". The name stays the same as long as questions are only added at the end. */
export interface Asked { key: string; item: Item; tag?: string }
export const asked = (l: Lesson): Asked[] => [...l.play.map((item, i) => ({ key: `${l.id}:${i}`, item })), ...l.pte.map((item, i) => ({ key: `${l.id}:${l.play.length + i}`, item, tag: l.pteName }))];
/** The starting check: one quick PTE question from every lesson. */
export const check = (): Asked[] => lessons.map(l => asked(l).find(q => q.tag && (q.item.k === 'drop' || q.item.k === 'fix' || q.item.k === 'pick'))!);

/** Wrong answers: question name -> the day it went wrong. A question leaves the list when it is answered right. */
export type Wrong = Record<string, string>;
export const review = (wrong: Wrong, key: string, right: boolean, today: string): Wrong => { const { [key]: _, ...rest } = wrong; return right ? rest : { ...rest, [key]: today }; };
/** The ones that come back now: they went wrong before today. */
export const due = (wrong: Wrong, today: string, more: Asked[] = []): Asked[] => [...lessons.flatMap(asked), ...more].filter(q => wrong[q.key] && wrong[q.key] !== today);

/** The words of a Mistake Hunt. A mistake has options, and `text` is then only what follows it, like a comma. */
export const huntParts = (text: string) => (text.match(/\[[^\]]+\]\S*|\S+/g) ?? []).map(t => { const m = t.match(/^\[(.+)\](.*)$/); return { text: m ? m[2] : t, options: m ? m[1].split('|') : [] }; });

/** Seconds to read a question before the clock starts: about 85 words a minute, for people who read English as a second language. */
export const readSeconds = (item: Item) => item.k === 'hear' ? 25 : Math.min(60, Math.max(25, Math.round(wordCount(item) * 0.7)));
const wordCount = ({ why: _, ...item }: Item) => JSON.stringify(item).split(/[\s,|]+/).length;
/** About how many taps an answer takes. */
function moves(x: Item): number {
  const groups = (text: string) => huntParts(text).filter(p => p.options.length).length;
  switch (x.k) {
    case 'build': return x.tiles.length;
    case 'hear': return x.text.split(' ').length;
    case 'stack': return x.lines.length * 3;
    case 'sort': return x.words.length * 2;
    case 'link': return x.pairs.length * 2;
    case 'dial': return x.turns.length * 2;
    case 'hunt': return groups(x.text) * 2;
    case 'squeeze': return groups(x.text);
    case 'chain': return x.parts.filter(p => p.length > 1).length;
    case 'type': return Math.ceil(x.answer.length / 2);
    default: return 1;
  }
}
/** The least time an answer needs: read it once more, 4 seconds for each tap, 5 to check. Never under 25. */
export const needSeconds = (item: Item) => Math.max(25, Math.round(wordCount(item) * 0.6 + moves(item) * 4 + 5));
/** The Hell clock: big questions get more, from 60 to 120 seconds. */
export const answerSeconds = (item: Item) => Math.min(120, Math.max(60, Math.ceil(needSeconds(item) * 1.3 / 5) * 5));
/** The Hell clock of this question, 5 seconds less in every round, but never less than it needs. */
export const runSeconds = (round: number, item: Item) => Math.max(needSeconds(item), answerSeconds(item) - (round - 1) * 5);
export const buildText = (words: string[], end = '.') => { const s = words.join(' '); return s[0].toUpperCase() + s.slice(1) + end; };
/** order: the tile numbers in the student's order. */
export const isBuilt = (item: Extract<Item, { k: 'build' }>, order: number[]) => [item.tiles.map((_, i) => i), ...(item.alt ?? [])].some(a => a.length === order.length && a.every((x, i) => x === order[i]));
/** 0 to 90, like every other score. */
export const score90 = (good: number, of: number) => (of ? Math.round((good / of) * 90) : 0);
export const stars = (score = -1) => (score >= 81 ? 3 : score >= 63 ? 2 : score >= 45 ? 1 : 0);
