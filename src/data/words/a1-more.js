// A1 — الإضافة الثانية (أرقام، حروف جر، بيت، طعام، أفعال يومية)
import { parseWords } from './parse.js';
export default parseWords(`
# basics
one|num|واحد|I have one brother.
two|num|اثنان|She has two cats.
three|num|ثلاثة|We need three chairs.
four|num|أربعة|The table has four legs.
five|num|خمسة|There are five people in my family.
six|num|ستة|I wake up at six.
seven|num|سبعة|A week has seven days.
eight|num|ثمانية|The shop closes at eight.
nine|num|تسعة|School starts at nine.
ten|num|عشرة|Count to ten.
eleven|num|أحد عشر|My son is eleven years old.
twelve|num|اثنا عشر|There are twelve months in a year.
thirteen|num|ثلاثة عشر|She is thirteen today.
fourteen|num|أربعة عشر|The trip takes fourteen days.
fifteen|num|خمسة عشر|Wait fifteen minutes, please.
sixteen|num|ستة عشر|He left school at sixteen.
seventeen|num|سبعة عشر|There are seventeen students here.
eighteen|num|ثمانية عشر|You can drive at eighteen.
nineteen|num|تسعة عشر|I am nineteen years old.
twenty|num|عشرون|The ticket costs twenty riyals.
thirty|num|ثلاثون|My father is thirty years older than me.
forty|num|أربعون|It takes forty minutes by bus.
fifty|num|خمسون|I have fifty riyals.
sixty|num|ستون|An hour has sixty minutes.
seventy|num|سبعون|My grandfather is seventy.
eighty|num|ثمانون|The car is going at eighty.
ninety|num|تسعون|Only ninety people came.
zero|num|صفر|The temperature is zero today.
and|conj|و|I like tea and coffee.
but|conj|لكن|It is small but nice.
or|conj|أو|Do you want tea or juice?
because|conj|لأن|I am happy because you are here.
if|conj|إذا|Call me if you need help.
when|conj|عندما|I smile when I see her.
then|adv|ثم|Wash your hands, then eat.
too|adv|أيضاً|I like it too.
also|adv|أيضاً|She also speaks French.
only|adv|فقط|I have only one key.
very|adv|جداً|It is very cold today.
again|adv|مرة أخرى|Please say it again.
here|adv|هنا|Come here, please.
there|adv|هناك|Put the bag there.
where|adv|أين|Where is my phone?
why|adv|لماذا|Why are you late?
how|adv|كيف|How do you make tea?
yes|excl|نعم|Yes, I am ready.
no|excl|لا|No, thank you.
hi|excl|مرحباً|Hi, how are you?
OK|excl|حسناً|OK, let's go.
all|det|كل|All the children are asleep.
some|det|بعض|I need some water.
any|det|أيّ|Do you have any questions?
many|det|كثير (للمعدود)|There are many cars here.
much|det|كثير (لغير المعدود)|We don't have much time.
more|det|أكثر|Can I have more rice?
other|det|آخر|Where is my other shoe?
another|det|آخر، إضافي|Can I have another cup?
every|det|كل|I walk every day.
both|det|كلا|Both answers are right.
something|pron|شيء ما|I want to tell you something.
nothing|pron|لا شيء|There is nothing in the box.
everything|pron|كل شيء|Everything is ready.
someone|pron|شخص ما|Someone is at the door.
everyone|pron|الجميع|Everyone likes pizza.
what|pron|ماذا|What is this?
who|pron|من|Who is that man?
in|prep|في|The milk is in the fridge.
on|prep|على|Your book is on the desk.
at|prep|عند، في|She is at school.
under|prep|تحت|The cat is under the bed.
with|prep|مع|Come with me.
without|prep|بدون|I drink tea without sugar.
from|prep|من|He is from Egypt.
to|prep|إلى|We go to the park on Fridays.
for|prep|لأجل|This gift is for you.
of|prep|من (للإضافة)|I want a glass of water.
about|prep|عن|Tell me about your family.
before|prep|قبل|Wash your hands before lunch.
after|prep|بعد|I sleep after lunch.
between|prep|بين|Sit between Ali and Omar.
next to|prep|بجانب|The bank is next to the school.
in front of|prep|أمام|The car is in front of the house.
# people
Mr|n|السيد|Mr Ali is my teacher.
Mrs|n|السيدة|Mrs Khan lives next door.
classmate|n|زميل صف|My classmate helps me.
# family
mum|n|ماما|My mum makes good soup.
dad|n|بابا|My dad drives to work.
grandma|n|جدة|Grandma tells us stories.
grandpa|n|جد|Grandpa has a white beard.
parents|n|والدان|My parents are at home.
twin|n|توأم|She has a twin sister.
# food
grapes|n|عنب|The grapes are sweet.
mango|n|مانجو|A mango is my favourite fruit.
cream|n|كريمة|I like cake with cream.
ice cream|n|آيس كريم|The children want ice cream.
# home
living room|n|غرفة المعيشة|We watch TV in the living room.
TV|n|تلفاز|The TV is very loud.
# time
noon|n|الظهر|Let's meet at noon.
o'clock|adv|الساعة (تماماً)|It is five o'clock.
always|adv|دائماً|She always smiles.
often|adv|غالباً|I often read at night.
sometimes|adv|أحياناً|We sometimes eat fish.
never|adv|أبداً|He never drinks coffee.
once|adv|مرة واحدة|I go there once a week.
# places
mall|n|مركز تسوق|Let's go to the mall.
swimming pool|n|مسبح|The hotel has a swimming pool.
# travel
bicycle|n|دراجة|He goes to school by bicycle.
# school
eraser|n|ممحاة|I need an eraser.
alphabet|n|أبجدية|The English alphabet has 26 letters.
# body
toe|n|إصبع القدم|I hurt my toe.
# describing
same|adj|نفس|We have the same bag.
# actions
wake up|v|يستيقظ|I wake up at six.
get up|v|ينهض من السرير|I get up early on Sundays.
sit down|v|يجلس|Sit down, please.
stand up|v|يقف|Stand up, everyone.
do|v|يفعل|I do my homework after school.
say|v|يقول|Say your name.
turn on|v|يشغّل|Turn on the TV.
turn off|v|يطفئ|Turn off the light.
have|v|يملك|I have a car.
get|v|يحصل على|I get a lot of emails.
# communication
How are you?|phr|كيف حالك؟|Hello, how are you?
Good morning|phr|صباح الخير|Good morning, everyone.
Good night|phr|تصبح على خير|Good night, sleep well.
See you later|phr|أراك لاحقاً|I have to go. See you later.
Excuse me|phr|لو سمحت|Excuse me, where is the station?
You're welcome|phr|عفواً|Thank you. You're welcome.
Nice to meet you|phr|سعدت بلقائك|Hello Sara, nice to meet you.
What time is it?|phr|كم الساعة؟|What time is it? It is ten.
How old are you?|phr|كم عمرك؟|How old are you? I am twelve.
of course|phr|طبعاً|Can I sit here? Yes, of course.
a lot of|phr|الكثير من|She has a lot of friends.
I don't know|phr|لا أعرف|Where is he? I don't know.
Happy birthday|phr|عيد ميلاد سعيد|Happy birthday, Omar!
`);
