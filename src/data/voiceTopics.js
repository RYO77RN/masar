// مواضيع المحادثة الصوتية الحرّة مع Gemini (قسم «تحدّث»).
// scenario/role تُرسل للنموذج بالإنجليزية؛ starters = جمل تساعد المتعلم يبدأ إذا علّق.

export const VOICE_TOPICS = [
  // A1
  { id: 'meet', level: 'A1', icon: 'chat', titleAr: 'تعارف', title: 'Nice to meet you',
    goalAr: 'عرّف بنفسك: اسمك، من وين، وش تحب.',
    scenario: 'Two people meet for the first time at a community event and get to know each other.',
    role: 'A friendly new acquaintance called Sam who asks simple questions about name, home town, family and hobbies.',
    starters: [['My name is…', 'اسمي…'], ['I am from Riyadh.', 'أنا من الرياض.'], ['I like football.', 'أحب كرة القدم.']] },
  { id: 'family', level: 'A1', icon: 'home', titleAr: 'عائلتي', title: 'My family',
    goalAr: 'تكلّم عن أفراد عائلتك وأعمارهم ووش يسوون.',
    scenario: 'Talking about our families while looking at photos on a phone.',
    role: 'A kind classmate called Emma who shows her own family photos and asks about the learner\'s family.',
    starters: [['I have two brothers.', 'عندي أخوين.'], ['My mother is a teacher.', 'أمي معلمة.'], ['He is ten years old.', 'عمره عشر سنوات.']] },
  { id: 'food', level: 'A1', icon: 'bag', titleAr: 'في المطعم', title: 'At the restaurant',
    goalAr: 'اطلب أكلك ومشروبك واسأل عن السعر.',
    scenario: 'The learner is ordering lunch at a simple café.',
    role: 'A friendly waiter called Tom who takes the order, suggests dishes and tells the price.',
    starters: [['Can I have a chicken sandwich, please?', 'ممكن ساندويتش دجاج لو سمحت؟'], ['How much is it?', 'كم السعر؟'], ['Water, please.', 'ماء لو سمحت.']] },
  // A2
  { id: 'weekend', level: 'A2', icon: 'clock', titleAr: 'عطلة الأسبوع', title: 'Weekend plans',
    goalAr: 'احكِ وش سويت الويكند الماضي ووش ناوي تسوي.',
    scenario: 'Two colleagues chat on Sunday morning about last weekend and plans for the next one.',
    role: 'A cheerful colleague called Lisa who shares her own weekend and asks follow-up questions.',
    starters: [['I went to the beach with my friends.', 'رحت البحر مع أصحابي.'], ['I am going to visit my grandmother.', 'بزور جدتي.'], ['It was really fun.', 'كان ممتع مرة.']] },
  { id: 'airport', level: 'A2', icon: 'target', titleAr: 'في المطار', title: 'At the airport',
    goalAr: 'خلّص إجراءات السفر: الجواز، الشنطة، المقعد.',
    scenario: 'The learner is checking in for a flight to London at the airport desk.',
    role: 'A polite check-in agent called Mark who asks for the passport, about bags and seat preference, and gives the gate number.',
    starters: [['Here is my passport.', 'هذا جوازي.'], ['I have one bag.', 'عندي شنطة وحدة.'], ['Can I have a window seat?', 'ممكن مقعد جنب الشباك؟']] },
  { id: 'shopping', level: 'A2', icon: 'bag', titleAr: 'التسوّق', title: 'Buying clothes',
    goalAr: 'اسأل عن المقاس واللون وجرّب وارجع غرض.',
    scenario: 'The learner is shopping for a jacket in a clothes shop.',
    role: 'A helpful shop assistant called Nina who asks about size, colour and budget and suggests options.',
    starters: [['Do you have this in medium?', 'عندكم منه مقاس وسط؟'], ['Can I try it on?', 'أقدر أجربه؟'], ['It is too expensive.', 'غالي مرة.']] },
  // B1
  { id: 'travel', level: 'B1', icon: 'signpost', titleAr: 'قصة سفر', title: 'A memorable trip',
    goalAr: 'احكِ قصة رحلة لا تنساها: وين، مع مين، ووش صار.',
    scenario: 'Friends share stories about the most memorable trip they have taken.',
    role: 'A curious friend called Daniel who reacts with interest and asks what happened, how they felt, and what they learned.',
    starters: [['The best trip I ever had was…', 'أحلى رحلة سويتها كانت…'], ['Something funny happened when…', 'صار شي يضحك لما…'], ['I would love to go back.', 'ودي أرجع لها.']] },
  { id: 'hobbies', level: 'B1', icon: 'game', titleAr: 'الهوايات', title: 'Free time',
    goalAr: 'تكلّم عن هواياتك ومن متى بديتها وليش تحبها.',
    scenario: 'A relaxed conversation about hobbies and how people spend their free time.',
    role: 'A friendly person called Chloe who has unusual hobbies and is interested in the learner\'s.',
    starters: [['In my free time, I usually…', 'في وقت فراغي عادةً…'], ['I have been doing it for two years.', 'لي سنتين أسويها.'], ['It helps me relax.', 'تريّحني.']] },
  { id: 'problem', level: 'B1', icon: 'alert', titleAr: 'حل مشكلة', title: 'Solving a problem',
    goalAr: 'اشتكِ بأدب عن مشكلة في الفندق واطلب حل.',
    scenario: 'The learner calls hotel reception because the air conditioning in their room is not working.',
    role: 'A hotel receptionist called James who apologises, asks questions and offers solutions.',
    starters: [['The air conditioner is not working.', 'المكيّف خربان.'], ['Could you send someone, please?', 'ممكن ترسلون أحد لو سمحت؟'], ['Is it possible to change rooms?', 'ممكن أغيّر الغرفة؟']] },
  // B2
  { id: 'interview', level: 'B2', icon: 'target', titleAr: 'مقابلة عمل', title: 'Job interview',
    goalAr: 'جاوب أسئلة مقابلة: خبرتك، نقاط قوتك، وليش تبي الوظيفة.',
    scenario: 'A job interview for a marketing coordinator position at an international company.',
    role: 'A professional but friendly interviewer called Ms Clarke who asks typical interview questions one at a time and follows up on answers.',
    starters: [['I have three years of experience in…', 'عندي ثلاث سنوات خبرة في…'], ['One of my strengths is…', 'من نقاط قوتي…'], ['I am looking for a new challenge.', 'أدوّر تحدّي جديد.']] },
  { id: 'tech', level: 'B2', icon: 'brain', titleAr: 'التقنية وحياتنا', title: 'Technology and us',
    goalAr: 'ناقش: هل الجوالات قرّبت الناس أو بعّدتهم؟ وبرّر رأيك.',
    scenario: 'A discussion about how smartphones and social media affect relationships and daily life.',
    role: 'A thoughtful discussion partner called Alex who gives counter-arguments politely and asks the learner to justify their opinions.',
    starters: [['In my opinion,…', 'برأيي…'], ['On the other hand,…', 'من جهة ثانية…'], ['I see your point, but…', 'فاهم قصدك، بس…']] },
  { id: 'environment', level: 'B2', icon: 'signpost', titleAr: 'البيئة', title: 'Saving water',
    goalAr: 'اقترح حلول لتوفير الماء والطاقة في مدينتك.',
    scenario: 'A neighbourhood meeting about saving water and electricity during the hot summer.',
    role: 'A community organiser called Priya who asks for practical ideas and discusses whether they would work.',
    starters: [['One idea would be to…', 'من الأفكار إننا…'], ['People could…', 'الناس يقدرون…'], ['That might be difficult because…', 'هذا ممكن يكون صعب لأن…']] },
  // C1
  { id: 'negotiate', level: 'C1', icon: 'gem', titleAr: 'تفاوض', title: 'Negotiating a raise',
    goalAr: 'تفاوض مع مديرك على زيادة راتب بحجج مقنعة.',
    scenario: 'The learner asks their manager for a salary increase during an annual review.',
    role: 'A tough but fair manager called Richard who raises budget concerns and asks the learner to justify the request with evidence.',
    starters: [['Over the past year, I have…', 'خلال السنة الماضية، أنا…'], ['I would like to discuss my compensation.', 'ودي نناقش راتبي.'], ['Would you be open to…?', 'هل تقبل…؟']] },
  { id: 'ethics', level: 'C1', icon: 'brain', titleAr: 'الذكاء الاصطناعي', title: 'AI and jobs',
    goalAr: 'ناقش بعمق: هل الذكاء الاصطناعي يهدد الوظائف أو يخلق فرص؟',
    scenario: 'A podcast-style debate about whether artificial intelligence will destroy or create jobs.',
    role: 'A sharp podcast host called Morgan who challenges assumptions, asks for examples and summarises the learner\'s argument.',
    starters: [['It is worth considering that…', 'يستحق نفكر إن…'], ['The evidence suggests…', 'الأدلة تشير إن…'], ['That is a fair point; however,…', 'نقطة منطقية؛ لكن…']] },
  { id: 'pitch', level: 'C1', icon: 'trophy', titleAr: 'عرض فكرة', title: 'Pitch your idea',
    goalAr: 'اعرض فكرة مشروع على مستثمر وجاوب أسئلته الصعبة.',
    scenario: 'The learner pitches a start-up idea to an investor in a short meeting.',
    role: 'A sceptical investor called Victoria who asks about the market, the competition, costs and why the learner is the right person.',
    starters: [['Our product solves…', 'منتجنا يحل…'], ['Our target market is…', 'سوقنا المستهدف…'], ['What sets us apart is…', 'اللي يميّزنا…']] },
];

/** موضوع حر يكتبه المستخدم بنفسه */
export function freeTopic(text, level) {
  if (!text) {
    return { ...freeTopic('anything the learner likes: their day, work, hobbies, plans or opinions', level), titleAr: 'مكالمة حرّة', title: 'Free talk', goalAr: 'تكلّم عن أي شي في بالك: يومك، شغلك، هواياتك.',
      starters: [['Let me tell you about my day.', 'خلني أحكي لك عن يومي.'], ['Can we talk about football?', 'ممكن نتكلم عن كرة القدم؟'], ['Can you say that again, slowly?', 'ممكن تعيدها بشويش؟']] };
  }
  return {
    id: 'free', level, icon: 'chat', titleAr: 'موضوع من اختيارك', title: text.slice(0, 60),
    goalAr: 'تكلّم بحرية عن الموضوع اللي اخترته.',
    scenario: `A free, friendly conversation about: ${text}`,
    role: 'A friendly, curious conversation partner called Masar.',
    starters: [['I want to talk about…', 'ودي أتكلم عن…'], ['What do you think about…?', 'وش رأيك في…؟'], ['Can you say that again?', 'ممكن تعيدها؟']],
  };
}

export const topicById = (id) => VOICE_TOPICS.find((t) => t.id === id);
