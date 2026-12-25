// A2 — الإضافة الثانية (مواقف يومية، أفعال مركبة أساسية، بيت وسفر وصحة)
import { parseWords } from './parse.js';
export default parseWords(`
# basics
above|prep|فوق|There is a lamp above the table.
below|prep|أسفل|The temperature is below zero.
during|prep|أثناء|Don't talk during the film.
until|prep|حتى|The shop is open until ten.
against|prep|ضد|We are playing against a strong team.
through|prep|من خلال|We drove through the desert.
over|prep|فوق، عبر|The plane flew over the city.
into|prep|إلى داخل|He walked into the room.
since|prep|منذ|I have lived here since 2020.
towards|prep|نحو|She ran towards the door.
off|adv|بعيداً، مطفأ|The lights are off.
few|det|قليل (للمعدود)|Few people know this place.
several|det|عدة|I called him several times.
each|det|كل واحد|Each student has a book.
own|adj|خاص بـ|She has her own room.
while|conj|بينما|I listen to music while I cook.
so|conj|لذلك|It was late, so we left.
than|conj|من (للمقارنة)|She is taller than me.
as|conj|كما، بصفة|He works as a driver.
nobody|pron|لا أحد|Nobody was at home.
anybody|pron|أي شخص|Is anybody there?
anything|pron|أي شيء|I didn't buy anything.
somebody|pron|أحدهم|Somebody took my pen.
instead of|prep|بدلاً من|Drink water instead of soda.
because of|prep|بسبب|We stayed home because of the rain.
everybody|pron|الجميع|Everybody enjoyed the party.
centimetre|n|سنتيمتر|The line is ten centimetres long.
kilo|n|كيلو|I bought a kilo of tomatoes.
litre|n|لتر|Buy a litre of milk.
quarter|n|ربع|It is a quarter past six.
double|adj|مزدوج|We need a double room.
# people
electrician|n|كهربائي|We called an electrician.
plumber|n|سبّاك|The plumber fixed the pipe.
hairdresser|n|مصفف شعر|The hairdresser cut my hair.
barber|n|حلّاق|The barber is closed on Mondays.
businessman|n|رجل أعمال|He is a rich businessman.
cleaner|n|عامل نظافة|The cleaner comes every morning.
painter|n|رسّام، صبّاغ|The painter finished the walls.
dancer|n|راقص|She is a good dancer.
baker|n|خبّاز|The baker starts work at four.
butcher|n|جزّار|I bought lamb from the butcher.
firefighter|n|رجل إطفاء|A firefighter saved the cat.
# family
engaged|adj|مخطوب|My sister is engaged.
birth|n|ولادة|What is your date of birth?
# food
bacon|n|لحم مقدد|Some people eat bacon for breakfast.
sausage|n|نقانق|The sausage is very hot.
shrimp|n|روبيان|I ordered rice with shrimp.
cucumber|n|خيار|Put some cucumber in the salad.
lettuce|n|خس|Wash the lettuce well.
cabbage|n|ملفوف|She made cabbage soup.
corn|n|ذرة|We ate corn at the beach.
pumpkin|n|يقطين|This pumpkin is huge.
pineapple|n|أناناس|I like pineapple juice.
cereal|n|رقائق الفطور|I have cereal with cold milk.
pancake|n|بان كيك|He made pancakes for us.
fast food|n|وجبات سريعة|I try not to eat fast food.
bitter|adj|مُر|This coffee is bitter.
sour|adj|حامض|Lemons are sour.
salty|adj|مالح|The soup is too salty.
# home
sheet|n|شرشف، ورقة|Change the sheets on the bed.
toothbrush|n|فرشاة أسنان|I forgot my toothbrush.
toothpaste|n|معجون أسنان|We need more toothpaste.
shampoo|n|شامبو|This shampoo smells nice.
freezer|n|مجمّد|Put the ice in the freezer.
microwave|n|ميكروويف|Heat it in the microwave.
washing machine|n|غسالة|The washing machine is broken.
vacuum cleaner|n|مكنسة كهربائية|The vacuum cleaner is very loud.
air conditioner|n|مكيّف|Turn on the air conditioner.
housework|n|أعمال المنزل|We share the housework.
# travel
traffic light|n|إشارة مرور|Stop at the traffic light.
motorway|n|طريق سريع|The motorway is closed.
petrol|n|بنزين|We need petrol for the car.
petrol station|n|محطة وقود|Is there a petrol station near here?
helicopter|n|مروحية|A helicopter flew over us.
get on|v|يصعد (للحافلة)|Get on the bus here.
get off|v|ينزل (من الحافلة)|Get off at the next stop.
check in|v|يسجّل الدخول|You can check in at two.
check out|v|يسجّل الخروج|We must check out before noon.
set off|v|ينطلق في رحلة|We set off early in the morning.
turn left|phr|لف يساراً|Turn left at the bank.
turn right|phr|لف يميناً|Turn right after the mosque.
go straight|phr|امشِ مستقيماً|Go straight for two minutes.
one-way ticket|n|تذكرة ذهاب|A one-way ticket to Dammam, please.
return ticket|n|تذكرة ذهاب وعودة|I bought a return ticket.
# body
elbow|n|مرفق|I hit my elbow on the door.
wrist|n|معصم|She broke her wrist.
toothache|n|ألم أسنان|I had a toothache last night.
stomach ache|n|ألم معدة|He has a stomach ache.
get better|v|يتحسّن|I hope you get better soon.
lie down|v|يستلقي|Lie down for a few minutes.
# nature
lightning|n|برق|I saw lightning in the sky.
giraffe|n|زرافة|A giraffe has a long neck.
turtle|n|سلحفاة|The turtle walks slowly.
frog|n|ضفدع|A frog jumped into the water.
mosquito|n|بعوضة|A mosquito bit me.
ant|n|نملة|There are ants in the sugar.
# shopping
credit card|n|بطاقة ائتمان|Do you take credit cards?
gloves|n|قفازات|Wear gloves in the snow.
boots|n|جزمة|I need new boots.
sunglasses|n|نظارة شمسية|Where are my sunglasses?
try on|v|يقيس (ملابس)|Can I try on this jacket?
put on|v|يلبس|Put on your shoes.
take off|v|يخلع، تقلع|Take off your coat.
pick up|v|يلتقط، يأخذ|Can you pick up some milk?
window shopping|n|التفرّج على المحلات|We went window shopping.
# work
part-time|adj|بدوام جزئي|I have a part-time job.
full-time|adj|بدوام كامل|She works full-time.
day off|n|يوم إجازة|Friday is my day off.
fill in|v|يعبّئ (نموذجاً)|Please fill in this form.
# school
scissors|n|مقص|Can I borrow your scissors?
glue|n|غراء|Use glue to fix it.
look up|v|يبحث عن (كلمة)|Look up the word in a dictionary.
hand in|v|يسلّم (الواجب)|Hand in your homework tomorrow.
# actions
hurry up|v|يستعجل|Hurry up, we are late.
look for|v|يبحث عن|I have to look for my keys.
look after|v|يعتني بـ|Can you look after my cat?
come back|v|يعود|Come back soon.
go out|v|يخرج|I don't go out on weekdays.
give back|v|يُرجع|Please give back my book.
grow up|v|يكبر|I want to be a pilot when I grow up.
find out|v|يكتشف|I need to find out his name.
write down|v|يدوّن|Write down my number.
throw away|v|يرمي في القمامة|Don't throw away the box.
turn up|v|يرفع الصوت|Turn up the radio, please.
turn down|v|يخفض الصوت|Turn down the music.
run away|v|يهرب|The cat may run away.
go on|v|يستمر، يحدث|Please go on with your story.
wake somebody up|phr|يوقظ أحداً|Don't wake somebody up at midnight.
have a look|phr|ألقِ نظرة|Can I have a look at it?
take a photo|phr|يلتقط صورة|Can you take a photo of us?
have fun|phr|يستمتع|Have fun at the party.
make a mistake|phr|يرتكب خطأ|It is normal to make a mistake.
# feelings
miss you|phr|أشتاق لك|Come home soon. I miss you.
laugh at|v|يضحك على|Please don't laugh at me.
# describing
well-known|adj|معروف|He is a well-known singer.
# science
charger|n|شاحن|Can I use your charger?
headphones|n|سماعات رأس|I listen with headphones.
plug in|v|يوصّل بالكهرباء|Plug in the charger.
log in|v|يسجّل الدخول|Log in with your email.
# communication
What's the matter?|phr|ما المشكلة؟|You look sad. What's the matter?
Never mind|phr|لا بأس، لا يهم|Never mind, we can try again.
Good luck|phr|حظاً موفقاً|Good luck in your exam.
Take care|phr|اعتنِ بنفسك|Bye, take care.
Congratulations|excl|مبروك|Congratulations on your new job!
How about|phr|ما رأيك بـ|How about a cup of tea?
by the way|phr|على فكرة|By the way, Ali called you.
at the moment|phr|في هذه اللحظة|He is busy at the moment.
for example|phr|على سبيل المثال|I like fruit, for example, apples.
at least|phr|على الأقل|Sleep at least seven hours.
at last|phr|أخيراً|At last, the bus is here.
right now|phr|الآن حالاً|I can't talk right now.
as soon as possible|phr|في أقرب وقت ممكن|Call me as soon as possible.
on foot|phr|سيراً على الأقدام|We went there on foot.
on time|phr|في الموعد|The train was on time.
in a hurry|phr|مستعجل|Sorry, I am in a hurry.
`);
