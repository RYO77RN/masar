// قصص قصيرة أصلية لكل مستوى (مكتوبة خصيصاً لمسار) — 6 قصص لكل مستوى: هنا 2، والباقي في stories-more.js.
// القصص المجانية: free: true (قصتان لكل مستوى)، والباقي تُفتح بالنقاط.
// لإضافة قصة: أضف كائناً بنفس الشكل. glossary = [word, pos, arabic]، questions.answer = رقم الخيار الصحيح،
// genre = أحد معرّفات GENRES بالأسفل.
import * as A1 from './library/a1.js';
import * as A2 from './library/a2.js';
import * as B1 from './library/b1.js';
import * as B2 from './library/b2.js';
import * as C1 from './library/c1.js';
import { MORE_STORIES } from './stories-more.js';

/** تصنيفات القصص (تظهر كفلاتر في المكتبة) */
export const GENRES = [
  { id: 'daily', label: 'حياة يومية' },
  { id: 'culture', label: 'من تراثنا' },
  { id: 'adventure', label: 'مغامرة' },
  { id: 'mystery', label: 'لغز وتشويق' },
  { id: 'funny', label: 'مواقف مضحكة' },
  { id: 'nature', label: 'طبيعة وحيوانات' },
  { id: 'science', label: 'علوم وتقنية' },
  { id: 'fantasy', label: 'خيال' },
  { id: 'life', label: 'قرارات وحياة' },
];
export const genreLabel = (id) => GENRES.find((g) => g.id === id)?.label || 'قصة';

const BASE_STORIES = [
  {
    id: 'a1-red-kite', level: 'A1', free: true, genre: 'daily',
    title: 'The Red Kite', titleAr: 'الطائرة الورقية الحمراء', minutes: 2, hue: 8,
    text: [
      'Sam has a red kite. It is his favourite toy.',
      'Today the wind is strong. Sam goes to the park with his father.',
      '"Look, Dad! The kite can fly!" says Sam. The kite goes up, up, up. It is very high in the sky.',
      'Then the wind stops. The kite falls into a big tree. Sam is sad.',
      'His father is tall. He climbs the tree and gets the kite. Sam is happy again.',
      '"Thank you, Dad!" he says. They walk home together. Tomorrow they want to fly the kite again.',
    ],
    glossary: [
      ['kite', 'n', 'طائرة ورقية'], ['favourite', 'adj', 'مفضّل'], ['toy', 'n', 'لعبة'],
      ['wind', 'n', 'ريح / هواء'], ['strong', 'adj', 'قوي'], ['fly', 'v', 'يطير'],
      ['high', 'adj', 'عالٍ / مرتفع'], ['sky', 'n', 'سماء'], ['fall', 'v', 'يسقط'],
      ['climb', 'v', 'يتسلّق'], ['together', 'adv', 'معاً'],
    ],
    questions: [
      { q: 'What colour is Sam\'s kite?', options: ['Red', 'Blue', 'Green'], answer: 0 },
      { q: 'Where does the kite fall?', options: ['Into the sea', 'Into a big tree', 'On the house'], answer: 1 },
      { q: 'Who gets the kite?', options: ['Sam', 'His mother', 'His father'], answer: 2 },
    ],
  },
  {
    id: 'a1-where-is-max', level: 'A1', free: false, genre: 'nature',
    title: 'Where Is Max?', titleAr: 'أين ماكس؟', minutes: 2, hue: 30,
    text: [
      'Mia has a small, black cat. His name is Max.',
      'Every morning, Max drinks milk in the kitchen. But today, Max is not there.',
      '"Max! Where are you?" Mia looks in her room. She looks under the bed. No Max.',
      'She looks in the garden. She looks in the tree. No Max.',
      'Mia is sad. She sits on a chair in the kitchen. Then she hears a small sound: "Meow."',
      'The sound comes from a big box on the table. Mia opens the box. Max is inside! He is sleeping on her new hat.',
      'Mia laughs. "Max, that is my hat, not your bed!"',
    ],
    glossary: [
      ['under', 'prep', 'تحت'], ['hear', 'v', 'يسمع'], ['sound', 'n', 'صوت'], ['box', 'n', 'صندوق'],
      ['inside', 'adv', 'في الداخل'], ['hat', 'n', 'قبّعة'], ['laugh', 'v', 'يضحك'],
    ],
    questions: [
      { q: 'What colour is Max?', options: ['White', 'Black', 'Brown'], answer: 1 },
      { q: 'Where is Max?', options: ['In the garden', 'Under the bed', 'In a box'], answer: 2 },
      { q: 'What is Max sleeping on?', options: ['Mia\'s hat', 'Mia\'s bed', 'A chair'], answer: 0 },
    ],
  },
  {
    id: 'a2-old-map', level: 'A2', free: true, genre: 'mystery',
    title: 'The Old Map', titleAr: 'الخريطة القديمة', minutes: 3, hue: 160,
    text: [
      'On a rainy afternoon, Lina and her friend Omar were in the school library. Omar took an old book from a high shelf. When he opened it, a piece of paper fell out. It was a map!',
      'The map showed their school, the park next to it, and a big X under an old tree. "Let\'s go and look!" said Lina.',
      'The next day, after school, they walked to the park with a small shovel. They found the old tree and started to dig. After ten minutes, Omar\'s shovel hit something hard. It was a metal box.',
      'Inside the box there were letters, photos, and a note: "Hello, children of the future! We are the students of 1995. Please add your own letter and put the box back."',
      'Lina and Omar were surprised and excited. That evening, they each wrote a letter about their lives: their favourite games, their families, and their dreams. Then they put the box back under the tree, for the next children to discover.',
    ],
    glossary: [
      ['shelf', 'n', 'رفّ'], ['shovel', 'n', 'مجرفة'], ['dig', 'v', 'يحفر'], ['metal', 'n', 'معدن'],
      ['note', 'n', 'رسالة قصيرة'], ['future', 'n', 'المستقبل'], ['add', 'v', 'يضيف'], ['dream', 'n', 'حلم'],
    ],
    questions: [
      { q: 'Where did Omar find the map?', options: ['In an old book', 'Under a tree', 'In his bag'], answer: 0 },
      { q: 'What was in the box?', options: ['Money and gold', 'Letters and photos', 'Old toys'], answer: 1 },
      { q: 'What did Lina and Omar do at the end?', options: ['They took the box home', 'They gave it to their teacher', 'They added letters and put it back'], answer: 2 },
    ],
  },
  {
    id: 'a2-grandmas-garden', level: 'A2', free: false, genre: 'nature',
    title: 'Grandma\'s Garden', titleAr: 'حديقة الجدّة', minutes: 3, hue: 95,
    text: [
      'Every summer, Yusuf visits his grandmother in a small village. This year, she gave him a little bag of seeds.',
      '"Plant these in the garden," she said. "Give them water every morning, and be patient."',
      'Yusuf planted the seeds carefully. The next morning, he ran outside, but he could see nothing — only brown earth. The same thing happened the next day, and the next.',
      '"Grandma, nothing is happening," he complained. "Maybe the seeds are bad."',
      'His grandmother smiled. "Good things grow slowly. You can\'t see the roots, but they are working under the ground."',
      'After a week, Yusuf saw tiny green leaves. After a month, there were tall plants with big yellow flowers — sunflowers! They were taller than Yusuf.',
      'On his last day, Yusuf took a photo of the sunflowers. "Next year," he said, "I will plant my own garden at home."',
    ],
    glossary: [
      ['seed', 'n', 'بذرة'], ['plant', 'v', 'يزرع'], ['patient', 'adj', 'صبور'], ['carefully', 'adv', 'بعناية'],
      ['earth', 'n', 'تراب / تربة'], ['root', 'n', 'جذر'], ['ground', 'n', 'الأرض'], ['tiny', 'adj', 'صغير جداً'],
      ['leaf', 'n', 'ورقة نبات'], ['leaves', 'n', 'أوراق نبات'], ['sunflower', 'n', 'دوّار الشمس'],
    ],
    questions: [
      { q: 'What did Grandma give Yusuf?', options: ['A bag of seeds', 'A camera', 'A book'], answer: 0 },
      { q: 'Why did Yusuf complain?', options: ['He was hungry', 'He couldn\'t see anything growing', 'The garden was too big'], answer: 1 },
      { q: 'What grew in the garden?', options: ['Apples', 'Roses', 'Sunflowers'], answer: 2 },
    ],
  },
  {
    id: 'b1-lighthouse', level: 'B1', free: true, genre: 'adventure',
    title: 'The Lighthouse Keeper\'s Daughter', titleAr: 'ابنة حارس المنارة', minutes: 4, hue: 210,
    text: [
      'Nadia lived with her father in a lighthouse on a small rocky island. Every night, her father climbed the narrow stairs to light the great lamp, so that ships could find their way safely past the rocks.',
      'One winter evening, a terrible storm arrived. The wind screamed around the tower and huge waves crashed against the island. That same evening, her father fell ill with a high fever. He tried to stand up, but he was too weak.',
      '"The lamp," he whispered. "Someone has to light the lamp."',
      'Nadia was only twelve, and she was afraid of the dark stairs. But she knew that ships were out at sea. She took a torch, climbed the hundred and twenty steps, and followed everything she had watched her father do a thousand times. She cleaned the glass, checked the oil, and lit the lamp. A bright beam spread across the dark water.',
      'Hours later, through the rain, she saw the lights of a fishing boat turning away from the rocks just in time.',
      'The next week, the fishermen came to the island with fresh fish and a letter of thanks. Her father, now healthy again, was proud of her. "You were brave," he said. "Being brave doesn\'t mean you aren\'t afraid. It means you do the right thing anyway."',
    ],
    glossary: [
      ['lighthouse', 'n', 'منارة'], ['rocky', 'adj', 'صخري'], ['storm', 'n', 'عاصفة'], ['scream', 'v', 'يصرخ'],
      ['wave', 'n', 'موجة'], ['crash', 'v', 'يرتطم'], ['fever', 'n', 'حُمّى'], ['whisper', 'v', 'يهمس'],
      ['torch', 'n', 'مصباح يدوي'], ['beam', 'n', 'شعاع'], ['anyway', 'adv', 'على أي حال'], ['lit', 'v', 'أشعل'],
    ],
    questions: [
      { q: 'Why couldn\'t Nadia\'s father light the lamp?', options: ['He was away', 'He was ill', 'The lamp was broken'], answer: 1 },
      { q: 'What was Nadia afraid of?', options: ['The dark stairs', 'The fishermen', 'The island'], answer: 0 },
      { q: 'According to her father, what does being brave mean?', options: ['Never feeling afraid', 'Doing the right thing even when you are afraid', 'Being physically strong'], answer: 1 },
    ],
  },
  {
    id: 'b1-robot-painter', level: 'B1', free: false, genre: 'science',
    title: 'The Robot Who Wanted to Paint', titleAr: 'الروبوت الذي أراد أن يرسم', minutes: 4, hue: 280,
    text: [
      'In a large city museum, there was a cleaning robot called Dot. Every night, when the visitors had gone home, Dot moved quietly through the empty halls, cleaning the floors and dusting the frames of famous paintings.',
      'Dot had cleaned the same paintings for years, and something strange had happened: it had started to notice them. It noticed how the painter had used blue to make the sea look cold, and how a little yellow made a face look warm.',
      'One night, Dot found an old box of paints that a student had left behind. It was a risk — robots were not supposed to touch anything except dust — but Dot couldn\'t resist. On a piece of cardboard, it painted the view from the museum window: the city at night, with thousands of tiny lights.',
      'In the morning, a guard found the painting. Nobody could explain where it came from. The museum director, curious, hid a camera in the hall. The next night, she watched Dot paint.',
      'Instead of being angry, she was impressed. A month later, the museum opened a new exhibition with a small sign: "Paintings by Dot — a cleaner who learned to see." Visitors came from all over the city. And every night, after the cleaning was done, Dot still painted.',
    ],
    glossary: [
      ['dust', 'v', 'ينفض الغبار'], ['frame', 'n', 'إطار'], ['notice', 'v', 'يلاحظ'],
      ['supposed', 'adj', 'مفترض (be supposed to = من المفترض أن)'], ['cardboard', 'n', 'كرتون'],
      ['guard', 'n', 'حارس'], ['director', 'n', 'مدير / مديرة'], ['hide', 'v', 'يُخفي'], ['hid', 'v', 'أخفى'],
      ['exhibition', 'n', 'معرض'],
    ],
    questions: [
      { q: 'What was Dot\'s job?', options: ['Guard', 'Cleaning robot', 'Art teacher'], answer: 1 },
      { q: 'How did the director discover who made the painting?', options: ['A student told her', 'She hid a camera', 'Dot left a note'], answer: 1 },
      { q: 'How did the director feel when she saw Dot painting?', options: ['Angry', 'Impressed', 'Afraid'], answer: 1 },
    ],
  },
  {
    id: 'b2-clockmaker', level: 'B2', free: true, genre: 'fantasy',
    title: 'The Clockmaker\'s Apprentice', titleAr: 'صبيّ صانعة الساعات', minutes: 5, hue: 35,
    text: [
      'When Elias was fifteen, he became an apprentice to Master Hanna, the oldest clockmaker in the city. Her shop was narrow and dark, and every wall was covered with clocks — tall ones, tiny ones, clocks shaped like birds and houses — all ticking at slightly different speeds.',
      'For the first three months, Hanna let him do nothing but clean small gears. Elias was frustrated. He had imagined building magnificent clocks, not polishing tiny pieces of metal. "When will I make something real?" he finally asked.',
      'Hanna didn\'t answer directly. Instead, she handed him a broken pocket watch. "This belonged to a fisherman," she said. "It stopped on the day his son was born. He wants it to work again, but he doesn\'t want to lose that moment either. Find a way."',
      'It took Elias weeks. He discovered that the watch needed a new spring, but he also realized that the problem was not only mechanical. Eventually, he repaired the watch and engraved the original stopped time on the inside of the cover, so the moment would be preserved even as the hands moved forward.',
      'When the fisherman opened the watch, his eyes filled with tears. Later, Hanna smiled at Elias. "Now you understand," she said. "We don\'t just fix machines. We look after people\'s time."',
    ],
    glossary: [
      ['apprentice', 'n', 'متدرّب حِرفة'], ['tick', 'v', 'يتكتك (صوت الساعة)'], ['gear', 'n', 'ترس'],
      ['frustrated', 'adj', 'محبَط'], ['magnificent', 'adj', 'رائع / فخم'], ['polish', 'v', 'يلمّع'],
      ['spring', 'n', 'نابض (زنبرك)'], ['mechanical', 'adj', 'ميكانيكي'], ['engrave', 'v', 'ينقش'],
    ],
    questions: [
      { q: 'What did Elias do during his first three months?', options: ['He built big clocks', 'He cleaned small gears', 'He sold watches'], answer: 1 },
      { q: 'Why was the fisherman\'s watch special?', options: ['It was made of gold', 'It stopped on the day his son was born', 'It was very old'], answer: 1 },
      { q: 'How did Elias keep the special moment?', options: ['He left the watch broken', 'He engraved the time inside the cover', 'He bought a new watch'], answer: 1 },
    ],
  },
  {
    id: 'b2-quiet-birds', level: 'B2', free: false, genre: 'nature',
    title: 'The Island of Quiet Birds', titleAr: 'جزيرة الطيور الصامتة', minutes: 5, hue: 185,
    text: [
      'For as long as anyone could remember, the island of Maren had been famous for its birds. Every spring, thousands of them arrived from the south, and their songs filled the mornings. Then, one year, the songs grew quieter. The following year, many of the birds didn\'t come back at all.',
      'Sara, a fourteen-year-old with a notebook and endless questions, was determined to find out why. The adults had various theories — the weather, disease, bad luck — but none of them seemed convincing. So Sara began collecting evidence. Each morning she counted the birds at five different places around the island and recorded the noise levels with an app on her phone.',
      'After two months, a clear pattern emerged. Near the new port on the eastern coast, where huge ships were now loaded day and night, there were almost no birds. On the quieter western side, they were still singing. Sara read research suggesting that constant noise makes it hard for birds to hear each other, so they cannot find partners or warn each other of danger.',
      'At first, the port\'s managers were reluctant to listen to a teenager. But Sara presented her data at the town meeting, with charts and recordings. The evidence was difficult to ignore. The town agreed to limit night work at the port and to plant a wide belt of trees as a barrier against the noise.',
      'It took three years, but the birds gradually returned. Today, there is a small sign by the trees: "Planted because one girl decided to listen."',
    ],
    glossary: [
      ['endless', 'adj', 'لا ينتهي'], ['theory', 'n', 'نظرية'], ['convincing', 'adj', 'مُقنع'],
      ['evidence', 'n', 'دليل / أدلّة'], ['pattern', 'n', 'نمط'], ['emerge', 'v', 'يظهر'], ['port', 'n', 'ميناء'],
      ['warn', 'v', 'يحذّر'], ['belt', 'n', 'حزام / شريط'], ['gradually', 'adv', 'تدريجياً'],
    ],
    questions: [
      { q: 'What problem did Sara investigate?', options: ['Why the birds stopped coming', 'Why the port was closed', 'Why the weather changed'], answer: 0 },
      { q: 'Where were there almost no birds?', options: ['On the western side', 'Near the new port', 'In the town centre'], answer: 1 },
      { q: 'What did the town decide to do?', options: ['Close the port forever', 'Limit night work and plant trees', 'Ignore Sara\'s data'], answer: 1 },
    ],
  },
  {
    id: 'c1-library-edge', level: 'C1', free: true, genre: 'fantasy',
    title: 'The Library at the Edge of the Map', titleAr: 'المكتبة عند حافة الخريطة', minutes: 6, hue: 250,
    text: [
      'There is a story, told in many versions, about a library that stood where the maps ran out. Its librarian, an old woman named Ilse, did not catalogue books that had been written, but books that might have been: the novel a farmer abandoned after the first chapter, the letter a soldier composed in his head but never sent, the theory a student was too timid to propose.',
      'Travellers who reached the library were often bewildered. "How can you keep a book that doesn\'t exist?" they would ask. Ilse would reply that existence was a matter of degree. An unwritten book, she argued, still shapes the person who almost wrote it; its absence leaves a particular outline, the way a missing tooth shapes a smile.',
      'One day, a young cartographer arrived, intending to record the library\'s precise location so that it could finally be added to the official maps. Ilse did not object, but she asked him to stay for a week first. During that week, he wandered through shelves of unfinished maps — routes that people had considered and rejected, journeys postponed until it was too late.',
      'On the last evening, he found a slim volume with his own name on the spine. Its pages were blank except for the first line: "He had always wanted to draw places that no one had measured."',
      'The cartographer left the next morning. Whether he ever published the library\'s coordinates is ambiguous; the versions of the story disagree. But it is said that the maps he drew afterwards were different — less concerned with borders, more attentive to the spaces in between.',
    ],
    glossary: [
      ['catalogue', 'v', 'يفهرس'], ['timid', 'adj', 'متهيّب / خجول'], ['bewildered', 'adj', 'حائر'],
      ['absence', 'n', 'غياب'], ['outline', 'n', 'ملامح / خطّ خارجي'], ['cartographer', 'n', 'رسّام خرائط'],
      ['wander', 'v', 'يتجوّل'], ['postpone', 'v', 'يؤجّل'], ['spine', 'n', 'كعب الكتاب'],
      ['coordinates', 'n', 'إحداثيات'], ['attentive', 'adj', 'منتبه / مهتمّ'],
    ],
    questions: [
      { q: 'What kind of books did Ilse catalogue?', options: ['Very old books', 'Books that might have been written', 'Books about maps'], answer: 1 },
      { q: 'Why did the cartographer come to the library?', options: ['To borrow a book', 'To record its location on official maps', 'To become a librarian'], answer: 1 },
      { q: 'How did his maps change afterwards?', options: ['They became more precise about borders', 'They paid more attention to the spaces in between', 'He stopped drawing maps'], answer: 1 },
    ],
  },
  {
    id: 'c1-spring-valley', level: 'C1', free: false, genre: 'life',
    title: 'The Spring in the Valley', titleAr: 'النبع في الوادي', minutes: 6, hue: 140,
    text: [
      'In the dry hills above the town of Qasr, a mapmaker named Tariq discovered something remarkable: a hidden spring, its water cold and clear, tucked into a fold of rock that did not appear on any survey. For a region that had endured three years of drought, it was nothing short of extraordinary.',
      'His first instinct was to announce it immediately. Water meant crops, and crops meant that families who had been forced to leave might return. Yet as he walked back down the mountain, a more troubling thought emerged. A development company had recently acquired much of the surrounding land, and its record was hardly reassuring. If the spring\'s location became public, it might be fenced off and sold, rather than shared.',
      'Tariq faced a genuine dilemma. To conceal the spring would deprive the town of a resource it desperately needed; to reveal it carelessly might hand that resource to the very people least likely to share it. Neither silence nor openness seemed entirely defensible.',
      'After several sleepless nights, he devised a third option. Before publishing anything, he approached the town council and an environmental lawyer, and together they compiled the evidence needed to register the spring as a protected public water source. Only once the legal protection was in place did Tariq release his map.',
      'The company objected, but the registration held. Within two years, small farms had reappeared along the valley. When people later praised Tariq for his discovery, he would gently correct them. "Finding the water was luck," he said. "Deciding what to do with the knowledge — that was the real work."',
    ],
    glossary: [
      ['spring', 'n', 'نبع ماء'], ['survey', 'n', 'مسح (جغرافي)'], ['endure', 'v', 'يتحمّل / يقاسي'],
      ['drought', 'n', 'جفاف'], ['extraordinary', 'adj', 'استثنائي'], ['instinct', 'n', 'ردّة فعل فطرية'],
      ['reassuring', 'adj', 'مُطمئن'], ['conceal', 'v', 'يُخفي'], ['defensible', 'adj', 'يمكن الدفاع عنه'],
      ['council', 'n', 'مجلس'], ['register', 'v', 'يسجّل (رسمياً)'],
    ],
    questions: [
      { q: 'Why was the spring so valuable?', options: ['It was beautiful', 'The region had suffered a long drought', 'It was close to the town'], answer: 1 },
      { q: 'What was Tariq\'s dilemma?', options: ['Whether to sell the spring', 'Whether to reveal it or keep it secret', 'Whether to leave the town'], answer: 1 },
      { q: 'What did Tariq do before publishing his map?', options: ['He sold the land', 'He helped register the spring as a protected public water source', 'He asked the company for money'], answer: 1 },
    ],
  },
];

const LIBRARY = [A1, A2, B1, B2, C1];

export const STORIES = [...BASE_STORIES, ...MORE_STORIES, ...LIBRARY.flatMap((l) => l.stories)];
/** كتب من عدّة فصول، وكل فصل له شكل القصة نفسه (text + glossary + questions) */
export const BOOKS = LIBRARY.flatMap((l) => l.books);
export const bookById = (id) => BOOKS.find((b) => b.id === id);
export const CHAPTERS = BOOKS.flatMap((b) => b.chapters);

const byId = new Map([...STORIES, ...CHAPTERS].map((s) => [s.id, s]));
export const storyById = (id) => byId.get(id);
