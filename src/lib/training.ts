// The training parts: their words, sentences and talks (all our own), mistakes that come back, and checks without AI. PTE Studio and smartlabs.lk have the same file.
// A changed word, sentence or talk needs a new recording in public/training/audio.
import type { Item } from './grammar';
import type { LevelId } from './grammar-levels';


const IDS: LevelId[] = ['easy', 'medium', 'hard', 'hell'];
type Texts<T> = Record<LevelId, T>;

/** word|meaning|sentence|wrong choices. Two groups of six on each level. */
const WORDS: Texts<string[]> = {
  easy: [
    'affect|to change something|The new rule will {} small shops.|effect/afford', 'increase|to become more|Prices often {} before a holiday.|raise/arise', 'reduce|to make smaller|We must {} our costs by half.|fall/shorten',
    'provide|to give what is needed|The school will {} lunch for the children.|support/invite', 'benefit|something good that you get|One {} of walking is better health.|advice/answer', 'require|to need|This job will {} good English.|inquire/acquire',
    'common|seen or found often|Colds are {} in winter.|together/public', 'achieve|to reach after hard work|She worked hard to {} her goal.|arrive/succeed', 'compare|to look at how two things are different|Let us {} the two maps.|compete/complain',
    'available|ready to use or to get|The book is {} in the library.|able/possible', 'avoid|to stay away from|Drive early to {} the traffic.|refuse/deny', 'research|careful study|The team did {} on sleep.|search/invention',
  ],
  medium: [
    'significant|large enough to matter|There was a {} fall in sales last year.|sufficient/magnificent', 'evidence|facts that show something is true|There is strong {} that exercise improves sleep.|example/prove', 'contribute|to be one of the causes|Cars {} to air pollution in big cities.|cause/produce',
    'decline|to go down slowly|The number of small farms began to {} in the nineties.|refuse/deny', 'source|where something comes from|Fish is a good {} of protein.|cause/resource', 'maintain|to keep in good condition|It costs a lot to {} old buildings.|remain/contain',
    'factor|one of the things that cause a result|Price is an important {} when people choose a phone.|fact/effect', 'consume|to eat, drink or use|People in this country {} too much sugar.|assume/resume', 'issue|a problem that people talk about|Clean water is a serious {} in many countries.|trouble/reason',
    'adapt|to change to fit a new place|Some animals {} quickly to city life.|adopt/admit', 'obtain|to get|You must {} a permit before you build.|contain/attend', 'previous|the one before this one|She earned less in her {} job.|before/recently',
  ],
  hard: [
    'approach|a way of doing something|The school has taken a new {} to teaching maths.|access/reach', 'assess|to judge how good or how bad something is|Engineers will {} the damage after the storm.|access/assist', 'sufficient|enough|There was not {} evidence to prove the theory.|efficient/satisfied',
    'imply|to suggest without saying it directly|The results {} that diet matters more than age.|infer/apply', 'derive|to come from|Many English words {} from Latin.|drive/depend', 'widespread|found in many places|The storm caused {} damage across the region.|widely/broadly',
    'undermine|to make weaker, little by little|Careless errors can {} public trust in science.|underline/understand', 'considerable|quite large|The project took a {} amount of time.|considerate/considering', 'emphasise|to say that something is important|Doctors {} the importance of regular sleep.|insist/persuade',
    'allocate|to give for one special use|The council will {} more money to public parks.|locate/imitate', 'subsequent|coming after|The first test failed, but {} tests were successful.|subsequently/sequence', 'constitute|to form a part of something|Women {} more than half of the students.|consist/institute',
  ],
  hell: [
    'mitigate|to make less harmful|Planting trees can {} the effects of heavy rain.|litigate/militate', 'inherent|being a natural part of something|There are risks {} in every medical operation.|inherited/coherent', 'scrutiny|very careful examination|The plan came under close {} from the press.|security/scarcity',
    'exacerbate|to make a bad thing worse|Cutting the bus service would {} traffic problems.|exaggerate/evaporate', 'notwithstanding|in spite of|The match went ahead, {} the heavy rain.|nevertheless/although', 'ubiquitous|found everywhere|Mobile phones are now {} in every city.|ambiguous/unanimous',
    'feasible|possible to do|It is not {} to finish the work in one day.|capable/able', 'discrepancy|a difference that should not be there|There was a {} between the two sets of figures.|discretion/disability', 'corroborate|to support with more evidence|Two witnesses were able to {} her story.|collaborate/cooperate',
    'impetus|a force that makes something happen|The award gave new {} to her research.|imprint/implication', 'detrimental|harmful|Too much salt is {} to your health.|determined/sentimental', 'plausible|likely to be true|Her explanation was {}, so nobody asked more questions.|plausibly/possibly',
  ],
};
/** Which words go together: one set after each group of six words. */
const PAIRS: Texts<[string, string]> = {
  easy: ['make=a decision; do=homework; take=a photo; pay=attention', 'catch=a cold; keep=a promise; tell=the truth; save=money'],
  medium: ['play=a role; carry out=research; raise=money; reach=an agreement', 'draw=a conclusion; meet=a deadline; gain=experience; solve=a problem'],
  hard: ['pose=a threat; conduct=an experiment; bridge=the gap; shed=light on the topic', 'strike=a balance; heavy=traffic; widely=available; highly=unlikely'],
  hell: ['lay=the foundations; reach=a consensus; wield=influence; impose=a ban', 'bitterly=cold; deeply=rooted; strictly=forbidden; mutually=beneficial'],
};

/** The first choice is the word in the recording. */
const EAR: Texts<string[]> = {
  easy: ['ship/sheep', 'bad/bed', 'cut/cat', 'pen/pan', 'very/ferry', 'light/right'],
  medium: ['think/sink/thing', 'wine/vine/fine', 'leave/live/leaf', 'prize/price/press', 'full/fool/fall', 'work/walk/woke'],
  hard: ['thirteen/thirty/thirsty', 'bowl/ball/bull', 'cheap/jeep/chip', 'rice/rise/race', 'found/phoned/fund', 'west/waste/vest'],
  hell: ['pool/pull/pole/Paul', 'letter/later/ladder/leader', 'coat/cot/cut/cart', 'sheet/cheat/seat/sit', 'quiet/quite/quick/quit', 'worst/wrist/waste/west'],
};
/** The strong part has a star. */
const STRESS: Texts<string[]> = {
  easy: ['*ta-ble', 'ho-*tel', '*stu-dent'], medium: ['im-*por-tant', '*hos-pi-tal', 'com-*pu-ter'],
  hard: ['pho-*to-gra-pher', 'e-du-*ca-tion', 'e-co-*no-mic'], hell: ['pho-to-*gra-phic', 're-spon-si-*bi-li-ty', 'cha-rac-te-*ris-tic'],
};
const SAY: Texts<string> = {
  easy: 'Thank you for your help today.', medium: 'The weather was very warm on Wednesday.',
  hard: 'The researchers thought that the theory was worth testing.', hell: 'Statistics show that the population has risen sharply since the sixties.',
};

/** Said in small groups of words. */
const FLOW: Texts<string[]> = {
  easy: ['The museum opens at nine, / but the garden / is free all day.', 'My sister / works in a hospital / near the river.', 'After lunch, / we walked slowly / along the beach.'],
  medium: [
    'Many students / prefer to study at night, / because the house is quiet. / Others / do their best work / early in the morning.',
    'The first trains / were slow and noisy. / Even so, / people loved them, / because they could visit / places far from home.',
    'Tea is grown / in more than thirty countries. / Much of it / comes from high, cool hills, / where the leaves / grow slowly.',
  ],
  hard: [
    'Cities are often warmer / than the land around them. / Roads and buildings / hold the heat of the day / and give it back / during the night. / Trees and parks / can make a real difference.',
    'When we learn a new skill, / the brain builds / new connections. / Short, regular practice / makes these connections stronger. / One long lesson a week / is far less useful.',
    'Honeybees / do a strange dance / to share good news. / The direction of the dance / shows where the flowers are, / and its length / shows how far the others / must fly.',
  ],
  hell: [
    'The invention of the shipping container / changed world trade / more than most people realise. / Before it, / workers loaded every box by hand, / and a ship could stay in port / for more than a week. / Today, / the same work / takes less than a day.',
    'Although sleep looks like rest, / the brain is remarkably busy / throughout the night. / It sorts the memories of the day, / keeps what seems useful, / and lets the rest fade. / Students who stay up late / before an examination / may therefore remember less, / not more.',
    'Deserts are not always hot. / Scientists define a desert / by how little rain or snow it receives, / rather than by its temperature. / By that measure, / the largest desert on Earth / is Antarctica, / a continent / almost entirely covered by ice.',
  ],
};

const DICTATION: Texts<string[]> = {
  easy: ['The shop opens at ten.', 'She lost her blue bag.', 'We need two more chairs.', 'My parents live in London.', 'He likes hot soup.', 'The children played outside.', 'Please answer all the questions.', 'It rained on Monday.'],
  medium: ['The library has moved to a new building.', 'Students must return all books before the holidays.', 'Her lecture starts in the main hall.', 'Most visitors reached the island by boat.', 'The results were better than we expected.', 'Two assistants helped us with the experiment.', 'Fresh vegetables are cheaper in the summer.', 'He missed several classes because of illness.'],
  hard: ['The university offers free language courses to new students.', 'Many companies have changed the way their employees work.', 'The committee will announce its decision later this afternoon.', 'Reading widely is the best way to improve your vocabulary.', 'The temperature dropped quickly after the sun had set.', 'Assignments submitted after the deadline will receive lower marks.', 'Scientists recorded the sounds of whales in deep water.', 'The new bridge was designed by a local engineer.'],
  hell: ['The government has introduced stricter laws to protect rivers from industrial waste.', 'Applicants should attach copies of their certificates and two professional references.', 'Archaeologists discovered several ancient coins beneath the foundations of the old castle.', 'Regular exercise strengthens the heart and reduces the risk of serious disease.', 'The guest speaker argued that technology rarely replaces experienced teachers completely.', 'Participants were asked to complete questionnaires before and after the training sessions.', 'Unemployment usually rises when manufacturers move their factories to cheaper countries.', 'Climate researchers compare thousands of measurements collected from weather stations worldwide.'],
};

/** talk, notes (the first one is best), and the talk again in three sentences. */
const TALKS: Texts<[talk: string, notes: string[], again: string][]> = {
  easy: [
    ['Today I want to talk about walking. Walking is good for your heart, and it costs nothing. You only need good shoes. If you walk for thirty minutes a day, you will sleep better too. So leave the car at home and start today.',
      ['walking: free, good for heart + sleep, 30 min', 'shoes, car, home, today, start', 'walking: costs a lot, bad for sleep'], 'The talk is about walking. It is free, and it is good for the heart and for sleep. The speaker says we should walk for thirty minutes a day.'],
    ['Libraries are not only for books. In many towns, the library also lends tools, games and even musical instruments. People borrow what they need and then bring it back. This saves money, and it also means that fewer things are thrown away.',
      ['libraries lend tools, games: save money, less waste', 'libraries sell tools: earn money', 'not only, many towns, what they need'], 'The talk is about libraries. Many of them now lend tools, games and instruments as well as books. This saves money and makes less waste.'],
    ['Why do cats sleep so much? Cats are hunters. In nature they run very fast for a short time, and this takes a lot of energy. So they rest for most of the day. Even a house cat that never hunts still sleeps like a hunter.',
      ['cats = hunters, short fast runs, need rest', 'house cats hunt all day, never rest', 'why, so much, nature, even, still'], 'The talk explains why cats sleep so much. Cats are hunters, and short, fast runs take a lot of energy. That is why they rest most of the day, even at home.'],
  ],
  medium: [
    ['Many companies now use open offices, where everybody works in one large room. The idea was simple: people would talk more and share ideas. But some studies have found the opposite. With no walls, workers put on headphones and send messages instead of speaking. They also find it harder to concentrate. Some companies are now adding small, quiet rooms again.',
      ['open offices: less talk, hard to focus, quiet rooms back', 'open offices: more talk, better ideas, no walls', 'headphones, messages, large room, simple idea'], 'The talk is about open offices. Companies hoped that people would share more ideas, but workers talk less and cannot concentrate. Some companies are adding quiet rooms again.'],
    ['When a volcano erupts, we usually think of danger. However, volcanoes also help people. Their ash is full of minerals, and over many years it turns into very rich soil. Farmers can grow excellent crops there. The heat under the ground can also be used to make electricity. This is why millions of people still live close to volcanoes.',
      ['volcanoes help: rich soil, good crops, heat = electricity', 'volcanoes only danger: people move away', 'minerals, millions, usually, excellent, ground, close'], 'The talk is about the good side of volcanoes. Their ash makes rich soil for farming, and their heat can make electricity. This is why many people live near them.'],
    ['Learning music as a child can help in later life. In a music lesson, children must read notes, listen carefully and move their fingers, all at the same time. This trains memory and attention. But the lessons need to continue for several years. A few weeks of piano will not make anybody better at maths.',
      ['music lessons train memory + attention, need years', 'few weeks piano = better at maths', 'fingers, notes, child, later life, weeks'], 'The talk is about music lessons for children. They train memory and attention, because children do many things at once. However, the lessons must continue for several years.'],
  ],
  hard: [
    ['In the nineteenth century, people in big cities had a serious problem with horses. Thousands of them pulled carts and buses, and they left huge amounts of waste on the streets. Experts discussed it, but nobody found an answer. Then the car arrived, and in time the horses were gone. At first, the car was welcomed as the clean solution. The story reminds us that a solution to one problem can become the next problem.',
      ['horses dirty streets, cars "clean", now new problem', 'cars dirty streets, horses clean solution', 'experts met, found answer: fewer horses', 'nineteenth century, carts, buses, thousands, huge, story'], 'The talk is about horses in cities in the nineteenth century. They made the streets very dirty, and the car looked like a clean solution. The speaker says that one solution can become the next problem.'],
    ['Most of us believe that we make better choices when we have more options. Psychologists are not so sure. In one famous study, shoppers saw a table with either six kinds of jam or twenty-four. The large table attracted more people, but those who saw the small table were far more likely to buy something. Too much choice can make us tired, and we walk away. Shops and websites can help customers simply by showing them less.',
      ['more choice: more interest, fewer buy. Show less', 'more choice: better decisions, more sales', 'small table attracted most people, no sales', 'six, twenty-four, jam, table, shoppers, famous'], 'The talk is about having too much choice. In a study, more jam attracted more people, but fewer of them bought any. Shops can help customers by showing them less.'],
    ['Concrete is used in buildings all over the world, but making it produces a great deal of carbon dioxide. Engineers are trying several ways to reduce this. Some replace part of the cement with waste from other industries. Others are going back to wood, which stores carbon. Modern wooden buildings can be surprisingly tall and safe. However, wood only helps if new trees are planted to replace the old ones.',
      ['concrete = much CO2; use waste, wood; replant trees', 'wood = much CO2; concrete stores carbon', 'concrete cheapest; wood too dangerous', 'several ways, surprisingly tall, however, all over'], 'The talk is about building without so much carbon dioxide. Engineers put waste in concrete, or use wood, which stores carbon. Wood only helps when new trees are planted.'],
  ],
  hell: [
    ['It is often assumed that languages disappear because people stop finding them useful. Linguists say the picture is more complicated. Parents may decide not to pass on their own language because they believe it will harm their children at school, even though research suggests that growing up with two languages does no such harm. Once a single generation stops speaking the language to its children, it can vanish within decades. Recordings and dictionaries preserve the words, but they do not bring back the speakers. The projects that succeed are often those in which grandparents and very young children spend time together every day.',
      ['language dies: parents stop; saved: grandparents + children', 'language dies: not useful; saved: dictionaries', 'two languages harm school, parents right', 'recordings bring back speakers within decades'], 'The talk explains why languages disappear. Parents stop using them with their children, often because of a wrong belief about school. Languages are saved when grandparents and young children spend time together.'],
    ['Imagine a village with a shared field where anyone may keep animals. Each farmer gains by adding one more cow, while the damage to the grass is shared by everybody. So, the argument goes, the field will certainly be destroyed. For years, this story was used to show that shared resources must be either private or run by the state. But when Elinor Ostrom studied real fishing villages and forests, she found many communities that had managed them well for a very long time. They had made their own rules, they watched one another, and they punished cheating lightly at first.',
      ['shared land not always ruined: communities’ own rules work', 'shared land always ruined: must be private', 'Ostrom: state must run forests, fishing', 'field, cow, grass, village, cheating, lightly'], 'The talk is about resources that people share. An old story says that they are always destroyed. However, Ostrom found communities that look after them well with their own rules.'],
    ['We tend to think of forgetting as a failure of the brain. Increasingly, researchers see it as something useful. If we kept every detail of every day, the important facts would be buried under the unimportant ones. Forgetting clears space, so that general patterns become easier to see. It also explains a strange fact about study. When you wait until you have almost forgotten something and then try to recall it, the effort makes the memory far stronger than reading it again. In other words, a little forgetting between lessons is not the enemy of learning. It is part of it.',
      ['forgetting useful: clears details; recall later = stronger', 'forgetting = failure; reading again = stronger', 'keep every detail: patterns easier', 'brain, day, lessons, strange, enemy, little'], 'The talk is about why forgetting is useful. It clears away small details, so we see the important patterns. Trying to remember after a break makes the memory stronger than reading again.'],
  ],
};

/** text, question, answers (the first one is right), why. */
const READING: Texts<[text: string, ask: string, options: string[], why: string][]> = {
  easy: [
    ['Lena sells bread at the market. She gets up at three in the morning to bake it. The work is hard, and she is often tired. But people smile when they smell the warm bread, and that makes her happy.', 'What is the text about?', ['A baker who likes her job', 'A market that closes early', 'How to bake bread'], 'The work is hard, but it makes her happy.'],
    ['Many people keep their phone beside the bed. They look at it late at night, and the bright light keeps them awake. Doctors say we should put the phone in another room. An old alarm clock can wake us up.', 'What is the main idea?', ['Keep your phone out of the bedroom.', 'Buy a brighter phone.', 'Wake up earlier.'], 'The phone keeps people awake, so it should be in another room.'],
    ['Our town had no park for many years. Then an old car park closed. Neighbours cleaned the ground, planted trees and built seats from old wood. Now families eat lunch there, and children play until dark.', 'What happened?', ['People made a park.', 'A new car park opened.', 'Trees were cut for wood.'], 'Neighbours changed the old car park into a park.'],
    ['Camels can live for many days without water. When they find it, they drink very fast and take in more than one hundred litres. The hump on a camel’s back does not hold water. It holds fat, which gives energy.', 'What is in a camel’s hump?', ['Fat', 'Water', 'Air'], 'The hump holds fat, which gives energy.'],
    ['Tom wanted to speak better French. He did not buy a book. He joined a cooking class where everybody spoke French. At first he understood very little. After six months he could tell jokes while he cooked.', 'How did Tom learn?', ['By using French in a class', 'By reading a French book', 'By moving to France'], 'He learned because everybody in the class spoke French.'],
  ],
  medium: [
    ['Bicycles have changed very little in one hundred years, but the way we use them has. In some cities, companies now deliver parcels on bicycles with a large box in front. They are cheaper than vans, they never wait in traffic, and they are easy to park. They cannot carry a sofa, of course. For small parcels in a busy centre, however, they are often the fastest choice.', 'What does the writer say about delivery bicycles?', ['They work well for small parcels in cities.', 'They will replace every van.', 'They are slower but greener.'], 'They cannot carry everything, but they are often fastest in a busy centre.'],
    ['People often say that goldfish have a memory of three seconds. It is a good story, but it is not true. Scientists have taught goldfish to push a small bar to get food. The fish remembered what to do for months. Some fish even learned at what time of day the bar would work. A goldfish may look empty-headed, but it is learning all the time.', 'What is the main idea?', ['Goldfish remember more than people think.', 'Goldfish forget everything quickly.', 'Goldfish need food many times a day.'], 'They remembered for months, not for three seconds.'],
    ['When the school moved its first lesson from eight to nine, some parents were worried. They thought their children would simply go to bed later. That did not happen. Most students slept almost an hour longer. Fewer of them arrived late, and teachers said that mornings became calmer. The school now plans to keep the new timetable.', 'What was the result of the change?', ['Students slept more and came on time.', 'Students went to bed later.', 'Parents asked for the old timetable.'], 'They slept longer, and fewer arrived late.'],
    ['Ice cream was once a food for kings. Before electricity, ice had to be cut from frozen lakes and kept under straw all year. Only the rich could pay for it. In the nineteenth century, new machines made ice quickly and cheaply. Soon anybody could buy a cone in the street. A small change in technology had turned a luxury into a daily treat.', 'Why did ice cream become cheap?', ['Machines could make ice.', 'Kings stopped eating it.', 'Lakes froze more often.'], 'New machines made ice quickly and cheaply.'],
    ['Plants cannot run away, but they are not helpless. When insects eat its leaves, a plant may send a chemical into the air. Plants nearby can sense this signal and make their own leaves taste bad before the insects arrive. Farmers are interested in this. If they can copy the signal, they may be able to protect their crops with less poison.', 'Why are farmers interested?', ['They may need less poison.', 'They want plants to grow faster.', 'They want to sell the insects.'], 'Copying the signal could protect crops with less poison.'],
  ],
  hard: [
    ['For a long time, museums asked visitors to look and not to touch. That rule protects old objects, but it also keeps people at a distance. Some museums have begun to print exact copies of their objects in plastic. Visitors can pick up a copy, turn it over and feel its weight. Blind visitors in particular have welcomed the change. Curators were afraid that people would lose interest in the originals. In fact, the opposite has happened: after holding a copy, visitors spend longer in front of the real thing.', 'What effect did the copies have?', ['People became more interested in the originals.', 'People stopped looking at the originals.', 'The originals were damaged more often.', 'Blind visitors stayed away.'], 'After holding a copy, visitors look at the real object for longer.'],
    ['Working memory is the small space in the mind where we hold information while we use it. Most people can keep only about four things there at once. This is why a phone number is easier to remember in groups, and why long instructions are so easy to lose. Teachers can help by giving one step at a time. Students can help themselves by writing things down early. The goal is not to have a larger memory, which is very difficult, but to ask less of the one we have.', 'What does the writer advise?', ['Ask less of your working memory.', 'Train until your memory is larger.', 'Give all instructions at the start.', 'Learn phone numbers every day.'], 'The goal is not a larger memory, but to ask less of it.'],
    ['Sand seems to be everywhere, so it is strange to hear that the world may be short of it. Concrete, glass and even computer chips are made from sand. But desert sand is usually too smooth for concrete, because the wind has made its grains round. Builders prefer sand from rivers and beaches, and taking it away damages the places where fish breed and lets the sea come closer to homes. Crushed rock can replace it, but that costs more.', 'Why is desert sand not used for concrete?', ['Its grains are too round.', 'It is too expensive.', 'It is full of salt.', 'It is too far from cities.'], 'The wind has made its grains smooth and round.'],
    ['In many offices, the working day is full of meetings. One company tried something different. For three months, nobody was allowed to hold a meeting on a Wednesday. At first, managers complained that decisions would be slower. By the end, most teams had discovered that a short written message could replace half of their meetings. The other meetings became shorter, because people arrived prepared. The company did not ban meetings completely, but it has kept its quiet Wednesdays.', 'What did the teams learn?', ['Many meetings were not needed.', 'Decisions became much slower.', 'All meetings should be banned.', 'Wednesday is the best day to meet.'], 'A written message could replace half of the meetings.'],
    ['Lighthouses once guided ships past dangerous rocks, and each one needed a keeper. Today satellites tell captains exactly where they are, and the lights that are left work by themselves. Many towers have been sold. Some are hotels, and one or two are family homes. Yet sailors have asked governments not to switch off every light. Electronic systems can fail, they say, and when that happens a simple light on a cliff is still the most honest friend a ship can have.', 'Why do sailors want to keep some lights?', ['Electronic systems can fail.', 'Satellites are too expensive.', 'Hotels need the lights.', 'Keepers would lose their jobs.'], 'When the systems fail, a simple light still helps.'],
  ],
  hell: [
    ['It is tempting to believe that a crowd is wiser than any expert. Ask enough people to guess the weight of an ox, and the average of their answers will be surprisingly close. But this only works under certain conditions. The guesses must be independent. Once people hear what others think, they move towards the same answer, and the errors no longer cancel each other out. The average then tells us more about who spoke first than about the ox. Good committees know this. They ask members to write down an opinion before anybody is allowed to speak.', 'When is a crowd likely to be right?', ['When people guess without hearing others', 'When an expert speaks first', 'When people discuss until they agree', 'When the group is small'], 'The guesses must be independent, so that errors cancel out.'],
    ['Few inventions have been praised as warmly as the washing machine, which is often said to have freed women from housework. The evidence is less clear. Studies of family life in the twentieth century found that the hours spent on housework hardly fell for decades after the machine arrived. What changed was the standard. Shirts that had once been worn for several days were now expected to be clean every morning. The machine saved labour for each shirt, but there were many more shirts. Technology offers us time; what we do with it is decided by custom.', 'Why did the hours of housework hardly fall?', ['People expected cleaner clothes.', 'The machines were slow and often broke.', 'Women did not want the machines.', 'Families had more children.'], 'Each shirt took less work, but more shirts were washed.'],
    ['Maps look like facts, but every map is also an argument. The Earth is round and paper is flat, so something must always be stretched. The famous Mercator map keeps directions correct, which made it perfect for sailors. The price is that land far from the equator looks enormous: Greenland appears as large as Africa, although Africa is about fourteen times bigger. Other maps keep the sizes true but twist the shapes. No map is simply right. The useful question is what it was made for, and what it had to give up.', 'What is the writer’s main point?', ['Every map has a purpose and a price.', 'The Mercator map should be banned.', 'Modern maps have no errors.', 'Sailors no longer need maps.'], 'No map is simply right: each one gives something up.'],
    ['When a drug company tests a new medicine, some patients receive a tablet with nothing in it. Strangely, many of them feel better. This placebo effect was once treated as a nuisance that hid the real results. Lately it has become a subject in itself. It seems to be strongest for pain and weakest for conditions that can be measured in the blood. It depends on the doctor’s manner as much as on the tablet. None of this means that the illness was imaginary. It means that expectation is one of the things that bodies respond to.', 'What does the writer conclude?', ['What we expect can change how we feel.', 'The patients were never really ill.', 'Placebo tablets can cure any illness.', 'Doctors should stop using medicine.'], 'Bodies respond to expectation, but the illness is real.'],
    ['Economists like to say that there is no such thing as a free road. When a city widens a crowded highway, traffic improves for a while. Then drivers who used to travel early, or by train, notice the empty lanes and return. New houses are built further out because the journey is now easy. Within a few years the road is as full as before. This does not prove that roads are useless, since more people are now travelling. It does suggest that a wider road, by itself, is a poor cure for traffic jams.', 'Why does the road fill up again?', ['Easier driving attracts more drivers.', 'The new lanes are badly built.', 'Trains become more expensive.', 'The city closes other roads.'], 'Empty lanes bring back drivers and lead to new houses further out.'],
  ],
};

export interface Topic { ask: string; agree: [string, string]; disagree: [string, string]; off: string; boxes: [string, 0 | 1 | 2][]; links: [text: string, options: string, why: string][]; stack: string[]; squeeze: string; words: [min: number, max: number]; paragraphs: number }
/** One topic on each level, built piece by piece. boxes: 0 opening, 1 body, 2 ending. */
const TOPICS: Texts<Topic> = {
  easy: {
    ask: 'Should city buses be free?', agree: ['More people would leave the car at home.', 'Poor families would save money.'], disagree: ['The city would have to raise taxes.', 'Buses would be too full at busy times.'], off: 'Many buses are red or blue.',
    boxes: [['I think city buses should be free.', 0], ['First, fewer people would drive.', 1], ['For example, my uncle drives because the bus costs more.', 1], ['In short, free buses help everybody.', 2]],
    links: [['Free buses are good {} they help poor families.', 'because/but/so', 'The second part gives the reason.'], ['{}, the streets would be quieter.', 'Also/Because/Although', '“Also” adds one more point.']],
    stack: ['City buses should be free.', 'The main reason is that fewer people would use a car.', 'As a result, the air would be cleaner.'], squeeze: 'Free buses help [all the different] families [to be able] to save money.', words: [40, 120], paragraphs: 1,
  },
  medium: {
    ask: 'Should students wear a uniform at school?', agree: ['Nobody is judged by the price of their clothes.', 'Students lose no time choosing what to wear.'], disagree: ['Young people need to express themselves.', 'Families must pay for clothes that are only used at school.'], off: 'Some schools have a large garden.',
    boxes: [['Many schools ask students to wear a uniform, and I agree with this rule.', 0], ['The first reason is that a uniform hides differences in money.', 1], ['For instance, nobody knows who can buy expensive shoes.', 1], ['Another advantage is that mornings become easier.', 1], ['To sum up, a uniform makes school fairer and simpler.', 2]],
    links: [['Uniforms are cheap in some shops. {}, a full set can cost a lot for a large family.', 'However/Therefore/For example', 'The second sentence says something against the first.'], ['A uniform hides differences in money. {}, fewer students are laughed at.', 'As a result/In contrast/Although', 'The second sentence is the result.']],
    stack: ['A uniform can make a school fairer.', 'Without one, students notice who wears expensive clothes.', 'This can make poorer students feel ashamed.', 'When everybody dresses the same, that problem disappears.'], squeeze: 'A uniform [is something that] saves time in the morning [every day], and it hides differences in money.', words: [80, 180], paragraphs: 2,
  },
  hard: {
    ask: 'Should companies let people work from home?', agree: ['Workers save the hours they spend travelling.', 'Companies can hire good people who live far away.'], disagree: ['New workers learn more slowly when they are alone.', 'It is hard to separate work from family life.'], off: 'The first computers were as large as a room.',
    boxes: [['Since the pandemic, working from home has become normal in many jobs.', 0], ['This essay argues that companies should allow it on most days.', 0], ['The strongest argument is the time that workers save.', 1], ['Admittedly, new workers may feel alone at the beginning.', 1], ['In conclusion, the advantages are greater than the problems if teams still meet once a week.', 2]],
    links: [['{} working from home saves time, it can make new workers feel alone.', 'Although/Because/Despite', 'Two ideas that fight each other. “Despite” needs a noun.'], ['Many parents choose these jobs {} the hours are easier to change.', 'because/because of/therefore', 'Because + who + action. “Because of” needs a noun.']],
    stack: ['The strongest argument for working from home is time.', 'In large cities, many people travel for two hours every day.', 'Those who stay at home can use these hours to sleep, exercise or see their children.', 'They therefore start work with more energy, which is also good for the company.'], squeeze: 'Although [it is a fact that] home workers save time, companies must help them [in order] to feel part of a team [of people].', words: [150, 260], paragraphs: 3,
  },
  hell: {
    ask: 'Should governments ban advertising to children?', agree: ['Young children cannot tell an advertisement from a story.', 'Advertising for sweets and fast food harms their health.'], disagree: ['Parents, not governments, should decide what children watch.', 'Advertising pays for free programmes that children enjoy.'], off: 'Television was invented in the twentieth century.',
    boxes: [['Children see thousands of advertisements every year, and many people ask whether this should be allowed.', 0], ['In my view, a ban is justified for children under twelve.', 0], ['To begin with, young children cannot recognise the purpose of an advertisement.', 1], ['Opponents reply that parents should be responsible.', 1], ['Yet few parents can control every screen that a child sees.', 1], ['On balance, protecting children matters more than the income of advertisers.', 2]],
    links: [['Advertisers spend fortunes on children, {} suggests that the method works.', 'which/that/what', 'After a comma, “which” points back to the whole idea.'], ['{} parents may object, a ban would make their task easier.', 'While/Despite/However', '“While” joins two ideas in one sentence.'], ['Only by acting early {} protect the youngest children.', 'can governments/governments can/governments', '“Only by …” at the start needs question order.']],
    stack: ['Young children are easy targets for advertisers.', 'They do not understand that a smiling cartoon animal is trying to sell them something.', 'Consequently, they ask for products that their parents neither want nor can afford.', 'A ban would protect families from this pressure, at least until children are old enough to judge for themselves.'], squeeze: '[In today’s modern world,] advertising to children should be banned because they cannot judge it [by themselves alone], although some programmes would lose income [of money].', words: [200, 300], paragraphs: 4,
  },
};

export type PartId = 'words' | 'sounds' | 'flow' | 'ears' | 'notes' | 'reading' | 'writing';
export interface Part { id: PartId; who: string; name: string; line: string; colour: string; how: string[]; helps: string; practice: string; practiceName: string }
export const PARTS: Part[] = [
  { id: 'words', who: 'squirrel', name: 'Words', line: 'Words the exam uses, and words that go together', colour: '#bfe8dc', how: ['Meet six words and hear them.', 'Use each word in a sentence.', 'A word you miss comes back after 1, 3 and 7 days.'], helps: 'Reading blanks, essays and summaries', practice: 'rw-fill-in-the-blanks', practiceName: 'Fill in the Blanks' },
  { id: 'sounds', who: 'parrot', name: 'Sounds', line: 'Hear and say the sounds that change a word', colour: '#d9dbff', how: ['Tap the word you hear.', 'Tap the strong part of a long word.', 'Record yourself and compare two voices.'], helps: 'Read Aloud and Repeat Sentence', practice: 'repeat-sentence', practiceName: 'Repeat Sentence' },
  { id: 'flow', who: 'otter', name: 'Flow', line: 'Speak smoothly, without long stops', colour: '#ffd6c6', how: ['Listen while the words light up.', 'Speak together with the voice.', 'Speak alone. The page finds your long stops.'], helps: 'Read Aloud, Repeat Sentence and Retell Lecture', practice: 'read-aloud', practiceName: 'Read Aloud' },
  { id: 'ears', who: 'hare', name: 'Ears and spelling', line: 'Hear a sentence and write every word', colour: '#cfe0ff', how: ['Listen to one sentence.', 'Type all of it.', 'See the endings and spellings you missed.'], helps: 'Write from Dictation and listening blanks', practice: 'write-from-dictation', practiceName: 'Write from Dictation' },
  { id: 'notes', who: 'elephant', name: 'Notes', line: 'Write less, remember more', colour: '#ecd0df', how: ['Hear a short talk and write a few key words.', 'Choose the notes that hold the main idea.', 'Say the talk again in three sentences.'], helps: 'Retell Lecture, Group Discussion and Summarize Spoken Text', practice: 'retell-lecture', practiceName: 'Retell Lecture' },
  { id: 'reading', who: 'owl', name: 'Fast reading', line: 'Read faster and still understand', colour: '#f3e2b0', how: ['Follow the light at your own speed.', 'Answer one question. The text is gone.', 'If you are right, the next text is a little faster.'], helps: 'Reading blanks, Re-order Paragraphs and Multiple Choice', practice: 'reading-mcq-single', practiceName: 'Multiple Choice' },
  { id: 'writing', who: 'fox', name: 'Writing steps', line: 'Build an essay piece by piece', colour: '#ffdcc0', how: ['Choose your side and two reasons.', 'Put sentences in the right place.', 'Write. A list checks length and paragraphs.'], helps: 'Write Essay and Summarize Written Text', practice: 'write-essay', practiceName: 'Write Essay' },
];

const TRAINS: Record<PartId, string[]> = {
  words: ['rw-fill-in-the-blanks', 'fill-in-the-blanks', 'answer-short-question'], sounds: ['repeat-sentence'], flow: ['read-aloud', 'describe-image', 'respond-to-situation'],
  ears: ['write-from-dictation', 'listening-fill-in-the-blanks', 'highlight-incorrect-words', 'select-missing-word'], notes: ['retell-lecture', 'summarize-group-discussion', 'summarize-spoken-text', 'highlight-correct-summary', 'listening-mcq-multiple', 'listening-mcq-single'],
  reading: ['reading-mcq-single', 'reading-mcq-multiple', 'reorder-paragraphs'], writing: ['write-essay', 'summarize-written-text'],
};
/** The part that trains the skill of a practice task. */
export const partFor = (task: string) => PARTS.find(p => TRAINS[p.id].includes(task));

export interface Word { word: string; means: string; text: string; clip: string }
export type Step =
  | { k: 'play'; item: Item; /** New words to meet before this question. */ meet?: Word[] }
  | { k: 'ear'; clip: string; options: string[]; why: string }
  | { k: 'stress'; clip: string; parts: string[]; strong: number; why: string }
  | { k: 'say'; clip: string; text: string; why: string }
  | { k: 'flow'; clip: string; groups: string[]; why: string }
  | { k: 'dictate'; clip: string; text: string; plays: number; why: string }
  | { k: 'notes'; clip: string; talk: string; max: number; notes: string[]; again: string; plays: number; why: string }
  | { k: 'read'; text: string; ask: string; options: string[]; why: string }
  | { k: 'side'; topic: Topic; why: string }
  | { k: 'write'; topic: Topic; why: string };
export interface Ask { key: string; step: Step }

const PLAYS: Record<LevelId, number> = { easy: 0, medium: 3, hard: 2, hell: 1 }, NOTE_WORDS: Record<LevelId, number> = { easy: 10, medium: 9, hard: 8, hell: 8 };
const make: Record<PartId, (v: LevelId) => Step[]> = {
  words: v => {
    const all = WORDS[v].map((w, i): Word & { bad: string[] } => { const [word, means, text, bad] = w.split('|'); return { word, means, text, bad: bad.split('/'), clip: `words-${v}-${i + 1}` }; });
    return PAIRS[v].flatMap((pairs, half): Step[] => { const six = all.slice(half * 6, half * 6 + 6); return [
      ...six.map(({ word, means, text, bad }, i): Step => ({ k: 'play', item: { k: 'drop', text, options: [word, ...bad], why: `“${word}” means ${means}.` }, ...(i ? {} : { meet: six.map(({ bad: _, ...w }) => w) }) })),
      { k: 'play', item: { k: 'link', pairs: pairs.split('; ').map(p => p.split('=') as [string, string]), why: 'These words often go together. Learn them as one piece.' } },
    ]; });
  },
  sounds: v => [
    ...EAR[v].map((e, i): Step => { const options = e.split('/'); return { k: 'ear', clip: `sounds-${v}-${i + 1}`, options, why: `The word was “${options[0]}”.` }; }),
    ...STRESS[v].map((s, i): Step => { const parts = s.split('-'), strong = parts.findIndex(p => p[0] === '*'), clean = parts.map(p => p.replace('*', '')); return { k: 'stress', clip: `sounds-${v}-${i + 7}`, parts: clean, strong, why: `Say ${clean.map((p, n) => (n === strong ? p.toUpperCase() : p)).join('-')}.` }; }),
    { k: 'say', clip: `sounds-${v}-10`, text: SAY[v], why: 'You are the judge here. Your recording stays on this page and is not sent.' },
  ],
  flow: v => FLOW[v].map((t, i) => ({ k: 'flow', clip: `flow-${v}-${i + 1}`, groups: t.split(' / '), why: '' })),
  ears: v => DICTATION[v].map((text, i) => ({ k: 'dictate', clip: `ears-${v}-${i + 1}`, text, plays: PLAYS[v], why: '' })),
  notes: v => TALKS[v].map(([talk, notes, again], i) => ({ k: 'notes', clip: `notes-${v}-${i + 1}`, talk, max: NOTE_WORDS[v], notes, again, plays: v === 'easy' ? 2 : 1, why: 'Good notes hold the main idea and how it joins the next one. Single words without a link do not help.' })),
  reading: v => READING[v].map(([text, ask, options, why]) => ({ k: 'read', text, ask, options, why })),
  writing: v => { const t = TOPICS[v]; return [
    { k: 'side', topic: t, why: 'Both reasons must help the side you chose.' },
    { k: 'play', item: { k: 'sort', baskets: ['Opening', 'Body', 'Ending'], words: t.boxes, why: 'First your view, then reasons and examples, then a short ending.' } },
    ...t.links.map(([text, options, why]): Step => ({ k: 'play', item: { k: 'drop', text, options: options.split('/'), why } })),
    { k: 'play', item: { k: 'stack', lines: t.stack, why: 'The main idea first, then the explanation, then the result.' } },
    { k: 'play', item: { k: 'squeeze', text: t.squeeze, why: 'A summary sentence keeps only the words it needs.' } },
    { k: 'write', topic: t, why: 'The list checks length and form. It cannot judge your ideas or your grammar.' },
  ]; },
};
/** The questions of one level, "words-easy:3". Nothing for an unknown name. */
export const askedFor = (id: string): Ask[] => { const [part, level] = id.split('-'); return PARTS.some(p => p.id === part) && IDS.includes(level as LevelId) ? make[part as PartId](level as LevelId).map((step, i) => ({ key: `${id}:${i}`, step })) : []; };
export const allAsked = () => PARTS.flatMap(p => IDS.flatMap(l => askedFor(`${p.id}-${l}`)));
/** 0 to 90. About two thirds right clears a level. */
export const CLEAR = 60;
export type Best = Record<string, number>;
export const cleared = (best: Best, part: string, level: LevelId) => (best[`${part}-${level}`] ?? 0) >= CLEAR;

/** Questions that went wrong: the day they come back, and how often they were right since then. */
export type Memory = Record<string, { on: string; n: number }>;
const GAPS = [1, 3, 7];
const later = (day: string, add: number) => new Date(Date.parse(`${day}T12:00:00Z`) + add * 864e5).toISOString().slice(0, 10);
/** Wrong: back tomorrow. Right on its day: back after 3, then 7 days, then it has gone. Right before its day changes nothing. */
export function remember(m: Memory, key: string, right: boolean, today: string): Memory {
  const was = m[key];
  if (!right) return { ...m, [key]: { on: later(today, GAPS[0]), n: 0 } };
  if (!was || was.on > today) return m;
  if (was.n + 1 < GAPS.length) return { ...m, [key]: { on: later(today, GAPS[was.n + 1]), n: was.n + 1 } };
  const { [key]: _, ...rest } = m; return rest;
}
export const ready = (m: Memory, today: string): Ask[] => allAsked().filter(a => m[a.key] && m[a.key].on <= today).map(({ key, step }) => ({ key, step: step.k === 'play' ? { k: 'play', item: step.item } : step }));

/** Daily 10: short questions only, from the level the student is on. The three parts with most mistakes come more often. */
export function daily(best: Best, m: Memory): Ask[] {
  const parts: PartId[] = ['words', 'sounds', 'ears', 'writing', 'reading'], misses = (p: string) => Object.keys(m).filter(k => k.startsWith(p + '-')).length;
  const order = [...parts].sort((a, b) => misses(b) - misses(a)), used: string[] = [];
  return [...order, ...order.slice(0, 3), ...order.slice(0, 2)].map(p => {
    const level = IDS.find(l => !cleared(best, p, l)) ?? 'hell', pool = askedFor(`${p}-${level}`).filter(a => !['say', 'side', 'write'].includes(a.step.k) && !used.includes(a.key)), old = pool.filter(a => m[a.key]);
    const list = old.length ? old : pool, { key, step } = list[Math.floor(Math.random() * list.length)]; used.push(key);
    return { key, step: step.k === 'play' ? { k: 'play' as const, item: step.item } : step };
  });
}

const bare = (s: string) => s.toLowerCase().replace(/[’']/g, '').match(/[a-z0-9]+/g) ?? [];
function letters(a: string, b: string): number { // how many letters are different
  let row = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) { const next = [i]; for (let j = 1; j <= b.length; j++) next[j] = Math.min(row[j] + 1, next[j - 1] + 1, row[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); row = next; }
  return row[b.length];
}
const ending = (a: string, b: string) => { const [short, long] = a.length < b.length ? [a, b] : [b, a]; return ['s', 'es', 'd', 'ed'].some(e => short + e === long) || (short.endsWith('y') && [`${short.slice(0, -1)}ies`, `${short.slice(0, -1)}ied`].includes(long)); };
export interface Heard { word: string; typed?: string; slip?: 'ending' | 'spelling' | 'wrong word' | 'missing' | 'extra' }
/** Compares a typed sentence with the one that was heard, word by word. */
export function compare(text: string, typed: string): Heard[] {
  const show = text.replace(/[.,?!]/g, '').split(' '), a = show.map(w => bare(w).join('')), b = bare(typed), L = Array.from({ length: a.length + 1 }, () => new Array<number>(b.length + 1).fill(0));
  for (let i = a.length - 1; i >= 0; i--) for (let j = b.length - 1; j >= 0; j--) L[i][j] = a[i] === b[j] ? L[i + 1][j + 1] + 1 : Math.max(L[i + 1][j], L[i][j + 1]);
  const out: Heard[] = []; let i = 0, j = 0;
  while (i < a.length || j < b.length) {
    if (i < a.length && j < b.length && a[i] === b[j]) { out.push({ word: show[i] }); i++; j++; continue; }
    const lost: number[] = [], more: string[] = []; // everything up to the next word that is the same in both
    while ((i < a.length || j < b.length) && !(i < a.length && j < b.length && a[i] === b[j])) { if (i < a.length && (j >= b.length || L[i + 1][j] >= L[i][j + 1])) lost.push(i++); else more.push(b[j++]); }
    for (const n of lost) { const at = more.findIndex(w => ending(a[n], w) || letters(a[n], w) <= Math.max(1, Math.floor(a[n].length / 3))), w = at >= 0 ? more.splice(at, 1)[0] : undefined; out.push(w ? { word: show[n], typed: w, slip: ending(a[n], w) ? 'ending' : 'spelling' } : { word: show[n], slip: 'missing' }); }
    for (const w of more) { const gap = out.slice(-lost.length || out.length).find(h => h.slip === 'missing'); if (gap) { gap.slip = 'wrong word'; gap.typed = w; } else out.push({ word: '', typed: w, slip: 'extra' }); }
  }
  return out;
}
/** One slip is fine in a sentence of nine words or more. */
export const heardWell = (list: Heard[]) => list.filter(h => h.slip).length <= (list.length > 8 ? 1 : 0);

/** Loudness, measured every `step` seconds -> how long the student spoke, and the stops longer than a second. `at`: how much of the speech came before the stop, 0 to 1. */
export function stops(loud: number[], step: number): { spoke: number; long: { secs: number; at: number }[] } {
  const top = [...loud].sort((a, b) => b - a)[Math.floor(loud.length * 0.05)] ?? 0, limit = Math.max(0.008, top * 0.12), on = loud.map(v => v > limit), first = on.indexOf(true), last = on.lastIndexOf(true), all = on.filter(Boolean).length, long: { secs: number; at: number }[] = [];
  if (first < 0) return { spoke: 0, long };
  let quiet = 0, said = 0; for (let i = first; i <= last; i++) { if (!on[i]) { quiet++; continue; } if (quiet * step > 1) long.push({ secs: Math.round(quiet * step * 10) / 10, at: said / all }); quiet = 0; said++; }
  return { spoke: all * step, long };
}

const LINKS = /\b(because|so|however|therefore|although|for example|for instance|as a result|also|first|second|in addition|in conclusion|in short|to sum up|while|but)\b/i;
export const countWords = (s: string) => (s.trim().match(/\S+/g) ?? []).length;
/** What can be checked without AI. */
export function checklist(text: string, t: Topic): { name: string; ok: boolean }[] {
  const n = countWords(text), p = text.split(/\n+/).filter(x => countWords(x) > 4).length;
  return [
    { name: `${t.words[0]} to ${t.words[1]} words. You have ${n}.`, ok: n >= t.words[0] && n <= t.words[1] },
    { name: t.paragraphs > 1 ? `${t.paragraphs} paragraphs or more. You have ${p}.` : 'One paragraph or more.', ok: p >= t.paragraphs },
    { name: 'A linking word, such as “because” or “however”.', ok: LINKS.test(text) },
    { name: 'The last sentence ends with a full stop.', ok: /[.!?]["”']?\s*$/.test(text) },
  ];
}
/** Words a minute after an answer: 10 faster when it was right, 10 slower when it was wrong. */
export const speedAfter = (wpm: number, right: boolean) => Math.min(350, Math.max(90, wpm + (right ? 10 : -10)));
/** Every recording: the file name and what the voice says. */
export const clips = () => IDS.flatMap(v => [
  ...WORDS[v].map((w, i) => { const [word, , text] = w.split('|'); return { id: `words-${v}-${i + 1}`, text: `${word === 'increase' ? 'To increase' /* alone, the voice says the noun */ : word[0].toUpperCase() + word.slice(1)}. ${text.replace('{}', word)}` }; }),
  ...[...EAR[v].map(e => e.split('/')[0]), ...STRESS[v].map(s => s.replace(/[-*]/g, ''))].map((w, i) => ({ id: `sounds-${v}-${i + 1}`, text: `The word is ${w}.` })), { id: `sounds-${v}-10`, text: SAY[v] },
  ...FLOW[v].map((t, i) => ({ id: `flow-${v}-${i + 1}`, text: t.replaceAll(' / ', ' ') })), ...DICTATION[v].map((text, i) => ({ id: `ears-${v}-${i + 1}`, text })), ...TALKS[v].map(([text], i) => ({ id: `notes-${v}-${i + 1}`, text })),
]);
