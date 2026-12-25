// «المعلومات»: فوائد لغوية مختارة للمتعلم العربي — تُفتح بالنقاط، أو مجاناً كـ«معلومة اليوم».
// الشكل: { id, cat, title, text, ex?: [[english, arabic], …] }. المعرّفات t1…t18 قديمة — لا تغيّرها (محفوظة عند المستخدمين).

export const TIP_CATS = [
  { id: 'mistakes', label: 'أخطاء شائعة عند العرب' },
  { id: 'grammar', label: 'قواعد ببساطة' },
  { id: 'pronunciation', label: 'النطق' },
  { id: 'words', label: 'كلمات وتعابير' },
  { id: 'culture', label: 'ثقافة وآداب' },
  { id: 'origins', label: 'أصل الكلمات' },
  { id: 'learning', label: 'علم التعلّم' },
];
export const catLabel = (id) => TIP_CATS.find((c) => c.id === id)?.label || '';

export const TIPS = [
  // ——— علم التعلّم ———
  { id: 't1', cat: 'learning', title: 'لماذا نبدأ بالكلمات الشائعة؟', text: 'أشهر 1000 عائلة كلمات تغطي تقريباً 75–80% من النصوص الإنجليزية العادية. لهذا تبدأ قوائم مثل Oxford 3000 بالكلمات الأكثر تكراراً: كل كلمة منها تفيدك في نصوص كثيرة.' },
  { id: 't2', cat: 'learning', title: 'أثر الاختبار', text: 'محاولة تذكّر الكلمة — حتى لو أخطأت — تثبّتها أكثر من إعادة قراءتها. لهذا مسار يختبرك بدل أن يعرض عليك الكلمات فقط.' },
  { id: 't3', cat: 'learning', title: 'منحنى النسيان', text: 'في 1885 وجد العالم إبنغهاوس أننا ننسى معظم ما نتعلمه خلال أيام إذا لم نراجعه. المراجعة في الوقت المناسب "تُبطئ" هذا المنحنى في كل مرة — وهذا ما تفعله خوارزمية FSRS.' },
  { id: 't7', cat: 'learning', title: 'قاعدة الـ 98%', text: 'تشير أبحاث Nation وزملائه إلى أن القراءة المريحة تحتاج أن تعرف حوالي 98% من كلمات النص، و95% حد أدنى للفهم. لهذا يعرض لك مسار "تغطية مفرداتك" لكل قصة.' },
  { id: 't11', cat: 'learning', title: 'النوم يثبّت الذاكرة', text: 'الدماغ يرسّخ ما تعلّمته أثناء النوم. مراجعة قصيرة في المساء، ثم نوم جيد، من أفضل العادات لحفظ الكلمات.' },
  { id: 't14', cat: 'learning', title: 'الخلط بين الأسئلة يفيدك', text: 'خلط أنواع الأسئلة والكلمات (Interleaving) يجعل الجلسة أصعب قليلاً، لكنه يحسّن التذكّر على المدى البعيد. لهذا جلسات مسار مختلطة عمداً.' },
  { id: 't18', cat: 'learning', title: 'جمل لا كلمات', text: 'الكلمة التي تتعلمها داخل جملة تتذكرها أسرع وتستخدمها بشكل صحيح. اقرأ جملة المثال بصوت عالٍ بعد كل كلمة جديدة.' },
  { id: 't58', cat: 'learning', title: 'تمرين الظل (Shadowing)', text: 'شغّل مقطعاً قصيراً وكرّر وراء المتكلم مباشرة بنفس السرعة والنغمة، كأنك ظله. يحسّن النطق والطلاقة بسرعة. جرّبه في قسم البودكاست مع سرعة ×0.75.', ex: [['Nice to meet you.', 'تشرفت بمعرفتك.'], ['What do you do for a living?', 'وش تشتغل؟']] },
  { id: 't59', cat: 'learning', title: 'المدخلات المفهومة', text: 'يرى اللغوي ستيفن كراشن أننا نكتسب اللغة لما نفهم محتوى أعلى بقليل من مستوانا. لهذا القصص والبودكاست في مسار مرتبة حسب المستوى: لا سهلة مملة، ولا صعبة محبطة.' },
  { id: 't60', cat: 'learning', title: 'الخوف من الغلط', text: 'كثير من المتعلمين يفهمون كثيراً لكن يخافون يتكلمون. الغلط جزء طبيعي من التعلم، وكل متحدث بطلاقة غلط آلاف المرات. المحادثة مع Gemini في قسم «تحدّث» فرصة تغلط بدون أي إحراج.' },
  { id: 't61', cat: 'learning', title: '20 دقيقة يومياً أفضل من 3 ساعات أسبوعياً', text: 'التعلّم الموزّع على أيام كثيرة أقوى من جلسة طويلة واحدة، لأن الدماغ يحتاج وقتاً بين المراجعات ليرسّخ. لهذا الستريك اليومي في مسار أهم من طول الجلسة.' },

  // ——— أخطاء شائعة ———
  { id: 't16', cat: 'mistakes', title: 'actually ≠ حالياً', text: 'actually تعني "في الحقيقة / فعلياً". أما "حالياً" فهي currently أو at the moment.', ex: [['Actually, I prefer tea.', 'في الحقيقة، أفضّل الشاي.'], ['I am currently working from home.', 'أنا حالياً أشتغل من البيت.']] },
  { id: 't17', cat: 'mistakes', title: 'Do في الأسئلة', text: 'العربية لا تحتاج فعلاً مساعداً في السؤال، لكن الإنجليزية تحتاج: Do you like tea? / Does she work here? — من أكثر الأخطاء شيوعاً عند المتعلمين العرب.', ex: [['Do you speak English?', 'تتكلم إنجليزي؟'], ['Where does he live?', 'وين يسكن؟']] },
  { id: 't19', cat: 'mistakes', title: 'I am agree ✗', text: 'agree فعل، فلا نضع قبله am. قل I agree. ونفس الشيء مع want وlike وknow: I want (مو I am want).', ex: [['I agree with you.', 'أتفق معك.'], ["She doesn't agree.", 'هي ما توافق.']] },
  { id: 't20', cat: 'mistakes', title: 'since وfor وago', text: 'for للمدة، since لنقطة البداية، ago لوقت في الماضي محسوب من الآن. الخطأ الشائع: since three days ✗.', ex: [["I've lived here for three years.", 'ساكن هنا من ثلاث سنوات (مدة).'], ["I've lived here since 2023.", 'ساكن هنا من 2023 (بداية).'], ['I moved here three years ago.', 'انتقلت هنا قبل ثلاث سنوات.']] },
  { id: 't21', cat: 'mistakes', title: 'Open the light ✗', text: 'نقول بالعربي "افتح النور"، لكن بالإنجليزي: turn on (أو switch on) the light، وللإطفاء turn off. ونفس الشيء للمكيف والتلفزيون.', ex: [['Can you turn on the light?', 'تقدر تشغّل النور؟'], ['Turn off the AC, please.', 'طفِّ المكيف لو سمحت.']] },
  { id: 't22', cat: 'mistakes', title: 'He go ✗ — حرف s المنسي', text: 'في المضارع البسيط، مع he وshe وit نضيف s للفعل. من أكثر الأخطاء سماعاً حتى عند المتقدمين.', ex: [['He goes to work by bus.', 'يروح الدوام بالباص.'], ['She speaks three languages.', 'تتكلم ثلاث لغات.'], ['It works!', 'يشتغل!']] },
  { id: 't23', cat: 'mistakes', title: 'married with ✗', text: 'نقول married to مو with. ونقول get married (يتزوج) بدون حرف جر إذا ما ذكرنا الشخص.', ex: [['She is married to a doctor.', 'متزوجة من دكتور.'], ['They got married last year.', 'تزوجوا السنة الماضية.']] },
  { id: 't24', cat: 'mistakes', title: 'discuss about ✗', text: 'discuss يأخذ مفعولاً مباشرة بدون about. لكن talk about صحيحة. ونفس الشيء: enter the room (مو enter to).', ex: [["Let's discuss the plan.", 'خلنا نناقش الخطة.'], ["Let's talk about the plan.", 'خلنا نتكلم عن الخطة.']] },
  { id: 't26', cat: 'mistakes', title: 'informations ✗', text: 'بعض الأسماء لا تُجمع بالإنجليزي مع إنها تُجمع بالعربي: information, advice, news, furniture, homework, luggage. نستخدم some أو a piece of.', ex: [['Can I ask for some information?', 'ممكن أسأل عن معلومات؟'], ['Let me give you a piece of advice.', 'خلني أعطيك نصيحة.']] },
  { id: 't28', cat: 'mistakes', title: 'The life is beautiful ✗', text: 'بالعربي نستخدم "ال" للتعميم (الحياة جميلة)، لكن الإنجليزي ما يضع the في الكلام العام. نستخدم the فقط لشيء محدد.', ex: [['Life is beautiful.', 'الحياة جميلة.'], ['I like coffee.', 'أحب القهوة (عموماً).'], ['The coffee here is great.', 'القهوة هنا (تحديداً) رهيبة.']] },
  { id: 't29', cat: 'mistakes', title: 'My brother he works ✗', text: 'بالعربي نقول "أخوي هو يشتغل"، لكن بالإنجليزي ما نكرر الفاعل بضمير.', ex: [['My brother works in a bank.', 'أخوي يشتغل في بنك.'], ['The teacher was very kind.', 'المعلم كان لطيف مرة.']] },
  { id: 't30', cat: 'mistakes', title: 'الصفة لا تُجمع', text: 'بالإنجليزي الصفة ثابتة مهما كان الاسم مفرداً أو جمعاً، وتأتي قبل الاسم.', ex: [['beautiful flowers', 'ورود جميلة'], ['two big houses', 'بيتين كبار']] },
  { id: 't31', cat: 'mistakes', title: 'said me ✗ — say أم tell؟', text: 'tell يحتاج شخصاً بعده مباشرة (tell me)، وsay ما يحتاج (say something) — وإذا ذكرت الشخص: say to me.', ex: [['He told me the news.', 'قال لي الخبر.'], ['He said hello.', 'قال مرحبا.'], ['What did she say to you?', 'وش قالت لك؟']] },
  { id: 't32', cat: 'mistakes', title: 'bored أم boring؟', text: 'الصفة بـ ed تصف شعورك، وبـ ing تصف الشيء اللي سبب الشعور. I am boring تعني "أنا شخص ممل"!', ex: [['I am bored.', 'أنا طفشان.'], ['The film is boring.', 'الفلم ممل.'], ["I'm interested in history.", 'مهتم بالتاريخ.']] },
  { id: 't25', cat: 'mistakes', title: 'make a photo ✗', text: 'بعض الأفعال تأتي مع كلمات معيّنة: take a photo, take a shower (US) / have a shower (UK), have breakfast, make a mistake, do homework.', ex: [['Can you take a photo of us?', 'تقدر تصوّرنا؟'], ['I have breakfast at seven.', 'أفطر الساعة سبع.']] },

  // ——— قواعد ———
  { id: 't6', cat: 'grammar', title: 'ترتيب الصفات', text: 'نقول a big red car وليس a red big car. الترتيب المعتاد: رأي ← حجم ← عمر ← شكل ← لون ← أصل ← مادة. مثال: a lovely small old round red Italian wooden table.' },
  { id: 't12', cat: 'grammar', title: 'Present Perfect', text: "I have eaten تربط الماضي بالحاضر (النتيجة مهمة الآن: لست جائعاً). أما I ate at 2 o'clock فحدث انتهى في وقت محدد.", ex: [["I've lost my keys.", 'ضيّعت مفاتيحي (ولا زالت ضايعة).'], ['I lost my keys yesterday.', 'ضيّعت مفاتيحي أمس.']] },
  { id: 't33', cat: 'grammar', title: 'will أم going to؟', text: 'going to لخطة قررتها من قبل، وwill لقرار تأخذه الآن أو توقّع عام.', ex: [["I'm going to visit Dubai next week.", 'ناوي أزور دبي الأسبوع الجاي (خطة).'], ["The phone's ringing — I'll get it!", 'الجوال يدق — أنا أرد! (قرار لحظي)']] },
  { id: 't34', cat: 'grammar', title: 'much أم many؟', text: 'many مع الأشياء المعدودة (many books)، وmuch مع غير المعدودة (much water)، وa lot of تنفع للاثنين — وهي الأشهر في الكلام اليومي.', ex: [['How many brothers do you have?', 'كم أخ عندك؟'], ['How much time do we have?', 'كم عندنا وقت؟'], ['I drink a lot of water.', 'أشرب ماء كثير.']] },
  { id: 't35', cat: 'grammar', title: 'المضارع المستمر للمستقبل', text: 'لما يكون عندك موعد مرتب، استخدم المضارع المستمر للحديث عن المستقبل — طبيعي جداً في الكلام.', ex: [["I'm meeting Sara tomorrow.", 'بقابل سارة بكرة.'], ["We're flying to London on Friday.", 'بنسافر لندن الجمعة.']] },
  { id: 't36', cat: 'grammar', title: 'used to', text: 'used to + فعل = عادة في الماضي انتهت. "كنت أ…".', ex: [['I used to play football every day.', 'كنت ألعب كورة كل يوم.'], ["She didn't use to like coffee.", 'ما كانت تحب القهوة.']] },
  { id: 't37', cat: 'grammar', title: 'جمل الشرط', text: 'If + مضارع ← will للشيء المحتمل. If + ماضي ← would للخيال أو المستبعد.', ex: [['If it rains, we will stay home.', 'إذا مطرت بنقعد في البيت.'], ['If I had more time, I would travel.', 'لو عندي وقت أكثر كان سافرت.']] },
  { id: 't38', cat: 'grammar', title: 'ترتيب السؤال', text: 'في السؤال المباشر الفعل المساعد يجي قبل الفاعل. لكن في السؤال غير المباشر (المؤدب) يرجع الترتيب العادي.', ex: [['Where is the station?', 'وين المحطة؟'], ['Could you tell me where the station is?', 'ممكن تقول لي وين المحطة؟']] },
  { id: 't39', cat: 'grammar', title: 'a أم an؟ العبرة بالصوت', text: 'an قبل صوت حركة، وa قبل صوت ساكن — حتى لو الحرف المكتوب غير كذا.', ex: [['an hour', 'ساعة (h صامتة)'], ['a university', 'جامعة (تبدأ بصوت يو)'], ['an MBA', 'ماجستير إدارة (تبدأ بصوت إم)']] },
  { id: 't40', cat: 'grammar', title: 'in وon وat للوقت', text: 'at للساعة واللحظة، on لليوم والتاريخ، in للشهر والسنة والفترات الطويلة. واستثناءات: at night, in the morning.', ex: [["at 5 o'clock", 'الساعة خمس'], ['on Monday', 'يوم الاثنين'], ['in July', 'في يوليو']] },

  // ——— النطق ———
  { id: 't5', cat: 'pronunciation', title: 'صوت P', text: 'العربية ليس فيها صوت P، فيقول كثير من المتعلمين "beoble" بدل people. ضع يدك أمام فمك: مع P تحس بدفعة هواء، ومع B لا.', ex: [['people', 'ناس'], ['park', 'حديقة'], ['happy', 'سعيد']] },
  { id: 't9', cat: 'pronunciation', title: 'الحروف الصامتة', text: 'في knife وknow وwrite كان حرف k وw يُنطقان في الإنجليزية القديمة، ثم سقط نطقهما وبقيت الكتابة. لهذا الإملاء الإنجليزي لا يطابق النطق دائماً.' },
  { id: 't10', cat: 'pronunciation', title: '44 صوتاً و26 حرفاً', text: 'في الإنجليزية حوالي 44 صوتاً (فونيم) لكن 26 حرفاً فقط، فالحرف الواحد قد يُنطق بأكثر من طريقة: a في cat وcake وcar.' },
  { id: 't27', cat: 'pronunciation', title: 'صوت V', text: 'العربية ما فيها V، فتطلع أحياناً F (fery بدل very). ضع أسنانك العلوية على شفتك السفلية وخلّ الصوت يهتز — اهتزاز = V، بدون اهتزاز = F.', ex: [['very', 'جداً'], ['van ≠ fan', 'فان (سيارة) ≠ مروحة'], ['seven', 'سبعة']] },
  { id: 't41', cat: 'pronunciation', title: 'نطق ed في الماضي', text: 'ed تُنطق ثلاث طرق: /t/ بعد أصوات مثل p, k, s, sh, ch (worked)، و/d/ بعد الباقي (played)، و/id/ فقط بعد t وd (wanted). يعني worked حرف واحد زيادة، مو "ووركيد".', ex: [['worked', 'وُرْكت'], ['played', 'بليْد'], ['wanted', 'وانتِد']] },
  { id: 't42', cat: 'pronunciation', title: 'النبرة تغيّر الكلمة', text: 'كل كلمة لها مقطع "منبور" أقوى. PHOtograph ثم phoTOgraphy ثم photoGRAphic — نفس الجذر ونبرات مختلفة. وفي الأسماء والأفعال: a REcord (تسجيل) / to reCORD (يسجّل).' },
  { id: 't43', cat: 'pronunciation', title: 'th: ميزة العربي!', text: 'كثير من الشعوب تعاني مع th، لكن العربي محظوظ: think فيها صوت الثاء، وthis فيها صوت الذال. لا تحوّلها لـ س أو ز.', ex: [['think', 'ثِنك'], ['this', 'ذِس'], ['three', 'ثري']] },
  { id: 't44', cat: 'pronunciation', title: 'الكلام المتصل', text: 'في الكلام السريع تندمج الكلمات: want to ← wanna، going to ← gonna، did you ← didja. ما تحتاج تقولها، بس لازم تفهمها لما تسمعها.', ex: [["I'm gonna call you later.", 'بتصل عليك بعدين.'], ['Do you wanna come?', 'تبي تجي؟']] },
  { id: 't45', cat: 'pronunciation', title: 'ship أم sheep؟', text: 'الحركة القصيرة والطويلة تغيّر المعنى: ship (سفينة) / sheep (خروف)، full (ممتلئ) / fool (أحمق)، live / leave.', ex: [['ship', 'سفينة'], ['sheep', 'خروف'], ['leave', 'يغادر']] },
  { id: 't46', cat: 'pronunciation', title: '"إسْتريت" ✗', text: 'العربي يضيف همزة قبل الكلمات اللي تبدأ بساكنين: "إسكول، إسبرنق". قل الكلمة مباشرة بدون "إ" في البداية.', ex: [['street', 'شارع'], ['school', 'مدرسة'], ['spring', 'ربيع']] },

  // ——— كلمات وتعابير ———
  { id: 't8', cat: 'words', title: 'Make أم Do؟', text: 'make للصنع والإنتاج: make a cake, make a decision, make a mistake. و do للمهام والأنشطة: do homework, do the dishes, do your best.' },
  { id: 't13', cat: 'words', title: 'كلمات بمئات المعاني', text: 'set وrun من أكثر الكلمات معاني في الإنجليزية — لكل منهما مئات المعاني في قاموس أكسفورد الكبير. تعلّم المعنى الأشهر أولاً ثم أضف غيره من السياق.' },
  { id: 't15', cat: 'words', title: 'Phrasal verbs', text: 'give up (يستسلم)، look after (يعتني بـ)، find out (يكتشف). معنى الفعل المركّب غالباً يختلف عن معنى كل كلمة وحدها — تعلّمه كوحدة واحدة.' },
  { id: 't47', cat: 'words', title: 'الكلمات "المتلازمة"', text: 'بعض الكلمات تحب تجي مع بعض (Collocations). نقول heavy rain مو strong rain، وstrong coffee مو heavy coffee. تعلّمها كقطعة واحدة.', ex: [['heavy rain', 'مطر غزير'], ['strong coffee', 'قهوة ثقيلة'], ['make a decision', 'يتخذ قراراً']] },
  { id: 't48', cat: 'words', title: 'get: الفعل السحري', text: 'get من أكثر الأفعال استخداماً في الكلام اليومي، ومعناه يتغيّر حسب اللي بعده.', ex: [['I get up at six.', 'أصحى الساعة ست.'], ['Get on the bus.', 'اركب الباص.'], ['I get along with my boss.', 'متفاهم مع مديري.']] },
  { id: 't49', cat: 'words', title: 'اطلب بأدب', text: 'الطلب المباشر (Give me…) يبدو قاسياً بالإنجليزي. هذه صيغ مؤدبة مرتبة من العادي للرسمي.', ex: [['Can I have a coffee, please?', 'ممكن قهوة لو سمحت؟'], ['Could you help me?', 'ممكن تساعدني؟'], ['Would you mind closing the door?', 'تمانع تسكّر الباب؟']] },
  { id: 't50', cat: 'words', title: 'library ≠ مكتبة لبيع الكتب', text: 'library مكان تستعير منه الكتب، والمحل اللي يبيعها bookshop. وكذلك sensible = عاقل (مو حسّاس — هذي sensitive).', ex: [['I borrowed it from the library.', 'استعرته من المكتبة العامة.'], ['I bought it at a bookshop.', 'اشتريته من مكتبة.']] },
  { id: 't51', cat: 'words', title: 'كلمات تكسب فيها وقت', text: 'المتحدثون الأصليون يستخدمون كلمات "حشو" لما يفكرون. استخدمها بدل السكوت الطويل أو "إممم" العربية.', ex: [['Well, let me think…', 'طيب، خلني أفكر…'], ['You know, I mean…', 'تدري، قصدي…'], ["That's a good question.", 'سؤال حلو.']] },
  { id: 't52', cat: 'words', title: 'السوالف القصيرة (Small talk)', text: 'قبل أي موضوع جدي، الإنجليز يبدؤون بسوالف خفيفة عن اليوم أو الجو أو العطلة. احفظ الردود الجاهزة.', ex: [["How's it going?", 'كيف الحال؟'], ['Not too bad, thanks.', 'تمام، الحمد لله.'], ['How was your weekend?', 'كيف كان الويكند؟']] },
  { id: 't53', cat: 'words', title: 'إيميل رسمي أو ودّي؟', text: 'الإيميل الرسمي يبدأ بـ Dear Mr Smith وينتهي بـ Kind regards، والودّي يبدأ بـ Hi Sam وينتهي بـ Best أو Cheers. ولا تكتب I want في الرسمي — قل I would like.', ex: [['I would like to apply for the position.', 'أود التقدّم للوظيفة.'], ['Kind regards,', 'مع خالص التحية،']] },

  // ——— ثقافة ———
  { id: 't62', cat: 'culture', title: 'please وthank you في كل مكان', text: 'الإنجليز يكثرون please وthank you حتى في الأشياء الصغيرة جداً — مع الكاشير والسائق والنادل. غيابها يُفهم كقلة أدب حتى لو ما قصدت.', ex: [['Could I have the bill, please?', 'ممكن الفاتورة لو سمحت؟'], ['Thanks a lot!', 'مشكور مرة!']] },
  { id: 't63', cat: 'culture', title: 'Sorry لكل شيء', text: 'خصوصاً في بريطانيا، Sorry تُقال كثيراً: للاعتذار، ولطلب الإعادة (Sorry?)، وحتى لما أحد غيرك يصطدم فيك!', ex: [['Sorry? Could you say that again?', 'عفواً؟ ممكن تعيدها؟'], ['Sorry, is this seat taken?', 'لو سمحت، المقعد محجوز؟']] },
  { id: 't64', cat: 'culture', title: 'Mr + اسم العائلة', text: 'نقول Mr Smith مو Mr John. وMs للمرأة بشكل عام (بدون ما تحدد متزوجة أو لا). الطلاب في بريطانيا ينادون المعلم Sir والمعلمة Miss.', ex: [['Good morning, Mr Smith.', 'صباح الخير أستاذ سميث.'], ['Excuse me, Miss!', 'لو سمحتي يا أستاذة!']] },
  { id: 't65', cat: 'culture', title: 'بريطاني أم أمريكي؟', text: 'نفس الشيء له اسمين أحياناً. الاثنين صحيحين، بس حاول تلتزم بنوع واحد.', ex: [['flat / apartment', 'شقة'], ['lift / elevator', 'مصعد'], ['holiday / vacation', 'إجازة'], ['mobile / cell phone', 'جوال']] },
  { id: 't66', cat: 'culture', title: 'لا تسأل عن الراتب والعمر', text: 'في الثقافة الغربية، أسئلة مثل "كم راتبك؟" أو "كم عمرك؟" أو "ليش ما تزوجت؟" تعتبر شخصية جداً مع الغرباء. الجو والرياضة والسفر مواضيع آمنة.' },

  // ——— أصل الكلمات ———
  { id: 't4', cat: 'origins', title: 'كلمات إنجليزية أصلها عربي', text: 'sugar (سُكّر)، coffee (قهوة)، algebra (الجبر)، cotton (قطن)، giraffe (زرافة)، magazine (مخازن)، zero (صِفر). كثير منها وصل للإنجليزية عبر الإيطالية أو الفرنسية أو التركية.' },
  { id: 't54', cat: 'origins', title: 'algorithm = الخوارزمي', text: 'كلمة algorithm جاءت من اسم العالم محمد بن موسى الخوارزمي، وalgebra من كتابه "الجبر والمقابلة". وalchemy من "الكيمياء"، وadmiral من "أمير البحر"، وalcohol من "الكحل".' },
  { id: 't55', cat: 'origins', title: 'أسماء الأيام', text: 'Sunday يوم الشمس، Monday يوم القمر، Saturday يوم زحل (Saturn)، وThursday يوم "ثور" إله الرعد عند شعوب الشمال القديمة، وWednesday يوم "أودين".' },
  { id: 't56', cat: 'origins', title: 'كلمات عربية مخفية', text: 'sofa من "صُفّة"، mattress من "مطرح"، tariff من "تعريف"، monsoon من "موسم"، safari من "سفر" (عبر السواحلية)، lemon من "ليمون". العربية تركت أثراً كبيراً في الإنجليزية!' },
  { id: 't57', cat: 'origins', title: 'colour أم color؟', text: 'البريطاني يكتب colour, centre, organise والأمريكي color, center, organize. في القرن التاسع عشر بسّط نوح وبستر الإملاء الأمريكي في قاموسه. الاثنين صحيحين، ومسار يستخدم البريطاني غالباً.' },
];

export const tipById = (id) => TIPS.find((t) => t.id === id);

/** «معلومة اليوم»: معلومة مقفلة تُختار بثبات حسب التاريخ (نفسها طوال اليوم) */
export function tipOfDay(unlockedIds, dayKey) {
  const locked = TIPS.filter((t) => !unlockedIds.includes(t.id));
  if (!locked.length) return null;
  let hsh = 0;
  for (const c of String(dayKey)) hsh = (hsh * 31 + c.charCodeAt(0)) >>> 0;
  return locked[hsh % locked.length];
}
