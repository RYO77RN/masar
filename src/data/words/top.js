// كلمات من «أشهر 3000 كلمة» ما كانت في المستويات: أدوات وضمائر (the وyou وcan) وكلمات شائعة نقصت.
// ليست في وحدات المسار ولا في عدد كلمات المستوى، فما يتغيّر تقدّم أحد. مكانها قسم /top فقط (engine/top.js)
import { parseWords } from './parse.js';

export default {
  A1: parseWords(`
# basics
the|det|الـ (أداة التعريف)|Open the door, please.
be|v|يكون، ومنها am وis وare|I want to be a doctor.
a|det|أداة النكرة: كتاب، باب|I have a brother.
an|det|أداة النكرة قبل حرف علة|I eat an orange every day.
I|pron|أنا|I like coffee.
me|pron|ـني، لي (مفعول به)|Please help me.
my|det|ـي: كتابي، بيتي|This is my book.
you|pron|أنت، أنتم|Are you ready?
your|det|ـك: كتابك، بيتك|What is your name?
he|pron|هو|Is he your father?
him|pron|ـه، له (مفعول به)|I saw him yesterday.
his|det|ـه: كتابه، بيته|I know his brother.
she|pron|هي|Is she your sister?
her|det|ـها: كتابها، بيتها|I like her idea.
it|pron|هو أو هي لغير العاقل|I like it.
its|det|ـه أو ـها لغير العاقل|The cat is drinking its milk.
we|pron|نحن|Can we go home now?
us|pron|ـنا، لنا (مفعول به)|Come with us.
our|det|ـنا: كتابنا، بيتنا|This is our house.
they|pron|هم، هن|Where do they live?
them|pron|ـهم، لهم (مفعول به)|I know them well.
their|det|ـهم: كتابهم، بيتهم|I know their father.
this|det|هذا، هذه|This is my room.
that|det|ذلك، تلك|Who is that man?
these|det|هؤلاء، هذه للجمع|These shoes are new.
those|det|أولئك، تلك للجمع|Who are those men?
not|adv|ليس، لا للنفي|I am not hungry.
can|modal|يستطيع، يمكن|I can swim.
will|modal|سوف|I will call you tomorrow.
must|modal|يجب، لا بد|You must stop here.
may|modal|قد، من المسموح أن|It may rain today.
which|det|أيّ، أيهما|Which bag is yours?
by|prep|بواسطة، بجانب|We go to school by bus.
up|adv|إلى أعلى|Look up at the sky.
down|adv|إلى أسفل|Please put the box down.
out|adv|إلى الخارج|She went out at six.
just|adv|فقط، للتو|I just need five minutes.
most|det|معظم، الأكثر|Most children like games.
lot|n|كمية كبيرة، الكثير|We have a lot of time.
little|adj|صغير، قليل|They have a little house.
# time
May|n|مايو|My birthday is in May.
`),
  A2: parseWords(`
# basics
would|modal|يودّ، كان سوف (بأدب أو افتراض)|Would you like some tea?
could|modal|كان يستطيع، هل يمكن (بأدب)|Could you help me, please?
should|modal|ينبغي، من الأفضل أن|You should sleep early.
might|modal|ربما، قد (احتمال أضعف)|We might go to the beach.
shall|modal|هل نفعل؟ (للاقتراح)|Shall we start now?
such|det|مثل هذا، إلى هذا الحد|It was such a nice day.
less|det|أقل|I eat less sugar now.
ever|adv|في أي وقت مضى|Have you ever seen a whale?
onto|prep|إلى فوق الشيء|The cat jumped onto the table.
anyone|pron|أي أحد|Does anyone have a pen?
myself|pron|نفسي، بنفسي|I fixed the bike myself.
yourself|pron|نفسك، بنفسك|Did you hurt yourself?
himself|pron|نفسه، بنفسه|He made the cake himself.
herself|pron|نفسها، بنفسها|She taught herself to cook.
itself|pron|نفسه لغير العاقل|The door closed by itself.
ourselves|pron|أنفسنا، بأنفسنا|We painted the house ourselves.
themselves|pron|أنفسهم، بأنفسهم|The children dressed themselves.
yeah|excl|إيه، نعم (في الكلام العادي)|Yeah, I know him.
# media
post|n|منشور، بريد|Her post got many comments.
ad|n|إعلان قصير|I saw an ad for this phone.
# describing
dear|adj|عزيز، غالٍ|She is a dear friend of mine.
# actions
net|n|شبكة|The ball went into the net.
`),
  B1: parseWords(`
# basics
though|conj|مع أن، رغم أن|She came, though she was tired.
whether|conj|ما إذا كان، سواء|I don't know whether he is coming.
least|det|الأقل|She spent the least money.
either|det|أحد الاثنين، أي منهما|You can take either road.
neither|det|ولا واحد من الاثنين|Neither answer is right.
nor|conj|ولا (بعد نفي)|Neither my father nor my uncle smokes.
firstly|adv|أولاً، في البداية|Firstly, let me thank you all.
secondly|adv|ثانياً|Secondly, the room is too small.
previously|adv|سابقاً، من قبل|She previously worked in a bank.
possibly|adv|ربما، من المحتمل|He is possibly the best player in the team.
# actions
affect|v|يؤثر في|The heat can affect your sleep.
# describing
actual|adj|فعلي، حقيقي|The actual price was much lower.
strongly|adv|بقوة، بشدة|I strongly agree with you.
equally|adv|بالتساوي، بنفس القدر|Share the money equally.
perfectly|adv|تماماً، بإتقان|The shoes fit perfectly.
rapidly|adv|بسرعة كبيرة|The city is growing rapidly.
heavily|adv|بغزارة، بكثافة|It rained heavily last night.
successfully|adv|بنجاح|She successfully finished the course.
differently|adv|بشكل مختلف|Every child learns differently.
gently|adv|بلطف، برفق|She gently closed the door.
# science
function|n|وظيفة الشيء، دالة|What is the function of this button?
layer|n|طبقة|A thin layer of dust covered the books.
mode|n|وضع التشغيل، نمط|Switch your phone to silent mode.
# nature
log|n|جذع شجرة مقطوع، سجل|He put another log on the fire.
# people
favour|n|معروف، خدمة لأحد|Can you do me a favour?
# business
dealer|n|تاجر، وكيل بيع|He bought the car from a local dealer.
maker|n|صانع|He is the maker of this table.
`),
  B2: parseWords(`
# describing
necessarily|adv|بالضرورة|Expensive things are not necessarily better.
specifically|adv|تحديداً، بالتحديد|I asked specifically for a quiet room.
significantly|adv|بشكل ملحوظ|Prices have risen significantly.
typically|adv|عادةً، في الغالب|Classes typically last one hour.
respectively|adv|على التوالي|Sami and Omar are ten and twelve respectively.
similarly|adv|بالمثل، بطريقة مشابهة|The two sisters dress similarly.
newly|adv|حديثاً|They moved into a newly built house.
greatly|adv|كثيراً، إلى حد كبير|Your help was greatly appreciated.
dramatically|adv|بشكل كبير ومفاجئ|The weather changed dramatically.
reasonably|adv|بشكل معقول|The food was reasonably cheap.
musical|adj|موسيقي|He comes from a musical family.
rear|n|الجزء الخلفي|The engine is at the rear of the bus.
ease|n|سهولة، راحة|She passed the test with ease.
# society
scheme|n|خطة، مشروع منظَّم|The school has a new reading scheme.
holder|n|حامل الشيء، حائز|He is the holder of the world record.
# business
insure|v|يؤمّن على شيء|You should insure your car.
# actions
pose|v|يشكّل خطراً، يقف للتصوير|Old wires can pose a danger.
compose|v|يؤلّف (نصاً أو قصيدة)|He wants to compose a poem.
`),
  C1: parseWords(`
# abstract
underlie|v|يكمن وراء، يكون أساس الشيء|Strong beliefs underlie his decisions.
constraint|n|قيد، عائق|Time was the main constraint.
faithfully|adv|بإخلاص، بأمانة|He served his country faithfully.
cite|v|يستشهد بمصدر، يقتبس|You must cite your sources in the essay.
`),
};
