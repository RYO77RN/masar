// محادثات موجّهة لكل مستوى (مكتوبة خصيصاً لمسار).
// الطرف الآخر يتكلم (them + ترجمته ar)، وأنت تختار ردّك من خيارات:
//   { en, ok: true }       رد صحيح (ممكن أكثر من رد صحيح في نفس الدور)
//   { en, why: '...' }     رد خاطئ + شرح سبب الخطأ بالعربي (قواعد، اختيار كلمة، أو أسلوب غير مناسب)
// {name} يُستبدل باسم المتعلّم إذا كان مكتوباً بحروف إنجليزية.
// words = كلمات من المعجم تظهر في نهاية المحادثة لإضافتها للمراجعة.
// لإضافة محادثة: انسخ واحدة وعدّلها — الاختبارات تتحقق من شكلها تلقائياً.

export const DIALOGUES = [
  // ───────────── A1 ─────────────
  {
    id: 'a1-new-classmate', level: 'A1', hue: 210,
    title: 'A New Classmate', titleAr: 'زميل جديد',
    partner: 'Adam', partnerAr: 'آدم، طالب جديد في الدورة',
    sceneAr: 'أول يوم في دورة الإنجليزي. طالب جديد جلس جنبك وبدأ يسولف معك.',
    goalAr: 'عرّف بنفسك: اسمك، من وين أنت، وين تسكن، ووش تسوي.',
    words: ['name', 'meet', 'live', 'near', 'park', 'student', 'study', 'class'],
    turns: [
      {
        them: "Hi! I'm Adam. What's your name?", ar: 'هلا! أنا آدم. وش اسمك؟',
        options: [
          { en: 'My name is {name}. Nice to meet you!', ok: true },
          { en: 'Name me {name}.', why: 'ترتيب الكلمات غلط. نقول: My name is… أو I\'m…' },
          { en: "I'm fine, thank you.", why: 'هذا رد على How are you? (كيف حالك؟)، وهو سألك عن اسمك.' },
        ],
      },
      {
        them: 'Nice to meet you too. Where are you from?', ar: 'تشرّفت فيك. من وين أنت؟',
        options: [
          { en: "I'm from Saudi Arabia. And you?", ok: true },
          { en: 'I from Saudi Arabia.', why: 'نسيت am. الجملة الإنجليزية تحتاج فعلاً: I am (I\'m) from…' },
          { en: "I'm going to Saudi Arabia.", why: 'going to = رايح إلى. السؤال عن بلدك الأصلي، فنقول: I\'m from…' },
        ],
      },
      {
        them: "I'm from Canada. Do you live here in the city?", ar: 'أنا من كندا. تسكن هنا في المدينة؟',
        options: [
          { en: 'Yes, I do. I live near the park.', ok: true },
          { en: 'Yes, I live in near the park.', why: 'لا نجمع in مع near. نقول: I live near the park.' },
          { en: 'Yes, I am live near the park.', why: 'لا نضع am قبل فعل عادي في المضارع البسيط. نقول: I live…' },
        ],
      },
      {
        them: 'Are you a student, or do you work?', ar: 'أنت طالب ولا تشتغل؟',
        options: [
          { en: "I'm a student. I study English and maths.", ok: true },
          { en: "I'm student.", why: 'قبل المهنة نضع a: I\'m a student، I\'m a teacher.' },
          { en: "I'm a student. I studying English.", why: 'إما I study (عادةً) أو I\'m studying (الآن). لا تحذف am مع ‑ing.' },
        ],
      },
      {
        them: 'Cool! Oh, the teacher is here. See you after class?', ar: 'حلو! أوه، المعلم وصل. أشوفك بعد الحصة؟',
        options: [
          { en: 'Sure! See you later, Adam.', ok: true },
          { en: 'OK, see you after class!', ok: true },
          { en: 'Good night, Adam.', why: 'Good night نقولها قبل النوم أو آخر الليل، مو في وسط اليوم. قل: See you later!' },
        ],
      },
    ],
    end: { them: 'See you!', ar: 'أشوفك!' },
  },
  {
    id: 'a1-cafe', level: 'A1', hue: 25,
    title: 'At the Café', titleAr: 'في المقهى',
    partner: 'Lily', partnerAr: 'ليلي، موظفة المقهى',
    sceneAr: 'دخلت مقهى صغير وتبي تطلب مشروب وشي تاكله.',
    goalAr: 'اطلب مشروباً وقطعة كيك بأدب، وادفع الحساب.',
    words: ['chocolate', 'large', 'piece', 'cake', 'pay', 'card', 'receipt'],
    turns: [
      {
        them: 'Good morning! What would you like?', ar: 'صباح الخير! وش تحب تطلب؟',
        options: [
          { en: 'Can I have a hot chocolate, please?', ok: true },
          { en: "I'd like a hot chocolate, please.", ok: true },
          { en: 'Give me hot chocolate.', why: 'مفهومة لكنها جافة، وناقصة a. الطلب المؤدب: Can I have…, please? أو I\'d like…' },
        ],
      },
      {
        them: 'Of course. Small or large?', ar: 'أكيد. صغير ولا كبير؟',
        options: [
          { en: 'Large, please.', ok: true },
          { en: 'Yes, please.', why: 'السؤال فيه اختيار (small or large)، فلازم تختار واحداً، مو yes.' },
          { en: 'Largely, please.', why: 'largely ظرف بمعنى «إلى حد كبير». الحجم صفة: large.' },
        ],
      },
      {
        them: 'Anything to eat?', ar: 'تبي شي تاكله؟',
        options: [
          { en: 'Yes, a piece of chocolate cake, please.', ok: true },
          { en: 'Yes, I want eat a cake.', why: 'بعد want يجي to: I want to eat… والأفضل في الطلب: I\'d like…' },
          { en: 'Yes, a cake piece, please.', why: 'نقول a piece of cake، مو a cake piece.' },
        ],
      },
      {
        them: 'Is that for here or to go?', ar: 'تاكله هنا ولا سفري؟',
        options: [
          { en: 'For here, please.', ok: true },
          { en: 'To go, please.', ok: true },
          { en: 'I go, please.', why: 'to go معناها «سفري / آخذه معي». أما I go فمعناها «أنا أذهب».' },
        ],
      },
      {
        them: "That's seven pounds fifty, please.", ar: 'الحساب سبعة جنيهات ونص، لو سمحت.',
        options: [
          { en: 'Here you are. Can I pay by card?', ok: true },
          { en: 'How many is it?', why: 'السعر قالته لك. وللسؤال عن السعر نقول How much…؟ أما How many فللأشياء المعدودة.' },
          { en: 'Here you are. Can I pay in card?', why: 'نقول pay by card أو pay in cash.' },
        ],
      },
      {
        them: "Sure. Here's your receipt. Enjoy!", ar: 'أكيد. هذا الإيصال. بالعافية!',
        options: [
          { en: 'Thank you! Have a nice day.', ok: true },
          { en: "You're welcome!", why: 'You\'re welcome رد على Thank you. هي ما شكرتك، أنت اللي تشكرها.' },
          { en: 'Sorry!', why: 'ما في سبب للاعتذار. لما أحد يعطيك شيئاً قل: Thank you!' },
        ],
      },
    ],
    end: { them: 'You too! Bye!', ar: 'وأنت بعد! مع السلامة!' },
  },

  // ───────────── A2 ─────────────
  {
    id: 'a2-directions', level: 'A2', hue: 140,
    title: 'Finding the Museum', titleAr: 'الطريق إلى المتحف',
    partner: 'Emma', partnerAr: 'إيما، من سكان المدينة',
    sceneAr: 'أنت سائح في مدينة جديدة وتدوّر على متحف العلوم. امرأة في الشارع لاحظت إنك ضايع.',
    goalAr: 'اسأل عن الطريق بأدب، وافهم الاتجاهات، واشكرها.',
    words: ['museum', 'straight', 'turn', 'left', 'far', 'opposite', 'library', 'helpful'],
    turns: [
      {
        them: 'You look lost. Can I help you?', ar: 'شكلك ضايع. أقدر أساعدك؟',
        options: [
          { en: 'Yes, please. Could you tell me where the science museum is?', ok: true },
          { en: 'Yes. Where the science museum is?', why: 'في السؤال المباشر نقدّم is: Where is the science museum?' },
          { en: 'Yes, please. Could you tell me where is the science museum?', why: 'بعد Could you tell me يرجع الترتيب العادي: where the museum is.' },
        ],
      },
      {
        them: 'Sure. Go straight on and turn left at the traffic lights.', ar: 'أكيد. امشِ على طول ولف يسار عند الإشارة.',
        options: [
          { en: 'Left at the traffic lights. Is it far from here?', ok: true },
          { en: 'Left at the traffic lights. Is it far of here?', why: 'نقول far from، مو far of.' },
          { en: 'OK, right at the traffic lights.', why: 'قالت left (يسار)، مو right (يمين). انتبه للاتجاهات!' },
        ],
      },
      {
        them: "No, it's about ten minutes on foot. It's opposite the big library.", ar: 'لا، تقريباً عشر دقايق مشي. هو مقابل المكتبة الكبيرة.',
        options: [
          { en: 'Great. So I can walk there.', ok: true },
          { en: 'Great. So I must to walk there.', why: 'بعد must يجي الفعل مباشرة بدون to: I must walk.' },
          { en: 'Great. So I can walking there.', why: 'بعد can يجي الفعل في صورته الأساسية: can walk.' },
        ],
      },
      {
        them: 'Yes. If you get lost, just ask someone for the library.', ar: 'إيه. وإذا ضعت، اسأل أي أحد عن المكتبة.',
        options: [
          { en: "Thanks a lot. You've been very helpful.", ok: true },
          { en: 'Thanks a lot. You are very helpfully.', why: 'helpfully ظرف. بعد are نحتاج صفة: helpful.' },
          { en: 'No problem.', why: 'No problem رد على الشكر أو الاعتذار. هنا أنت اللي لازم تشكرها.' },
        ],
      },
      {
        them: "You're welcome. Enjoy the museum!", ar: 'العفو. استمتع بالمتحف!',
        options: [
          { en: 'Thank you. Have a good day!', ok: true },
          { en: 'Thank you. I will enjoy with the museum.', why: 'enjoy يأخذ المفعول مباشرة بدون with: enjoy the museum.' },
          { en: 'You too enjoy.', why: 'تركيب غير طبيعي. يكفي: Thanks! Have a good day!' },
        ],
      },
    ],
    end: { them: 'Bye!', ar: 'مع السلامة!' },
  },
  {
    id: 'a2-jacket', level: 'A2', hue: 330,
    title: 'Buying a Jacket', titleAr: 'شراء جاكيت',
    partner: 'Tom', partnerAr: 'توم، موظف في محل ملابس',
    sceneAr: 'أنت في محل ملابس تدوّر على جاكيت للشتاء.',
    goalAr: 'اطلب المقاس المناسب، جرّب الجاكيت، واشترِه.',
    words: ['jacket', 'warm', 'size', 'medium', 'try', 'smaller', 'sale', 'fit'],
    turns: [
      {
        them: 'Hello! Are you looking for anything special?', ar: 'أهلاً! تدوّر على شي معيّن؟',
        options: [
          { en: "Yes, I'm looking for a warm jacket.", ok: true },
          { en: 'Yes, I look for a warm jacket.', why: 'للشيء اللي تسويه الحين نستخدم المضارع المستمر: I\'m looking for…' },
          { en: "Yes, I'm looking a warm jacket.", why: 'look for = يدوّر على. لا تنسَ for.' },
        ],
      },
      {
        them: 'These jackets are new. What size are you?', ar: 'هذي الجاكيتات جديدة. وش مقاسك؟',
        options: [
          { en: "I'm usually a medium.", ok: true },
          { en: 'My size is middle.', why: 'المقاس الوسط اسمه medium، مو middle.' },
          { en: 'I usually am a medium.', why: 'الظرف usually يجي بعد am: I\'m usually a medium.' },
        ],
      },
      {
        them: "Here's a medium in black. Would you like to try it on?", ar: 'تفضّل مقاس وسط بالأسود. تحب تجرّبه؟',
        options: [
          { en: 'Yes, please. Where are the changing rooms?', ok: true },
          { en: 'Yes, please. Where are the changing rooms in?', why: 'لا نحتاج in في آخر السؤال: Where are the changing rooms?' },
          { en: 'Yes, I would like to try on it.', why: 'مع الضمائر (it / them) نضعها بين الفعل وon: try it on.' },
        ],
      },
      {
        them: 'So, how is it?', ar: 'ها، كيف هو؟',
        options: [
          { en: "It's a bit too big. Do you have a smaller one?", ok: true },
          { en: "It's too much big.", why: 'نقول too big أو a bit too big، بدون much.' },
          { en: 'Do you have a more small one?', why: 'الصفات القصيرة نقارنها بإضافة ‑er: smaller، مو more small.' },
        ],
      },
      {
        them: "Here's a small. And it's on sale today: forty-five dollars.", ar: 'تفضّل مقاس صغير. وعليه تخفيض اليوم: خمسة وأربعين دولار.',
        options: [
          { en: "Perfect, it fits well. I'll take it.", ok: true },
          { en: "Perfect, it fits good. I'll take it.", why: 'مع الأفعال نستخدم الظرف well، مو الصفة good: it fits well.' },
          { en: 'Perfect. I take it.', why: 'للقرار اللي تاخذه في نفس اللحظة نستخدم will: I\'ll take it.' },
        ],
      },
    ],
    end: { them: 'Great choice! You can pay at the front.', ar: 'اختيار ممتاز! تقدر تدفع عند الكاشير.' },
  },

  // ───────────── B1 ─────────────
  {
    id: 'b1-doctor', level: 'B1', hue: 190,
    title: "At the Doctor's", titleAr: 'عند الطبيب',
    partner: 'Dr Patel', partnerAr: 'د. باتيل، طبيبة عامة',
    sceneAr: 'عندك كحة والتهاب في الحلق من كم يوم، ورحت للعيادة.',
    goalAr: 'اشرح أعراضك ومن متى بدأت، وافهم نصيحة الطبيبة.',
    words: ['cough', 'sore', 'throat', 'temperature', 'medicine', 'allergic', 'rest', 'infection'],
    turns: [
      {
        them: 'Good afternoon. What seems to be the problem?', ar: 'مساء الخير. وش المشكلة؟',
        options: [
          { en: "I've had a bad cough and a sore throat for three days.", ok: true },
          { en: 'I have a bad cough since three days.', why: 'لشيء بدأ ولا زال مستمراً نستخدم المضارع التام: I\'ve had… ومع المدة نقول for three days.' },
          { en: "I've had a bad cough since three days.", why: 'since تجي مع نقطة بداية (since Monday). مع المدة نستخدم for: for three days.' },
        ],
      },
      {
        them: 'I see. Do you have a temperature?', ar: 'فاهمة. عندك حرارة؟',
        options: [
          { en: 'Yes, I felt hot last night, and my head hurts.', ok: true },
          { en: 'Yes, I feel hot yesterday night.', why: 'للماضي نستخدم felt، ونقول last night مو yesterday night.' },
          { en: 'Yes, I have hot and my head hurts.', why: 'نقول I have a temperature أو I feel hot، مو I have hot.' },
        ],
      },
      {
        them: 'Are you taking any medicine at the moment?', ar: 'تاخذ أي دوا حالياً؟',
        options: [
          { en: "Just some painkillers. I'm not allergic to anything.", ok: true },
          { en: "Just some painkillers. I'm not allergic from anything.", why: 'نقول allergic to، مو allergic from.' },
          { en: "No, I don't take any medicine at the moment.", why: 'مع at the moment نستخدم المضارع المستمر: I\'m not taking any medicine.' },
        ],
      },
      {
        them: 'It looks like a throat infection. You should drink plenty of water and rest.', ar: 'يبدو أنه التهاب في الحلق. لازم تشرب ماء كثير وترتاح.',
        options: [
          { en: 'Should I stay at home from work?', ok: true },
          { en: 'Do I should stay at home?', why: 'مع should لا نستخدم do. السؤال: Should I stay…?' },
          { en: 'Should I to stay at home?', why: 'بعد should يجي الفعل بدون to: Should I stay…?' },
        ],
      },
      {
        them: "Yes, for two days. If you don't feel better by Friday, come back and see me.", ar: 'إيه، يومين. وإذا ما تحسّنت قبل الجمعة، ارجع لي.',
        options: [
          { en: "All right. If I don't feel better, I'll come back on Friday.", ok: true },
          { en: "All right. If I won't feel better, I'll come back.", why: 'بعد if لا نستخدم will للمستقبل: If I don\'t feel better…' },
          { en: 'OK. I will come back at Friday.', why: 'مع أيام الأسبوع نستخدم on: on Friday.' },
        ],
      },
    ],
    end: { them: 'Good. I hope you feel better soon.', ar: 'تمام. أتمنى لك الشفاء العاجل.' },
  },
  {
    id: 'b1-hotel', level: 'B1', hue: 260,
    title: 'A Problem at the Hotel', titleAr: 'مشكلة في الفندق',
    partner: 'Sofia', partnerAr: 'صوفيا، موظفة الاستقبال',
    sceneAr: 'وصلت الفندق بعد رحلة طويلة، وطلعت مشكلة في الحجز وبعدين في الغرفة.',
    goalAr: 'سجّل دخولك، واشرح المشكلة بأدب، واطلب حلاً.',
    words: ['reservation', 'book', 'confirmation', 'floor', 'breakfast', 'include', 'prefer', 'fix'],
    turns: [
      {
        them: 'Good evening, welcome to the Riverside Hotel. How can I help you?', ar: 'مساء الخير، أهلاً بك في فندق ريفرسايد. كيف أخدمك؟',
        options: [
          { en: 'Hi, I have a reservation under the name {name}.', ok: true },
          { en: 'Hi, I did a reservation in the name {name}.', why: 'نقول make a reservation (مو do)، والأشهر: I have a reservation under the name…' },
          { en: 'Hi, I want check in.', why: 'بعد want يجي to: I want to check in، والأكثر أدباً: I\'d like to check in.' },
        ],
      },
      {
        them: "Let me see... I'm sorry, I can't find your booking. When did you book?", ar: 'خلني أشوف... آسفة، ما لقيت حجزك. متى حجزت؟',
        options: [
          { en: "I booked it online two weeks ago. Here's the confirmation email.", ok: true },
          { en: 'I have booked it online two weeks ago.', why: 'مع وقت محدد في الماضي (two weeks ago) نستخدم الماضي البسيط: I booked.' },
          { en: 'I booked it online before two weeks.', why: 'نقول two weeks ago. أما before two weeks فترجمة حرفية من «قبل أسبوعين».' },
        ],
      },
      {
        them: 'Ah, here it is. Your name was spelled differently. Room 304, on the third floor.', ar: 'آه، هذا هو. اسمك كان مكتوب بطريقة ثانية. غرفة 304 في الدور الثالث.',
        options: [
          { en: 'Thank you. Is breakfast included?', ok: true },
          { en: 'Thank you. Is the breakfast include?', why: 'نستخدم اسم المفعول included: Is breakfast included?' },
          { en: 'Thank you. Does breakfast included?', why: 'مع included نستخدم is، مو does: Is breakfast included?' },
        ],
      },
      {
        them: '(Later, on the phone) Hello, reception. How can I help?', ar: '(بعدين، على التلفون) ألو، الاستقبال. كيف أخدمك؟',
        options: [
          { en: "Hello, this is room 304. The air conditioning isn't working.", ok: true },
          { en: "Hello, here is room 304. The air conditioning isn't working.", why: 'على التلفون نعرّف بأنفسنا بـ this is، مو here is.' },
          { en: "Hello, I am room 304. The air conditioning isn't working.", why: 'أنت مو الغرفة! قل: This is room 304، أو I\'m calling from room 304.' },
        ],
      },
      {
        them: "I'm so sorry about that. I'll send someone up right away. Would you prefer to change rooms?", ar: 'آسفة جداً. بأرسل أحد حالاً. تفضّل تغيّر الغرفة؟',
        options: [
          { en: "If it isn't fixed in half an hour, I'd prefer to move, please.", ok: true },
          { en: "If it won't be fixed in half an hour, I'd prefer to move.", why: 'بعد if لا نستخدم will: If it isn\'t fixed…' },
          { en: 'Yes, I prefer to move. Thank you for your understand.', why: 'بعد your نحتاج اسماً: your understanding.' },
        ],
      },
    ],
    end: { them: "Of course. I'll call you as soon as the technician has checked it.", ar: 'أكيد. بتصل عليك أول ما يشيك الفني عليه.' },
  },

  // ───────────── B2 ─────────────
  {
    id: 'b2-interview', level: 'B2', hue: 45,
    title: 'The Job Interview', titleAr: 'مقابلة العمل',
    partner: 'Ms Carter', partnerAr: 'السيدة كارتر، مديرة الموارد البشرية',
    sceneAr: 'مقابلة لوظيفة منسّق تسويق في شركة دولية.',
    goalAr: 'تكلّم عن خبرتك ونقاط قوتك بثقة، واسأل سؤالاً ذكياً في النهاية.',
    words: ['experience', 'strength', 'manage', 'deadline', 'example', 'challenge', 'client', 'role'],
    turns: [
      {
        them: 'Thanks for coming in. Could you tell me a little about yourself?', ar: 'شكراً على حضورك. ممكن تحكي لنا شوي عن نفسك؟',
        options: [
          { en: "Of course. I've been working in marketing for four years, mainly on social media campaigns.", ok: true },
          { en: 'Of course. I am working in marketing since four years.', why: 'للخبرة المستمرة حتى الآن نقول: I\'ve been working… for four years.' },
          { en: 'Of course. I work in marketing from four years.', why: '«من أربع سنوات» = for four years، ومعها المضارع التام: I\'ve worked / I\'ve been working.' },
        ],
      },
      {
        them: 'What would you say is your greatest strength?', ar: 'وش أكبر نقطة قوة عندك برأيك؟',
        options: [
          { en: "I'm good at managing my time, so I rarely miss a deadline.", ok: true },
          { en: "I'm good in managing my time.", why: 'نقول good at، مو good in.' },
          { en: "I'm good at manage my time.", why: 'بعد حرف الجر at يجي الفعل بصيغة ‑ing: good at managing.' },
        ],
      },
      {
        them: 'Can you give me an example of a difficult situation you handled?', ar: 'تقدر تعطيني مثال على موقف صعب تعاملت معه؟',
        options: [
          { en: 'Last year, our main designer left suddenly, so I reorganised the team and we still launched on time.', ok: true },
          { en: 'Last year, our main designer has left suddenly, so I reorganised the team.', why: 'مع Last year (وقت انتهى) نستخدم الماضي البسيط: left.' },
          { en: 'Last year, our main designer left suddenly, so I made a reorganise of the team.', why: 'reorganise فعل، فنقول مباشرة: I reorganised the team.' },
        ],
      },
      {
        them: 'Why do you want to leave your current job?', ar: 'ليش تبي تترك وظيفتك الحالية؟',
        options: [
          { en: "I'm looking for new challenges and a chance to work with international clients.", ok: true },
          { en: 'Because my manager is terrible and I hate the company.', why: 'لغوياً سليمة، لكن في المقابلات لا تنتقد عملك السابق. ركّز على اللي تدوّر عليه.' },
          { en: "I'm looking for new challenges and a chance for working with international clients.", why: 'بعد a chance نستخدم to + فعل: a chance to work.' },
        ],
      },
      {
        them: 'Do you have any questions for us?', ar: 'عندك أي أسئلة لنا؟',
        options: [
          { en: 'Yes. What would a typical day look like in this role?', ok: true },
          { en: 'Yes. How much is the salary, and how many holidays do I get?', why: 'سؤال مشروع لاحقاً، لكن كأول سؤال يعطي انطباعاً سيئاً. اسأل عن طبيعة العمل أولاً.' },
          { en: 'Yes. What does a typical day looks like in this role?', why: 'بعد does يجي الفعل بدون s: What does a typical day look like?' },
        ],
      },
    ],
    end: { them: "Good question. Let me walk you through it, and we'll be in touch by Friday.", ar: 'سؤال جميل. خلني أشرح لك، وبنتواصل معك قبل الجمعة.' },
  },
  {
    id: 'b2-faulty-laptop', level: 'B2', hue: 0,
    title: 'A Faulty Laptop', titleAr: 'لابتوب فيه عيب',
    partner: 'Daniel', partnerAr: 'دانيال، خدمة العملاء',
    sceneAr: 'اشتريت لابتوب أونلاين قبل أسبوع، والشاشة صارت تطفي فجأة. اتصلت بخدمة العملاء.',
    goalAr: 'اشرح المشكلة بوضوح، واطلب استبدال الجهاز بحزم وأدب.',
    words: ['complain', 'screen', 'battery', 'software', 'repair', 'replacement', 'delivery', 'possible'],
    turns: [
      {
        them: 'Thank you for calling TechWorld. My name is Daniel. How can I help?', ar: 'شكراً لاتصالك بـ TechWorld. معك دانيال. كيف أقدر أساعدك؟',
        options: [
          { en: "Hi Daniel. I'm calling about a laptop I bought from your website last week.", ok: true },
          { en: 'Hi Daniel. I call about a laptop that I have bought last week.', why: 'للمكالمة الحالية: I\'m calling about… ومع last week الماضي البسيط: I bought.' },
          { en: "Hi Daniel. I'm calling for complain about a laptop.", why: 'للهدف نستخدم to + فعل: I\'m calling to complain about…' },
        ],
      },
      {
        them: "I'm sorry to hear that. What seems to be the problem?", ar: 'يؤسفني سماع ذلك. وش المشكلة بالضبط؟',
        options: [
          { en: 'The screen keeps turning off, even when the battery is full.', ok: true },
          { en: 'The screen keeps to turn off, even when the battery is full.', why: 'بعد keep يجي الفعل بـ ‑ing: keeps turning off.' },
          { en: 'The screen is turned off itself all the time.', why: 'نقول: it turns itself off، أو it keeps turning off.' },
        ],
      },
      {
        them: 'Have you tried restarting it or updating the software?', ar: 'جرّبت تعيد تشغيله أو تحدّث البرامج؟',
        options: [
          { en: "Yes, I've already tried both, but nothing has changed.", ok: true },
          { en: "Yes, I've already tried both, but nothing didn't change.", why: 'نفي مزدوج: nothing + didn\'t. قل: nothing changed / nothing has changed.' },
          { en: "Yes, I've already tried both, but it still don't work.", why: 'مع it نستخدم doesn\'t: it still doesn\'t work.' },
        ],
      },
      {
        them: 'I see. In that case, we can repair it. It usually takes about two weeks.', ar: 'فهمت. في هالحالة نقدر نصلّحه، وعادةً ياخذ حوالي أسبوعين.',
        options: [
          { en: "I'd rather not wait that long. Would it be possible to get a replacement instead?", ok: true },
          { en: "I'd rather to not wait that long. Can I get a replacement?", why: 'بعد would rather يجي الفعل بدون to: I\'d rather not wait.' },
          { en: 'Two weeks is too long! Give me a new one now.', why: 'مفهومة لكنها حادة جداً. في خدمة العملاء الطلب المهذب أنجح: Would it be possible to…?' },
        ],
      },
      {
        them: "Let me check... Yes, since it's less than a week old, we can send you a new one.", ar: 'خلني أشيك... إيه، بما إن عمره أقل من أسبوع، نقدر نرسل لك جهاز جديد.',
        options: [
          { en: 'That would be great. How long will the delivery take?', ok: true },
          { en: 'That would be great. How long the delivery will take?', why: 'ترتيب السؤال: How long will the delivery take?' },
          { en: 'That would be great. How much time does the delivery takes?', why: 'بعد does يجي الفعل بدون s: does … take.' },
        ],
      },
    ],
    end: { them: "Two to three working days. I'll also email you a label to return the old one.", ar: 'يومين إلى ثلاثة أيام عمل. وبأرسل لك إيميل فيه ملصق لإرجاع الجهاز القديم.' },
  },

  // ───────────── C1 ─────────────
  {
    id: 'c1-team-meeting', level: 'C1', hue: 280,
    title: 'Disagreeing in a Meeting', titleAr: 'الاعتراض في اجتماع',
    partner: 'Mark', partnerAr: 'مارك، قائد الفريق',
    sceneAr: 'اجتماع فريق. مارك يقترح إطلاق التطبيق الجديد الشهر الجاي، وأنت شايف إن الوقت ما يكفي.',
    goalAr: 'اعترض بأدب، ادعم رأيك بدليل، واقترح حلاً وسطاً.',
    words: ['concern', 'reveal', 'fix', 'reputation', 'damage', 'release', 'feature', 'draft'],
    turns: [
      {
        them: "So, I'm thinking we launch the app next month. Any thoughts?", ar: 'طيب، أفكر نطلق التطبيق الشهر الجاي. وش رأيكم؟',
        options: [
          { en: "I can see why you'd want to move quickly, but I'm a bit concerned about the timeline.", ok: true },
          { en: "That's a bad idea. It's impossible.", why: 'سليمة لغوياً لكنها مباشرة زيادة في بيئة مهنية. ابدأ بتفهّم الرأي ثم اعترض: I can see why…, but…' },
          { en: "I'm agree with the idea, but the timeline worries me.", why: 'agree فعل، فلا نقول I\'m agree. الصحيح: I agree.' },
        ],
      },
      {
        them: 'Concerned? In what way?', ar: 'قلقان؟ من أي ناحية؟',
        options: [
          { en: "Our latest tests revealed several bugs that haven't been fixed yet.", ok: true },
          { en: "Our latest tests revealed several bugs which didn't fix yet.", why: 'الأخطاء ما «تصلّح نفسها»: نحتاج المبني للمجهول، ومع yet المضارع التام: that haven\'t been fixed yet.' },
          { en: 'Our latest tests have revealed last week several bugs.', why: 'مع last week نستخدم الماضي البسيط، والظرف الزمني مكانه آخر الجملة: revealed several bugs last week.' },
        ],
      },
      {
        them: 'But the marketing campaign is already planned. Delaying would cost us.', ar: 'بس حملة التسويق مخطط لها خلاص، والتأجيل بيكلّفنا.',
        options: [
          { en: "That's a fair point. However, launching with bugs could damage our reputation, which would cost us even more.", ok: true },
          { en: "That's a fair point. Despite, launching with bugs could damage our reputation.", why: 'despite لازم بعدها اسم (despite the cost). للربط بين جملتين نستخدم: However,…' },
          { en: "That's a fair point. However, launching with bugs could damage our reputation, what would cost us even more.", why: 'للتعليق على الجملة كاملة نستخدم which، مو what.' },
        ],
      },
      {
        them: 'So what do you suggest?', ar: 'طيب وش تقترح؟',
        options: [
          { en: 'What if we released a smaller version first and added the other features later?', ok: true },
          { en: 'What if we will release a smaller version first?', why: 'بعد What if لا نستخدم will. للاقتراح نستخدم الماضي أو المضارع: What if we released / release…' },
          { en: 'I suggest you to release a smaller version first.', why: 'suggest ما تاخذ «you to». قل: I suggest releasing… أو I suggest (that) we release…' },
        ],
      },
      {
        them: 'Hmm, a soft launch. That could work, actually.', ar: 'ممم، إطلاق تجريبي. ممكن ينفع فعلاً.',
        options: [
          { en: "Great. I'd be happy to draft a plan and share it with the team by Thursday.", ok: true },
          { en: "Great. I'd be happy drafting a plan and sharing it with the team.", why: 'بعد happy يجي to + فعل: I\'d be happy to draft…' },
          { en: "Great. I'll draft a plan and share it to the team until Thursday.", why: 'نقول share with، وللموعد النهائي by Thursday (until = طول المدة إلى).' },
        ],
      },
    ],
    end: { them: "Perfect. Let's go through it on Thursday, then. Thanks for raising this.", ar: 'ممتاز. نراجعها يوم الخميس إذن. شكراً إنك طرحت الموضوع.' },
  },
  {
    id: 'c1-phones-debate', level: 'C1', hue: 100,
    title: 'Debate: Phones in Schools', titleAr: 'نقاش: الجوالات في المدارس',
    partner: 'Professor Hale', partnerAr: 'البروفيسور هيل، يدير حلقة النقاش',
    sceneAr: 'في حلقة نقاش جامعية، والمحاضر يسألك عن رأيك في منع الجوالات في المدارس.',
    goalAr: 'عبّر عن رأي متوازن، واستخدم لغة التحفّظ، وادعم كلامك.',
    words: ['convince', 'ban', 'useful', 'research', 'extent', 'propose', 'require', 'policy'],
    turns: [
      {
        them: 'Let us hear from you. Should phones be banned in schools?', ar: 'خلنا نسمع منك. هل لازم تُمنع الجوالات في المدارس؟',
        options: [
          { en: "Personally, I'm not convinced that a complete ban is the answer.", ok: true },
          { en: "According to me, a complete ban isn't the answer.", why: 'According to me ترجمة حرفية من «حسب رأيي» وما تُستخدم. قل: In my view… أو Personally,…' },
          { en: 'In my opinion, I think phones should be banned completely.', why: 'In my opinion وI think نفس المعنى. استخدم واحدة بس.' },
        ],
      },
      {
        them: 'Interesting. Why not?', ar: 'مثير للاهتمام. ليش لا؟',
        options: [
          { en: "Phones can be useful learning tools, provided they're used under a teacher's supervision.", ok: true },
          { en: "Phones can be useful learning tools, provided they will be used under a teacher's supervision.", why: 'بعد provided (بشرط أن) لا نستخدم will: provided they\'re used…' },
          { en: 'Phones can be usefully learning tools.', why: 'قبل الاسم نحتاج صفة: useful tools، مو usefully.' },
        ],
      },
      {
        them: 'But research suggests phones distract students. How would you respond to that?', ar: 'بس الأبحاث تقول إن الجوالات تشتت الطلاب. وش ردّك؟',
        options: [
          { en: "That's true to some extent, but most of the research looks at free use, not lessons designed around phones.", ok: true },
          { en: "That's true in some extent, but most of the research looks at free use.", why: 'التعبير الثابت: to some extent.' },
          { en: "That's true to some extent, but most of the researches look at free use.", why: 'research اسم غير معدود: the research (بدون s).' },
        ],
      },
      {
        them: 'So what policy would you propose?', ar: 'طيب وش السياسة اللي تقترحها؟',
        options: [
          { en: "I'd propose that phones stay in students' bags by default, but that teachers be allowed to use them for specific tasks.", ok: true },
          { en: "I'd propose that phones to stay in students' bags by default.", why: 'بعد propose that يجي الفعل بصيغته الأساسية بدون to: propose that phones stay…' },
          { en: "I'd propose to stay phones in students' bags by default.", why: 'stay ما ياخذ مفعولاً. قل: I\'d propose that phones stay… أو I\'d propose keeping phones…' },
        ],
      },
      {
        them: 'A balanced approach. Some might say it would be hard to enforce, though.', ar: 'نهج متوازن. بس فيه ناس بيقولون إن تطبيقه صعب.',
        options: [
          { en: "Admittedly, it would require clear rules, but that's true of any policy.", ok: true },
          { en: "Admittedly, it would require clear rules, but that's true of any policies.", why: 'any بمعنى «أي واحد» تاخذ المفرد: any policy.' },
          { en: "Admitted, it would require clear rules, but that's true of any policy.", why: 'الظرف اللي نبدأ فيه الجملة: Admittedly (صحيح أن / لا شك).' },
        ],
      },
    ],
    end: { them: "Well argued. Let's see what the rest of the group thinks.", ar: 'حجة قوية. خلنا نشوف رأي باقي المجموعة.' },
  },
];

export const dialogueById = (id) => DIALOGUES.find((d) => d.id === id) || null;
