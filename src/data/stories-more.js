// قصص إضافية (أصلية، مكتوبة لمسار) — 4 قصص لكل مستوى بتصنيفات متنوعة، منها قصص من تراث الخليج.
// نفس شكل STORIES في stories.js، مع genre (التصنيف). القصة الأولى من كل مستوى هنا مجانية.

export const MORE_STORIES = [
  // ——————————————— A1 ———————————————
  {
    id: 'a1-little-falcon', level: 'A1', free: true, genre: 'culture',
    title: "Grandpa's Falcon", titleAr: 'صقر جدّي', minutes: 2, hue: 40,
    text: [
      `Hamad lives in Abu Dhabi with his family. His grandfather has a falcon. Her name is Noor.`,
      `Noor is brown and white. She has big yellow eyes. She is very fast.`,
      `Every Friday, Hamad and his grandfather go to the desert. Grandpa puts a small hat on Noor's head. "The hat helps her to stay calm," he says.`,
      `In the desert, Grandpa takes the hat off. Noor looks at the sky. Then she flies up, very high.`,
      `"Where is she?" asks Hamad. "Wait," says Grandpa. He holds up his arm and calls her name.`,
      `A minute later, Noor comes back. She lands on Grandpa's arm. Hamad smiles. "One day, I want a falcon too," he says.`,
    ],
    glossary: [
      ['falcon', 'n', 'صقر'], ['desert', 'n', 'صحراء'], ['calm', 'adj', 'هادئ'], ['fast', 'adj', 'سريع'],
      ['wait', 'v', 'ينتظر'], ['arm', 'n', 'ذراع'], ['land', 'v', 'يهبط'], ['smile', 'v', 'يبتسم'],
    ],
    questions: [
      { q: "What is the falcon's name?", options: ['Noor', 'Hamad', 'Grandpa'], answer: 0 },
      { q: 'When do they go to the desert?', options: ['Every Monday', 'Every Friday', 'Every evening'], answer: 1 },
      { q: 'Why does Noor wear a small hat?', options: ['Because it is cold', 'To look nice', 'To stay calm'], answer: 2 },
    ],
  },
  {
    id: 'a1-birthday-breakfast', level: 'A1', free: false, genre: 'daily',
    title: 'Breakfast for Mum', titleAr: 'فطور لماما', minutes: 2, hue: 340,
    text: [
      `Today is Mum's birthday. Sara and her little brother Ali want to make breakfast for her.`,
      `They get up early. Mum is still asleep. They go into the kitchen very quietly.`,
      `Sara makes tea. Ali puts bread, cheese and eggs on a big plate. Then he opens the honey. Oh no! The honey falls on the floor.`,
      `The floor is very sticky. Sara and Ali clean it with a towel. They laugh, but very quietly.`,
      `At eight o'clock, they carry the breakfast to Mum's room. "Happy birthday, Mum!" they say.`,
      `Mum is very happy. She looks at the tea, the eggs, and Ali's sticky hands. "Thank you, my dears," she says. "This is the best breakfast!"`,
    ],
    glossary: [
      ['birthday', 'n', 'عيد ميلاد'], ['early', 'adv', 'مبكراً'], ['asleep', 'adj', 'نائم'], ['quietly', 'adv', 'بهدوء'],
      ['honey', 'n', 'عسل'], ['floor', 'n', 'أرضية'], ['sticky', 'adj', 'لزج / دبق'], ['towel', 'n', 'منشفة'], ['carry', 'v', 'يحمل'],
    ],
    questions: [
      { q: 'Whose birthday is it?', options: ["Sara's", "Mum's", "Ali's"], answer: 1 },
      { q: 'What falls on the floor?', options: ['The tea', 'The eggs', 'The honey'], answer: 2 },
      { q: 'How does Mum feel?', options: ['Happy', 'Angry', 'Tired'], answer: 0 },
    ],
  },
  {
    id: 'a1-lost-at-the-mall', level: 'A1', free: false, genre: 'adventure',
    title: 'Lost at the Mall', titleAr: 'تاه في المول', minutes: 2, hue: 200,
    text: [
      `Yousef is six years old. On Saturday, he goes to a big shopping mall with his mother.`,
      `The mall is very busy. There are many shops, many lights and many people.`,
      `Yousef sees a toy shop. In the window, there is a red car. He stops and looks at it. When he turns around, his mother is not there.`,
      `Yousef is scared. He wants to cry. Then he remembers his mother's words: "If you are lost, find a man or a woman in a uniform."`,
      `He sees a woman in a blue uniform. "Excuse me, I can't find my mum," he says. The woman smiles. "What is your name?" she asks.`,
      `She speaks into her radio. Five minutes later, his mother runs to him and gives him a big hug. "Never stop without me again!" she says. Yousef nods. He doesn't want the red car now. He only wants his mum's hand.`,
    ],
    glossary: [
      ['mall', 'n', 'مركز تسوّق (مول)'], ['busy', 'adj', 'مزدحم'], ['window', 'n', 'واجهة / نافذة'], ['scared', 'adj', 'خائف'],
      ['cry', 'v', 'يبكي'], ['lost', 'adj', 'تائه'], ['uniform', 'n', 'زيّ رسمي'], ['hug', 'n', 'حضن / ضمّة'], ['nod', 'v', 'يومئ برأسه'],
    ],
    questions: [
      { q: 'What does Yousef see in the toy shop window?', options: ['A red car', 'A big ball', 'A blue bike'], answer: 0 },
      { q: 'Who helps Yousef?', options: ['A shop owner', 'A woman in a uniform', 'His father'], answer: 1 },
      { q: 'What does Yousef want at the end?', options: ['The red car', 'An ice cream', "His mum's hand"], answer: 2 },
    ],
  },
  {
    id: 'a1-the-wrong-bag', level: 'A1', free: false, genre: 'funny',
    title: 'The Wrong Bag', titleAr: 'الحقيبة الغلط', minutes: 2, hue: 120,
    text: [
      `Every morning, Mr Khalid takes two bags: his work bag and his son's school bag. He drives his son Faisal to school and then goes to his office.`,
      `Today they are late. Mr Khalid runs to the car with the bags. He gives one bag to Faisal at the school gate.`,
      `At ten o'clock, Mr Khalid has a meeting with his boss. He opens his bag and puts his hand inside. He takes out a pencil case, a maths book and a banana!`,
      `His boss looks at the banana. Then she looks at Mr Khalid. "Are you hungry?" she asks.`,
      `At the same time, in Faisal's class, the teacher says, "Please open your books." Faisal opens his bag. Inside, there is a laptop, a tie and a lot of papers.`,
      `In the evening, father and son laugh about it. "Tomorrow," says Faisal, "I carry my own bag!"`,
    ],
    glossary: [
      ['late', 'adj', 'متأخر'], ['gate', 'n', 'بوابة'], ['meeting', 'n', 'اجتماع'], ['boss', 'n', 'مدير / رئيس العمل'],
      ['pencil', 'n', 'قلم رصاص'], ['hungry', 'adj', 'جائع'], ['laptop', 'n', 'حاسوب محمول (لابتوب)'], ['tie', 'n', 'ربطة عنق'], ['own', 'adj', 'خاص بـ'],
    ],
    questions: [
      { q: 'Why do they run to the car?', options: ['They are late', 'It is raining', 'The car is new'], answer: 0 },
      { q: 'What does Mr Khalid find in his bag?', options: ['A laptop and a tie', 'A maths book and a banana', 'Papers and a phone'], answer: 1 },
      { q: 'What does Faisal want to do tomorrow?', options: ['Stay at home', 'Go by bus', 'Carry his own bag'], answer: 2 },
    ],
  },

  // ——————————————— A2 ———————————————
  {
    id: 'a2-desert-night', level: 'A2', free: true, genre: 'adventure',
    title: 'A Night in the Desert', titleAr: 'ليلة في الصحراء', minutes: 3, hue: 28,
    text: [
      `Last winter, Maryam's family went camping in the desert. They drove for three hours, far from the city, and put up their tent near a big sand dune.`,
      `In the evening, her father made a fire and her mother cooked rice and chicken. After dinner, they lay on a carpet and looked at the sky. Maryam had never seen so many stars. "In the city, the lights hide them," her mother explained.`,
      `The next morning, there was a problem. The car did not start. Her father tried again and again, but nothing happened. There was no phone signal, and the road was far away.`,
      `Maryam was worried, but her father stayed calm. "Your grandfather crossed this desert on a camel," he said. "We can walk to the road."`,
      `They packed water, dates and a hat for each person. They walked slowly and rested in the shade of the dunes. After two hours, they saw the road, and a kind truck driver stopped to help them. He had a cable for the car battery.`,
      `When they finally drove home, Maryam looked out of the window at the desert. It was beautiful, but it was also strong. "Next time," she said, "we will bring an extra battery!"`,
    ],
    glossary: [
      ['camping', 'n', 'التخييم (الكشتة)'], ['tent', 'n', 'خيمة'], ['dune', 'n', 'كثيب رملي'], ['fire', 'n', 'نار'],
      ['signal', 'n', 'إشارة (تغطية)'], ['worried', 'adj', 'قلق'], ['cross', 'v', 'يعبر'], ['shade', 'n', 'ظل'],
      ['truck', 'n', 'شاحنة'], ['cable', 'n', 'سلك / كيبل'], ['battery', 'n', 'بطارية'],
    ],
    questions: [
      { q: 'Why could Maryam see so many stars?', options: ['There were no city lights', 'She had a telescope', 'It was summer'], answer: 0 },
      { q: 'What was the problem in the morning?', options: ['They had no food', 'The car did not start', 'Her father was ill'], answer: 1 },
      { q: 'Who helped them on the road?', options: ['A police officer', 'Her grandfather', 'A truck driver'], answer: 2 },
      { q: 'What does Maryam want to bring next time?', options: ['More food', 'An extra battery', 'A camel'], answer: 1 },
    ],
  },
  {
    id: 'a2-new-neighbour', level: 'A2', free: false, genre: 'daily',
    title: 'The New Neighbour', titleAr: 'الجار الجديد', minutes: 3, hue: 175,
    text: [
      `In September, a new family moved into the house next to Ahmed's. They came from Brazil. Their son, Lucas, was eleven, the same age as Ahmed.`,
      `On the first day, Ahmed waved at Lucas from his garden. Lucas waved back and said something in Portuguese. Ahmed did not understand, and Lucas did not speak Arabic. Both boys knew only a little English.`,
      `For a week, they just smiled at each other. Then, one afternoon, Ahmed was playing football alone in the street. Lucas came out and stood near him. Ahmed kicked the ball to him.`,
      `Lucas was amazing! He could do tricks with his feet and his head. Ahmed laughed and clapped. "How?" he asked in English. Lucas showed him slowly, again and again.`,
      `After that, they played every day. They used English words, their hands and a lot of laughing. Ahmed taught Lucas some Arabic words, like "yalla" and "shukran", and Lucas taught him some Portuguese.`,
      `At the end of the year, Lucas could say a few sentences in Arabic, and Ahmed's English was much better. "Football is the best language," Ahmed told his mother.`,
    ],
    glossary: [
      ['neighbour', 'n', 'جار'], ['move', 'v', 'ينتقل'], ['wave', 'v', 'يلوّح'], ['understand', 'v', 'يفهم'],
      ['alone', 'adv', 'وحده'], ['kick', 'v', 'يركل'], ['amazing', 'adj', 'مذهل'], ['trick', 'n', 'حركة مهارية'],
      ['clap', 'v', 'يصفّق'], ['language', 'n', 'لغة'],
    ],
    questions: [
      { q: "Where did Lucas's family come from?", options: ['Spain', 'Brazil', 'Italy'], answer: 1 },
      { q: 'How did the boys become friends?', options: ['Playing football', 'At school', 'At a party'], answer: 0 },
      { q: 'What did Ahmed teach Lucas?', options: ['Football tricks', 'Portuguese', 'Some Arabic words'], answer: 2 },
    ],
  },
  {
    id: 'a2-talking-parrot', level: 'A2', free: false, genre: 'funny',
    title: 'The Parrot Who Talked Too Much', titleAr: 'الببغاء الثرثار', minutes: 3, hue: 95,
    text: [
      `Mr Saleh had a small shop that sold birds, fish and pet food. His favourite animal was an old green parrot called Captain. Captain could say more than fifty words.`,
      `Every morning, Captain said "Good morning!" to the customers, and they loved him. But Captain also listened to everything people said in the shop, and he remembered it.`,
      `One day, a rich woman came in. She wanted to buy an expensive fish tank. Mr Saleh smiled and said, "This is our best tank, madam. It is very strong."`,
      `Suddenly, Captain shouted, "It's broken! It's broken!" The woman looked at the tank, then at Mr Saleh. His face went red. Last week, he said those words when a small tank fell on the floor, but this was a different tank!`,
      `"He is only a bird," Mr Saleh said. "He doesn't understand." The woman laughed. "Maybe he is an honest bird," she said. She checked the tank carefully, and then she bought it.`,
      `That evening, Mr Saleh gave Captain some extra seeds. "Thank you for your help, I think," he said. "But please, learn some new words!"`,
    ],
    glossary: [
      ['parrot', 'n', 'ببغاء'], ['customer', 'n', 'زبون'], ['remember', 'v', 'يتذكّر'], ['expensive', 'adj', 'غالٍ'],
      ['tank', 'n', 'حوض (سمك)'], ['suddenly', 'adv', 'فجأة'], ['shout', 'v', 'يصرخ'], ['broken', 'adj', 'مكسور'],
      ['honest', 'adj', 'صادق'], ['check', 'v', 'يفحص'], ['seed', 'n', 'بذرة / حَب'],
    ],
    questions: [
      { q: 'What colour is Captain?', options: ['Green', 'Red', 'Blue'], answer: 0 },
      { q: 'What did Captain shout?', options: ['Good morning!', "It's broken!", 'Buy it!'], answer: 1 },
      { q: 'Did the woman buy the tank?', options: ['No, she left', 'No, it was broken', 'Yes, after she checked it'], answer: 2 },
    ],
  },
  {
    id: 'a2-missing-phone', level: 'A2', free: false, genre: 'mystery',
    title: 'The Missing Phone', titleAr: 'الجوال المفقود', minutes: 3, hue: 255,
    text: [
      `On Tuesday morning, Noura's new phone disappeared. She put it on the kitchen table before breakfast, and ten minutes later it was not there.`,
      `"Did anyone take my phone?" she asked. Her father was reading the newspaper. Her mother was making coffee. Her little brother, Bader, was eating cereal. Everyone said no.`,
      `Noura decided to be a detective. First, she looked for clues. Under the table, she found a few small pieces of cereal. Near the door, there was another piece. Then another, on the stairs.`,
      `She followed the cereal up the stairs to Bader's room. The door was closed. She knocked. "Bader, is my phone in there?"`,
      `"No!" said Bader quickly. Too quickly. Noura opened the door. Bader's toy truck was on the floor, and in the back of the truck, between two toy dinosaurs, was her phone.`,
      `"The dinosaurs needed to call their mum," Bader explained. Noura tried to look angry, but she couldn't. She laughed and picked him up. "Next time, the dinosaurs can use the house phone," she said.`,
    ],
    glossary: [
      ['disappear', 'v', 'يختفي'], ['cereal', 'n', 'حبوب الإفطار'], ['detective', 'n', 'محقّق'], ['clue', 'n', 'دليل / خيط'],
      ['piece', 'n', 'قطعة'], ['follow', 'v', 'يتبع'], ['stairs', 'n', 'درج'], ['knock', 'v', 'يطرق (الباب)'],
      ['dinosaur', 'n', 'ديناصور'], ['explain', 'v', 'يشرح'],
    ],
    questions: [
      { q: 'Where did Noura put her phone?', options: ['On the kitchen table', 'In her bag', 'In her room'], answer: 0 },
      { q: 'What clues did Noura find?', options: ['Footprints', 'Pieces of cereal', 'Toy cars'], answer: 1 },
      { q: 'Why did Bader take the phone?', options: ['To play a game', 'To watch videos', 'For his dinosaurs to call their mum'], answer: 2 },
    ],
  },

  // ——————————————— B1 ———————————————
  {
    id: 'b1-pearl-diver', level: 'B1', free: true, genre: 'culture',
    title: "My Grandfather's Pearls", titleAr: 'لؤلؤ جدّي', minutes: 4, hue: 190,
    text: [
      `When I was twelve, I found a small wooden box in my grandfather's cupboard. Inside, on a piece of old red cloth, lay three pearls. They were not perfectly round, but they shone softly, like the moon behind thin clouds.`,
      `"Where did these come from?" I asked. My grandfather sat down slowly, and for the first time, he told me about his life before oil changed everything.`,
      `As a young man, he had worked on a pearling boat. Every summer, the boats left the coast for four months. The divers wore a clip on their noses and held a heavy stone with their feet so they could sink quickly to the sea floor. They collected oysters until their lungs were burning, then pulled on a rope, and a man on the boat, the "saib", pulled them back up.`,
      `"We dived from sunrise to sunset," he said. "Sometimes forty or fifty times a day. We ate a little rice and dates, and we sang to keep our spirits up." Most oysters were empty. You could open a hundred and find nothing.`,
      `Then, in the 1930s, Japanese farmers learned to grow cultured pearls cheaply, and the Gulf pearl trade almost disappeared. A few years later, oil was discovered, and life changed faster than anyone had imagined.`,
      `"These three pearls were from my last season," he told me. "I kept them to remember. The sea was hard, but it taught us patience and how to work together." He closed the box and put it in my hands. "Now you keep them," he said, "and you keep the story too."`,
    ],
    glossary: [
      ['cupboard', 'n', 'خزانة'], ['pearl', 'n', 'لؤلؤة'], ['shine', 'v', 'يلمع'], ['coast', 'n', 'ساحل'],
      ['diver', 'n', 'غوّاص'], ['sink', 'v', 'يغطس / يغوص'], ['oyster', 'n', 'محار'], ['lung', 'n', 'رئة'],
      ['rope', 'n', 'حبل'], ['saib', 'n', 'السيب (من يسحب الغوّاص)'], ['trade', 'n', 'تجارة'], ['patience', 'n', 'صبر'],
    ],
    questions: [
      { q: 'How long did the pearling boats stay at sea?', options: ['Two weeks', 'Four months', 'A whole year'], answer: 1 },
      { q: 'Why did the divers use a heavy stone?', options: ['To sink quickly', 'To stay warm', 'To catch fish'], answer: 0 },
      { q: 'What happened to the Gulf pearl trade in the 1930s?', options: ['It grew quickly', 'It became more expensive', 'It almost disappeared'], answer: 2 },
      { q: 'What did the grandfather give the narrator?', options: ['A boat', 'The box of pearls', 'Some money'], answer: 1 },
    ],
  },
  {
    id: 'b1-wrong-train', level: 'B1', free: false, genre: 'adventure',
    title: 'The Wrong Train', titleAr: 'القطار الخطأ', minutes: 4, hue: 330,
    text: [
      `During her first week as an exchange student in England, Reem decided to visit Oxford on her own. She bought a ticket at the station, found platform four, and got on a train that was just about to leave. She felt very proud of herself.`,
      `An hour later, she looked out of the window. Instead of old university buildings, she saw fields, sheep and a lot of rain. When the conductor checked her ticket, he frowned. "I'm afraid this train doesn't go to Oxford, miss," he said kindly. "You should have taken the train from platform five."`,
      `Reem got off at the next stop, a tiny village station with one bench and no café. The next train back was in two hours. She was cold, wet and embarrassed.`,
      `An elderly woman was waiting under the small roof. "Lost?" she asked with a smile. Reem explained what had happened. "Oh, everyone does that at least once," the woman said. "Come on, my house is just over the road. You can't wait here in this weather."`,
      `Her name was Margaret. She made Reem a cup of tea and some cheese sandwiches, and showed her photos of her grandchildren in Australia. Reem showed her pictures of Riyadh, and Margaret was amazed by the tall towers and the desert.`,
      `Reem never made it to Oxford that day, but she didn't mind. Years later, she still sends Margaret a card every winter, and she always checks the platform number twice.`,
    ],
    glossary: [
      ['exchange', 'n', 'تبادل'], ['platform', 'n', 'رصيف (في المحطة)'], ['proud', 'adj', 'فخور'], ['field', 'n', 'حقل'],
      ['conductor', 'n', 'مفتّش التذاكر'], ['frown', 'v', 'يعبس'], ['embarrassed', 'adj', 'محرج'], ['elderly', 'adj', 'مسنّ'],
      ['amazed', 'adj', 'مندهش'], ['mind', 'v', 'يمانع / يتضايق'],
    ],
    questions: [
      { q: 'Where did Reem want to go?', options: ['London', 'Oxford', 'A small village'], answer: 1 },
      { q: "What was Reem's mistake?", options: ['She took the train from the wrong platform', 'She bought the wrong ticket', 'She missed her train'], answer: 0 },
      { q: 'What did Margaret do?', options: ['She called a taxi', 'She drove Reem to Oxford', 'She invited Reem to her house'], answer: 2 },
      { q: 'What does Reem do every winter now?', options: ['She visits Oxford', 'She sends Margaret a card', 'She travels by train'], answer: 1 },
    ],
  },
  {
    id: 'b1-noises-in-the-wall', level: 'B1', free: false, genre: 'mystery',
    title: 'Noises in the Wall', titleAr: 'أصوات في الجدار', minutes: 4, hue: 290,
    text: [
      `It started on a Sunday night in March. Just as Faris was falling asleep, he heard a scratching sound inside his bedroom wall. It stopped, then started again, a little louder.`,
      `The next morning, he told his family. His sister laughed and said it was a ghost. His father said old houses make noises. But the sound came back every night, and sometimes there was a soft, high noise too, almost like someone crying.`,
      `Faris decided to investigate. He recorded the sounds on his phone and wrote down the times in a notebook. He noticed something interesting: the noises were loudest early in the morning and just before sunset.`,
      `He played his recordings to his science teacher, Ms Huda. She listened carefully and smiled. "I don't think it's a ghost," she said. "I think you have guests. Birds often build nests in walls and air vents in spring, and the babies make exactly that sound when they're hungry."`,
      `That weekend, Faris and his father went outside and looked at the wall. Near the roof, there was a small gap in an old air vent. As they watched, a sparrow flew in with something in its beak.`,
      `They decided not to disturb the family. A few weeks later, the noises stopped: the young birds had learned to fly. Faris's father fixed the gap, but first he put a small wooden bird house on the tree in the garden. The sparrows came back the next spring, this time to the right address.`,
    ],
    glossary: [
      ['scratch', 'v', 'يخدش / يخربش'], ['ghost', 'n', 'شبح'], ['investigate', 'v', 'يحقّق'], ['record', 'v', 'يسجّل'],
      ['notice', 'v', 'يلاحظ'], ['nest', 'n', 'عش'], ['vent', 'n', 'فتحة تهوية'], ['gap', 'n', 'فتحة / فجوة'],
      ['sparrow', 'n', 'عصفور (دوري)'], ['beak', 'n', 'منقار'], ['disturb', 'v', 'يزعج'],
    ],
    questions: [
      { q: 'When were the noises loudest?', options: ['At midnight', 'In the afternoon', 'Early in the morning and before sunset'], answer: 2 },
      { q: 'What did Ms Huda think the noise was?', options: ['A ghost', 'Baby birds in a nest', 'Water in the pipes'], answer: 1 },
      { q: 'Why did the noises stop?', options: ['The young birds learned to fly', "Faris's father closed the gap", 'The family moved house'], answer: 0 },
      { q: "What did Faris's father put in the garden?", options: ['A camera', 'A bird house', 'A fence'], answer: 1 },
    ],
  },
  {
    id: 'b1-first-job', level: 'B1', free: false, genre: 'life',
    title: 'The First Job', titleAr: 'الوظيفة الأولى', minutes: 4, hue: 15,
    text: [
      `The summer he turned seventeen, Zaid got his first job at a busy coffee shop in the mall. He imagined it would be easy: make some coffee, smile at customers and get paid. By the end of the first day, his feet hurt and his head was full of orders.`,
      `There were so many drinks: large, small, hot, iced, with oat milk, without sugar, with an extra shot. Customers spoke fast and expected their coffee even faster. On his third day, Zaid made a terrible mistake. A man ordered a decaf latte, and Zaid gave him a strong double espresso by accident.`,
      `Twenty minutes later, the man came back, looking angry. "I can't drink caffeine," he said. "My doctor told me." Zaid's face went hot. He wanted to say that the shop was busy, that it wasn't really his fault. Instead, he took a deep breath.`,
      `"I'm really sorry," he said. "That was my mistake. Let me make you the right drink, and it's free." The man looked surprised. Then he nodded. "Thank you for being honest," he said.`,
      `After the man left, the manager, Leila, came over. Zaid expected her to be angry, but she smiled. "Everyone makes mistakes here," she said. "What matters is how you deal with them. You did exactly the right thing."`,
      `By the end of the summer, Zaid could make thirty drinks an hour without a single error. But the most important thing he learned had nothing to do with coffee: when you make a mistake, say so, and fix it.`,
    ],
    glossary: [
      ['imagine', 'v', 'يتخيّل'], ['order', 'n', 'طلب'], ['expect', 'v', 'يتوقّع'], ['mistake', 'n', 'خطأ'],
      ['accident', 'n', 'صدفة / حادث (by accident = بالغلط)'], ['caffeine', 'n', 'كافيين'], ['fault', 'n', 'ذنب / غلطة'],
      ['breath', 'n', 'نَفَس'], ['manager', 'n', 'مدير'], ['deal', 'v', 'يتعامل (deal with)'], ['error', 'n', 'خطأ'],
    ],
    questions: [
      { q: 'What did the man order?', options: ['A double espresso', 'A decaf latte', 'An iced tea'], answer: 1 },
      { q: 'Why was the man angry?', options: ['His drink was cold', 'He waited too long', 'He cannot drink caffeine'], answer: 2 },
      { q: 'How did Leila react?', options: ['She said Zaid did the right thing', 'She was very angry', 'She gave the man money'], answer: 0 },
      { q: 'What was the most important lesson?', options: ['How to make coffee fast', 'Admit your mistakes and fix them', 'Never work in a mall'], answer: 1 },
    ],
  },

  // ——————————————— B2 ———————————————
  {
    id: 'b2-last-dhow', level: 'B2', free: true, genre: 'culture',
    title: 'The Last Dhow Builder', titleAr: 'آخر صانع للسفن الخشبية', minutes: 5, hue: 25,
    text: [
      `On a quiet stretch of the coast, where the old harbour meets the new highway, there is a yard full of wood shavings and the smell of teak. This is where Ustad Rashid has built dhows, the traditional wooden boats of the Gulf, for more than fifty years.`,
      `He works without plans or drawings. "The design is here," he says, tapping his forehead, "and here," holding up his rough hands. His father taught him, and his grandfather taught his father. Every curve of the hull is shaped by eye, every plank bent with steam and patience.`,
      `Yet Rashid is worried. Fibreglass boats are cheaper and faster to produce, and young men prefer office jobs to long days in the heat. His own sons became engineers. For years, he assumed the craft would end with him.`,
      `Then, three years ago, a young woman named Aisha appeared at the yard. She had studied naval architecture abroad and was writing a thesis on traditional boatbuilding. She intended to stay for a week to take measurements. She stayed for two years.`,
      `At first, Rashid was sceptical. A young engineer with a laptop, in his yard? But Aisha listened more than she talked, and she was not afraid of hard work. Gradually, he began to explain not just what he did, but why: why this wood, why this angle, why a boat must "breathe" in the water.`,
      `Aisha recorded everything, in 3D models but also in a notebook full of his words. Today, a small group of students works alongside them every weekend. The yard is still dusty and hot, and the highway still roars nearby. But for the first time in years, Rashid has begun a boat he does not expect to finish himself. "Someone else will put the last nail in," he says, smiling. "That is how it should be."`,
    ],
    glossary: [
      ['stretch', 'n', 'امتداد'], ['harbour', 'n', 'ميناء'], ['yard', 'n', 'ورشة / ساحة'], ['dhow', 'n', 'سفينة خشبية تقليدية'],
      ['hull', 'n', 'هيكل السفينة'], ['plank', 'n', 'لوح خشبي'], ['steam', 'n', 'بخار'], ['fibreglass', 'n', 'ألياف زجاجية (فايبر)'],
      ['craft', 'n', 'حرفة'], ['thesis', 'n', 'أطروحة / رسالة جامعية'], ['sceptical', 'adj', 'متشكّك'], ['gradually', 'adv', 'تدريجياً'], ['nail', 'n', 'مسمار'],
    ],
    questions: [
      { q: 'How does Rashid design his boats?', options: ['He uses computer models', 'From memory and experience, without plans', 'He copies photos of old boats'], answer: 1 },
      { q: 'Why is Rashid worried?', options: ['The traditional craft may disappear', 'He is losing customers to other builders', 'His wood is too expensive'], answer: 0 },
      { q: 'Why did Aisha first come to the yard?', options: ['To buy a boat', 'To work as a builder', 'To research traditional boatbuilding'], answer: 2 },
      { q: 'What is special about the boat Rashid has just started?', options: ['It is made of fibreglass', 'He does not expect to finish it himself', 'It is for Aisha'], answer: 1 },
    ],
  },
  {
    id: 'b2-app-that-knew', level: 'B2', free: false, genre: 'science',
    title: 'The App That Knew Too Much', titleAr: 'التطبيق الذي عرف أكثر من اللازم', minutes: 5, hue: 265,
    text: [
      `Kareem was sixteen when he built the app that made him briefly famous at school. He called it "Mood", and the idea was simple: it analysed the music you listened to, the times you were online and the words you typed, and predicted how you were feeling.`,
      `At first it was a joke. His friends installed it to see if it would call them "grumpy" or "in love". But Mood turned out to be surprisingly accurate. It noticed when someone's messages became shorter, when they stopped listening to upbeat songs, when they were awake at three in the morning. Within a month, two hundred students were using it.`,
      `Then a teacher asked Kareem whether the app could share its results with the school counsellor. "If a student is struggling," she said, "we could help them earlier." It sounded reasonable, even admirable. Kareem began to write the code.`,
      `But that night he couldn't sleep. He imagined how he would feel if an adult knew he was sad before he had told anyone, before he had even admitted it to himself. Would he feel cared for, or watched? And what would happen to that information later? Who else might ask for it?`,
      `The next day he spoke to his friend Dana, who had been one of the first users. She was quiet for a long time. "When I was having a hard time last year," she said finally, "I didn't want to be detected. I wanted someone to ask."`,
      `Kareem didn't add the feature. Instead, he changed the app. Now, when Mood noticed a worrying pattern, it didn't report it to anyone. It simply suggested, privately, that the user talk to someone they trusted, and gave them a list of people and places that could help. "The data belongs to them," he told the teacher. "The decision should too."`,
    ],
    glossary: [
      ['briefly', 'adv', 'لفترة قصيرة'], ['analyse', 'v', 'يحلّل'], ['predict', 'v', 'يتنبّأ'], ['grumpy', 'adj', 'معكّر المزاج'],
      ['accurate', 'adj', 'دقيق'], ['upbeat', 'adj', 'مبهج / حماسي'], ['counsellor', 'n', 'مرشد طلابي'], ['struggle', 'v', 'يعاني / يكافح'],
      ['admirable', 'adj', 'جدير بالإعجاب'], ['admit', 'v', 'يعترف'], ['detect', 'v', 'يكتشف / يرصد'], ['pattern', 'n', 'نمط'], ['trust', 'v', 'يثق'],
    ],
    questions: [
      { q: 'What did the app "Mood" do?', options: ['It recommended new music', 'It predicted how users were feeling', 'It sent messages to friends'], answer: 1 },
      { q: 'What did the teacher want?', options: ['To ban the app', 'To buy the app', 'To share results with the school counsellor'], answer: 2 },
      { q: 'What had Dana wanted when she was having a hard time?', options: ['Someone to ask her', 'To be detected early', 'A better app'], answer: 0 },
      { q: 'How did Kareem change the app?', options: ['It reported users to teachers', 'It privately suggested talking to someone trusted', 'He deleted it'], answer: 1 },
    ],
  },
  {
    id: 'b2-locked-gallery', level: 'B2', free: false, genre: 'mystery',
    title: 'The Impossible Theft', titleAr: 'السرقة المستحيلة', minutes: 5, hue: 0,
    text: [
      `At nine o'clock on a Monday morning, the head of security at the Al Noor Museum unlocked Gallery 7 and froze. The glass case in the centre of the room, which held a thousand-year-old astrolabe, a brass instrument once used by astronomers to measure the stars, appeared to be empty.`,
      `Nothing had been forced. The gallery's only door had been locked all weekend, the alarm had stayed silent, and the case was still sealed. The cameras showed no one entering or leaving. Within an hour, a man from the museum's insurance company arrived with a van and two assistants. He was very helpful: he offered to take the whole case to his laboratory to search for fingerprints.`,
      `Inspector Salma Darwish asked him to wait. She walked slowly around the case. Something about it bothered her. It seemed slightly deeper inside than it was outside. The reflection of the ceiling lamp appeared in the glass twice. And, according to the records, the gallery's lighting had been "repaired" the previous Thursday by an outside contractor.`,
      `She switched off the main lights and shone her torch into the case at an angle. The beam bounced straight back, from a thin mirror placed diagonally across the case, reflecting its empty back wall. Behind the mirror, exactly where it had always been, sat the astrolabe.`,
      `"Nothing has been stolen," she told the director. "Not yet." The contractor had installed the mirror during the repair. On Monday the case would look empty, and his partner, the helpful "insurance man", who worked for no insurance company at all, would carry it away, astrolabe included, in front of everyone.`,
      `Both men were arrested that afternoon. The museum changed its procedures, and the director, who had stared at the "empty" case for twenty minutes without noticing anything, admitted that the oldest trick in the world is still the best one: people see what they expect to see.`,
    ],
    glossary: [
      ['freeze', 'v', 'يتجمّد في مكانه'], ['astrolabe', 'n', 'أسطرلاب'], ['brass', 'n', 'نحاس أصفر'], ['force', 'v', 'يكسر / يقتحم بالقوة'],
      ['sealed', 'adj', 'مُحكم الإغلاق'], ['insurance', 'n', 'تأمين'], ['fingerprint', 'n', 'بصمة إصبع'], ['contractor', 'n', 'مقاول'],
      ['torch', 'n', 'مصباح يدوي (كشّاف)'], ['beam', 'n', 'شعاع'], ['diagonally', 'adv', 'بشكل مائل / قُطري'], ['arrest', 'v', 'يعتقل / يقبض على'],
    ],
    questions: [
      { q: 'What was in the glass case?', options: ['A gold necklace', 'An old astrolabe', 'A famous painting'], answer: 1 },
      { q: 'What did the "insurance man" want to do?', options: ['Take the whole case away', 'Check the cameras', 'Pay the museum'], answer: 0 },
      { q: 'How did Salma discover the trick?', options: ['She watched the camera recordings', 'The contractor told her', 'She shone a torch into the case at an angle'], answer: 2 },
      { q: 'What is the lesson of the story?', options: ['Museums need more cameras', 'People see what they expect to see', 'Never trust insurance companies'], answer: 1 },
    ],
  },
  {
    id: 'b2-starting-at-fifty', level: 'B2', free: false, genre: 'life',
    title: 'Starting at Fifty', titleAr: 'البداية في الخمسين', minutes: 5, hue: 150,
    text: [
      `On his fiftieth birthday, Mansour climbed the stairs to his office on the third floor and had to stop halfway to catch his breath. That evening, his doctor was blunt: his blood pressure was high, he was overweight, and if nothing changed, the next few years could be difficult.`,
      `Mansour had never been sporty. At school he had always been the last to finish the running race, and he had avoided exercise ever since. But his daughter, Hessa, who had just come back from university, refused to let him make excuses. "We'll start small," she said. "Walking. Twenty minutes. Tomorrow at six."`,
      `The first weeks were humiliating. Joggers overtook him on the corniche, his knees complained, and twice he was tempted to quit. Hessa kept a chart on the fridge, and every walk got a tick. After two months, the walks became gentle runs: one minute running, two minutes walking. After six months, he could run five kilometres without stopping.`,
      `Something else changed too. Mansour, who had always slept badly, began to sleep through the night. He found himself less irritable at work. And he noticed that the other early-morning runners, who had once seemed so intimidating, now nodded to him as one of them.`,
      `A year after that visit to the doctor, Hessa showed him an advertisement for a half-marathon. Twenty-one kilometres. He laughed, and then he signed up.`,
      `He finished in two hours and thirty-eight minutes, near the back of the field. It didn't matter. As he crossed the line, he looked for his daughter in the crowd and found her crying and laughing at once. "You know what the hardest part was?" he told her later. "Not the last kilometre. The first twenty minutes, a year ago."`,
    ],
    glossary: [
      ['halfway', 'adv', 'في منتصف الطريق'], ['blunt', 'adj', 'صريح (بشكل جاف)'], ['overweight', 'adj', 'زائد الوزن'], ['excuse', 'n', 'عذر'],
      ['humiliating', 'adj', 'مُذلّ / محرج جداً'], ['overtake', 'v', 'يتجاوز'], ['corniche', 'n', 'الكورنيش'], ['tempted', 'adj', 'يميل لـ (مُغرى)'],
      ['quit', 'v', 'يستسلم / يترك'], ['irritable', 'adj', 'سريع الانفعال'], ['intimidating', 'adj', 'مُهيب / يخوّف'], ['crowd', 'n', 'حشد'],
    ],
    questions: [
      { q: 'Why did Mansour start exercising?', options: ['He wanted to win a race', 'His doctor warned him about his health', 'His friends were runners'], answer: 1 },
      { q: 'How did Hessa help him?', options: ['She started small and tracked his walks on a chart', 'She paid for a coach', 'She ran the race with him'], answer: 0 },
      { q: 'Which change is NOT mentioned?', options: ['He slept better', 'He was less irritable', 'He changed his job'], answer: 2 },
      { q: 'According to Mansour, what was the hardest part?', options: ['The last kilometre', 'The first twenty minutes, a year ago', 'Training in the heat'], answer: 1 },
    ],
  },

  // ——————————————— C1 ———————————————
  {
    id: 'c1-between-two-languages', level: 'C1', free: true, genre: 'life',
    title: 'Between Two Languages', titleAr: 'بين لغتين', minutes: 6, hue: 220,
    text: [
      `For twenty years, Layla Haddad had been the invisible person in the room. As a conference interpreter, her job was to disappear: to render one person's words into another's language so faithfully that both forgot she was there. She was good at it. Delegates often thanked a speaker for a point that, strictly speaking, had been her phrasing.`,
      `The trade negotiation in Geneva had been going badly for three days. On the fourth morning, frustrated by yet another delay, the head of one delegation leaned back and said something in Arabic that was, by any standard, an insult: a remark about his counterpart's competence that was crude, personal and, Layla suspected, deliberate.`,
      `She had perhaps two seconds to decide. Her professional code was unambiguous: interpreters do not edit; they convey meaning, including tone. Softening the remark would be a betrayal of the speaker and, arguably, of the listener, who had a right to know what was being said about him. Yet she also knew that if she rendered it literally, the talks would almost certainly collapse, and with them an agreement that might keep thousands of people in work.`,
      `She chose a middle path. "The head of delegation expresses serious doubts," she said evenly, "about whether this approach can succeed, and about the expertise behind it." It was accurate in substance, stripped of the venom. The other side frowned, but no one walked out.`,
      `That evening, she couldn't eat. Had she protected the negotiation, or had she quietly taken a decision that was not hers to take? A colleague she confided in was unsympathetic. "Diplomacy is their job," he said. "Accuracy is ours. The moment we start deciding what people are allowed to hear, we're no longer interpreters. We're censors."`,
      `The agreement was signed two weeks later. Layla never told anyone else what had happened, and she never quite resolved whether she had been right. But she did change one thing. At the start of every assignment since, she has made a point of reminding both parties of a simple fact: she will translate everything they say, exactly as they say it. Most of them, she has noticed, choose their words more carefully as a result.`,
    ],
    glossary: [
      ['interpreter', 'n', 'مترجم فوري'], ['render', 'v', 'يؤدّي / ينقل (ترجمةً)'], ['faithfully', 'adv', 'بأمانة'], ['strip', 'v', 'يجرّد'], ['delegate', 'n', 'مندوب'],
      ['negotiation', 'n', 'مفاوضات'], ['counterpart', 'n', 'النظير'], ['competence', 'n', 'كفاءة'], ['crude', 'adj', 'فظّ'],
      ['deliberate', 'adj', 'متعمَّد'], ['unambiguous', 'adj', 'لا لبس فيه'], ['convey', 'v', 'ينقل (معنى)'], ['betrayal', 'n', 'خيانة'],
      ['venom', 'n', 'سُمّ (هنا: العدائية)'], ['confide', 'v', 'يبوح / يُسِرّ إلى'], ['censor', 'n', 'رقيب'],
    ],
    questions: [
      { q: "What did Layla's professional code require?", options: ['Softening offensive remarks', 'Conveying meaning, including tone, without editing', 'Translating only the main points'], answer: 1 },
      { q: 'How did Layla translate the insult?', options: ['Word for word', 'She refused to translate it', 'She kept the meaning but removed the hostility'], answer: 2 },
      { q: "What was her colleague's view?", options: ['Interpreters must not decide what people hear', 'She had saved the negotiation', 'Insults should always be softened'], answer: 0 },
      { q: 'What does Layla do now at the start of every assignment?', options: ['She asks for more breaks', 'She reminds both sides she will translate everything exactly', 'She refuses political meetings'], answer: 1 },
    ],
  },
  {
    id: 'c1-collector-of-sounds', level: 'C1', free: false, genre: 'culture',
    title: 'The Collector of Sounds', titleAr: 'جامع الأصوات', minutes: 6, hue: 300,
    text: [
      `Omar started recording the city by accident. He was a sound engineer for television, and one evening, walking home through the old souq, he realised he could not remember the last time he had heard a knife-grinder calling out in the street. He went back the next day with a microphone. The knife-grinder was not there. He never found him again.`,
      `That absence became an obsession. Over the next decade, Omar recorded more than four thousand sounds: the rhythmic slap of dough in a bakery before dawn, the particular creak of a wooden door in a house scheduled for demolition, the call to prayer echoing differently from each minaret depending on the width of the streets around it. He catalogued each recording with the date, the location and, increasingly, a short note on who was there and what they told him.`,
      `Some colleagues found the project sentimental. Cities change, they argued; that is the nature of cities. Preserving the sound of a door is not the same as preserving the life behind it, and nostalgia can easily become an argument against progress, against air-conditioning and paved roads and better housing.`,
      `Omar did not entirely disagree. He was not, he insisted, trying to stop anything. He simply believed that a society should at least know what it was giving up. Photographs, he pointed out, are archived obsessively; buildings are measured and drawn before they are torn down. But sound, the texture of daily life, vanishes without a trace, and with it a kind of knowledge that is difficult to recover: how people called to one another, worked, bargained and passed the time.`,
      `The archive found an unexpected audience. Elderly residents came to the small studio where Omar played his recordings, and they wept or laughed or corrected him: that was not a donkey cart, it was a water-seller's bell. Teachers used the recordings in history lessons. A young composer built an entire symphony around the bakery recordings.`,
      `Today the archive is online and open to anyone. Omar still records, though he is slower now. Asked recently which sound he most regrets having missed, he did not hesitate: the knife-grinder, the one he heard every week of his childhood and never thought to notice. "That," he said, "is the whole problem. We only start listening when it's already gone."`,
    ],
    glossary: [
      ['souq', 'n', 'سوق شعبي'], ['grinder', 'n', 'مُشحِذ (سنّان السكاكين)'], ['absence', 'n', 'غياب'], ['obsession', 'n', 'هَوَس'],
      ['dough', 'n', 'عجين'], ['creak', 'n', 'صرير'], ['demolition', 'n', 'هدم'], ['minaret', 'n', 'مئذنة'],
      ['catalogue', 'v', 'يفهرس / يوثّق'], ['sentimental', 'adj', 'عاطفي (بإفراط)'], ['nostalgia', 'n', 'حنين إلى الماضي'], ['texture', 'n', 'نسيج / طابع'],
      ['trace', 'n', 'أثر'], ['bargain', 'v', 'يساوم / يفاصل'], ['hesitate', 'v', 'يتردد'],
    ],
    questions: [
      { q: 'What made Omar start the project?', options: ['A request from a museum', 'Realising he had not heard a knife-grinder for a long time', 'A television programme about the souq'], answer: 1 },
      { q: "What was his colleagues' criticism?", options: ['The project was sentimental and could oppose progress', 'The recordings were poor quality', 'He recorded people without permission'], answer: 0 },
      { q: 'According to Omar, why does sound need archiving?', options: ['It is more important than photographs', 'Recordings are cheap to make', 'It vanishes without a trace, unlike buildings and photos'], answer: 2 },
      { q: 'Which use of the archive is mentioned?', options: ['A symphony based on the bakery recordings', 'A film about the city', 'An app for tourists'], answer: 0 },
    ],
  },
  {
    id: 'c1-forgers-apprentice', level: 'C1', free: false, genre: 'mystery',
    title: "The Forger's Apprentice", titleAr: 'تلميذة المزوِّر', minutes: 6, hue: 45,
    text: [
      `Dr Nadia Karam had authenticated paintings for twenty-five years, and she prided herself on never having been fooled. So when a regional gallery asked her to examine its most beloved work, a small, luminous seascape attributed to a nineteenth-century master, she expected a routine afternoon.`,
      `The painting was exquisite. That was the first thing that bothered her. The brushwork in the waves was almost too confident, as if the painter had known in advance exactly where each stroke should go. Under ultraviolet light, the varnish glowed evenly, without the patchy history of a canvas that has been cleaned and restored over a century and a half.`,
      `She took a microscopic sample from the edge of the sky. The laboratory results arrived a week later: the white pigment contained titanium dioxide, which was not used in artists' paints until the 1920s. The seascape was a forgery, and a fairly recent one.`,
      `What disturbed her most was not the forgery itself but the hand behind it. The way the foam was built up in tiny, curling strokes was a technique she knew intimately; she had learned it, decades earlier, from her own teacher, Elias Saab, a restorer who had died ten years before. He had taught her to see like an artist so that she could judge like a scientist. Apparently, he had also taught himself to paint like a master.`,
      `She faced an unpleasant choice. The gallery's records showed the painting had been bought in 1988 through a dealer who, she quickly discovered, had been Elias's close friend. To publish her findings would destroy the reputation of the man who had shaped her career and embarrass a gallery that had done nothing worse than trust the experts. To stay silent would make her complicit in a lie told to every visitor who stood in front of that seascape.`,
      `She published. The report was careful, scrupulously factual and, to her own surprise, generous: alongside the evidence of forgery, she described the painting's undeniable skill. The gallery, after a difficult month, made a bold decision. It kept the seascape on display with a new label: "Elias Saab, in the manner of the master, about 1985". Visitor numbers doubled. People, it turned out, were fascinated by a lie told beautifully, and by the woman who had refused to keep telling it.`,
    ],
    glossary: [
      ['authenticate', 'v', 'يتحقّق من أصالة'], ['fool', 'v', 'يخدع'], ['luminous', 'adj', 'مُشرق / مضيء'], ['attribute', 'v', 'ينسب إلى'],
      ['exquisite', 'adj', 'بديع / رائع'], ['brushwork', 'n', 'ضربات الفرشاة'], ['varnish', 'n', 'ورنيش (طلاء لامع)'], ['pigment', 'n', 'صبغة'],
      ['forgery', 'n', 'عمل مزوَّر / تزوير'], ['intimately', 'adv', 'عن قرب / بعمق'], ['restorer', 'n', 'مرمِّم'], ['reputation', 'n', 'سمعة'],
      ['complicit', 'adj', 'متواطئ'], ['scrupulously', 'adv', 'بدقة متناهية'], ['undeniable', 'adj', 'لا يمكن إنكاره'],
    ],
    questions: [
      { q: 'What scientific evidence proved the painting was a forgery?', options: ['The canvas was too new', 'The white paint contained a pigment not used before the 1920s', 'The signature was wrong'], answer: 1 },
      { q: 'Why was the discovery personally painful for Nadia?', options: ['The forger was her former teacher', 'She had bought the painting herself', 'She had authenticated it before'], answer: 0 },
      { q: 'What dilemma did she face?', options: ['Whether to sell the painting', "Whether to protect her teacher's reputation or tell the truth", 'Whether to leave her job'], answer: 1 },
      { q: 'What did the gallery do after the report?', options: ['It sold the painting', 'It removed the painting', 'It kept it on display with a new label'], answer: 2 },
    ],
  },
  {
    id: 'c1-one-way-ticket', level: 'C1', free: false, genre: 'science',
    title: 'One-Way Ticket', titleAr: 'تذكرة ذهاب فقط', minutes: 6, hue: 10,
    text: [
      `Dear Maha, by the time you read this, I will be somewhere between Earth and Mars, and the light carrying my voice to you will take several minutes to arrive. I wanted to write this by hand, before the launch, because some things should not have to travel through machines.`,
      `You asked me, the night before I left, why I would choose to go somewhere I can never come back from. You were angry, and you had every right to be. I gave you the answer I had given the selection committee: about science, about the future of our species, about being part of something larger than myself. All of that is true. But it is not the whole truth, and you deserve the whole truth.`,
      `The whole truth is that I have spent my life asking questions that could only be answered from a distance. I studied the soil of Mars through instruments built by other people, read data that was years old by the time it reached me, and argued about rocks I would never touch. When the mission was announced, I understood that I had been rehearsing for it all along. Saying no would have meant spending the rest of my life wondering.`,
      `I know that this explanation is, in its way, selfish. I am asking you to accept a loss so that I can satisfy a curiosity. I won't pretend otherwise. What I can tell you is that I did not decide lightly, and that the hardest part of every training day was not the physical tests or the isolation drills, but imagining your face when you read this letter.`,
      `Here is what I hope. I hope you will be angry for as long as you need to be, and then, one day, curious. I will send you everything: the colour of the sky at dusk, which they say is blue there, the opposite of ours; the silence; the first plant we manage to grow. I will answer every question you ask, even if each answer arrives twenty minutes late.`,
      `And I hope that whatever you choose to do with your life, you choose it as completely as I chose this: not because it is safe or because others expect it, but because you could not live with yourself if you didn't. That is the only inheritance I have to leave you. With all my love, across all that distance, Mama.`,
    ],
    glossary: [
      ['launch', 'n', 'إطلاق (صاروخ)'], ['committee', 'n', 'لجنة'], ['species', 'n', 'نوع (من الكائنات)'], ['soil', 'n', 'تربة'],
      ['instrument', 'n', 'جهاز / أداة'], ['rehearse', 'v', 'يتدرّب / يُجري بروفة'], ['wonder', 'v', 'يتساءل'], ['selfish', 'adj', 'أناني'],
      ['curiosity', 'n', 'فضول'], ['pretend', 'v', 'يتظاهر'], ['isolation', 'n', 'عزلة'], ['drill', 'n', 'تمرين / تدريب'],
      ['dusk', 'n', 'غسق (وقت الغروب)'], ['inheritance', 'n', 'إرث'],
    ],
    questions: [
      { q: 'Why did the mother write the letter by hand?', options: ['Computers were not allowed', 'Some things should not travel through machines', 'Maha asked her to'], answer: 1 },
      { q: 'What is the "whole truth" about why she went?', options: ['She was ordered to go', 'She wanted to escape her family', 'She had studied Mars from a distance all her life and needed to see it'], answer: 2 },
      { q: 'How does she describe her own decision?', options: ['Selfish, in its way', 'Completely heroic', 'A mistake'], answer: 0 },
      { q: 'What does she hope Maha will feel one day?', options: ['Proud', 'Curious', 'Afraid'], answer: 1 },
    ],
  },
];
