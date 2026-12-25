// ترتيب وحدات A1 وA2 (يدوي). كل سطر: العنوان | الكلمات بالترتيب الذي تُعلَّم به.
// كلمة لها أكثر من نوع تُكتب مع نوعها: watch/v . الناقص والمكرر يطبعه build-units.mjs.
export const PLAN = {
  A1: `
التحية والتعارف | hello, hi, name, How are you?, fine, Nice to meet you, Good morning, thanks, thank, please, yes, no, OK, friend, meet, Mr, Mrs, Excuse me, sorry, goodbye
عائلتي | family, mother, father, brother, sister, mum, dad, baby, son, daughter, man, woman, boy, girl, child, parent, have, love, big, small
الأرقام والعمر | number, one, two, three, four, five, six, seven, eight, nine, ten, eleven, twelve, zero, year, old, young, How old are you?, birthday, and
بيتي | house, home, room, door, window, kitchen, bed, table, chair, bedroom, bathroom, live, in, on, under, here, there, open, close, new
أكل وشرب | eat, drink, food, water, bread, rice, milk, tea, coffee, egg, apple, breakfast, lunch, dinner, hungry, thirsty, want, like, good, very
يومي | day, morning, afternoon, evening, night, today, wake up, get up, wash, go, work, school, sleep, time, now, clock, o'clock, What time is it?, early, late
في الصف | teacher, student, class, classroom, book, pen, pencil, paper, desk, bag, read, write, listen, look, say, repeat, word, question, answer, study
أيام الأسبوع | week, Sunday, Monday, Tuesday, Wednesday, Thursday, Friday, Saturday, tomorrow, yesterday, weekend, always, usually, often, sometimes, never, then, too, also, but
الألوان والملابس | colour, red, blue, green, yellow, black, white, brown, pink, grey, purple, clothes, shirt, dress, trousers, shoe, hat, wear, beautiful, nice
في المدينة | city, street, place, shop, hospital, bank, park, restaurant, cafe, hotel, building, where, near, behind, next to, in front of, left, right, turn, walk
المواصلات | car, bus, train, plane, taxi, bike, station, airport, ticket, drive, ride, fly, travel, come, stop, start, fast, slow, from, to
مشاعري | feel, happy, sad, tired, angry, afraid, excited, bored, smile, laugh, cry, why, because, need, help, maybe, sure, really, bad, great
جسمي | body, head, hand, eye, face, hair, nose, mouth, ear, arm, leg, foot, finger, tooth, ill, doctor, long, short, tall, touch
الطقس والفصول | weather, sun, rain, wind, snow, sky, hot, cold, warm, cool, sunny, cloudy, wet, dry, spring, summer, autumn, winter, season, umbrella
الأرقام الكبيرة | thirteen, fourteen, fifteen, sixteen, seventeen, eighteen, nineteen, twenty, thirty, forty, fifty, sixty, seventy, eighty, ninety, hundred, thousand, million, count, many
في السوق | buy, sell, money, price, cost, pay, cheap, expensive, how, much, dollar, market, store, size, large, show, some, any, more, other
الحيوانات | animal, dog, cat, bird, horse, cow, sheep, camel, lion, elephant, monkey, rabbit, fish, duck, snake, mouse, bear, pet, zoo, run
فواكه وخضار | fruit, vegetable, banana, orange, grape, grapes, lemon, strawberry, mango, potato, tomato, carrot, onion, salad, juice, sweet, delicious, healthy, favourite, garden
هواياتي | hobby, play, game, sport, football, tennis, basketball, ball, swim, swimming pool, dance, team, player, win, lose, enjoy, fun, join, club, free, pool
الشهور والتواريخ | month, January, February, March, April, June, July, August, September, October, November, December, date, first, second, third, last, next, born, Happy birthday
كلمات السؤال | who, what, when, if, something, nothing, everything, someone, everyone, all, every, both, another, with, without, for, of, at, about, again
المطبخ والمائدة | cup, glass, bottle, knife, fork, spoon, cook, meat, chicken, cheese, butter, sugar, salt, oil, soup, meal, full, make, cut, menu
الكلام والاتصال | talk, speak, tell, ask, call, phone, language, letter, email, message, send, address, know, think, understand, remember, forget, mean, I don't know, hear
العمل والمهن | job, worker, nurse, driver, farmer, waiter, engineer, police, actor, singer, office, company, boss, meeting, business, busy, begin, finish, try, use
أغراض البيت | flat, apartment, living room, sofa, lamp, TV, wall, floor, stairs, upstairs, downstairs, cupboard, fridge, box, key, picture, put, clean, dirty, move
الطبيعة | sea, beach, river, mountain, lake, island, tree, flower, plant, grass, hill, field, moon, star, air, stone, sand, leaf, grow, see
السفر | trip, holiday, passport, suitcase, way, boat, ship, visit, tourist, foreign, country, world, stay, leave, photo, camera, take, bring, carry, far
أفعال كل يوم | wake, give, get, do, change, keep, hold, push, pull, throw, catch, kick, jump, fall, break, drop, build, fill, add, check, let
الشيء وعكسه | easy, difficult, hard, soft, high, low, light, dark, strong, same, different, wrong, true, quiet, loud, safe, dangerous, thin, fat, rich, poor
الناس من حولي | people, person, adult, teenager, kid, group, neighbour, classmate, grandmother, grandfather, uncle, aunt, cousin, husband, wife, marry, age, kind/adj, friendly, popular, famous
الفن والترفيه | music, song, sing, film, movie, television, radio, art, artist, draw, drawing, paint, guitar, piano, concert, theatre, cinema, museum, watch, interesting
الدرس والاختبار | learn, lesson, homework, exam, test, example, mistake, correct, spell, practise, teach, explain, sentence, page, dictionary, subject, maths, history, alphabet, ready
حلويات ووجبات | cake, chocolate, biscuit, sandwich, pizza, burger, dessert, honey, cream, ice cream, snack, order, party, present, card, share, lovely, perfect, piece, enough
الجوال والكمبيوتر | computer, internet, website, laptop, app, type, click, video, turn on, turn off, news, newspaper, magazine, information, science, modern, useful, simple, problem, story
متى؟ | hour, minute, noon, tonight, soon, later, ago, before, after, once, still, yet, finally, perhaps, probably, of course, a lot of, See you later, Good night, You're welcome
أماكن واتجاهات | town, village, road, library, supermarket, mall, centre, corner, side, top, outside, inside, between, north, south, east, west, everywhere, somewhere, line
ملابس وأغراض | coat, skirt, jeans, jacket, sock, uniform, glasses, pocket, wallet, save, spend, shopping, shower, bath, toilet, towel, soap, special, pretty, ugly
صحتي وراحتي | rest, relax, sick, asleep, heart, toe, smell, brush, hope, wish, worry, miss, hate, alone, interested, careful, quickly, slowly, well, sit
رأيي وأفكاري | agree, idea, plan, dream, decide, guess, important, possible, real, boring, funny, amazing, wonderful, excellent, terrible, horrible, fantastic, brilliant, happen, become
حكاية قصيرة | king, queen, fire, ice, farm, die, twin, climb, stand, sit down, stand up, race, point, poem, writer, toy, round, tiny, away, back, together
كلمات تكمّل كلامك | quite, even, only, half, or, thing, life, list, part, end, kilometre, metre, find, wait, describe, university, eraser, bicycle, grandparent, grandma, grandpa, parents, bright, map
`,
  A2: `
ترتيب البيت | furniture, carpet, mirror, shelf, drawer, curtain, pillow, blanket, sink, oven, balcony, roof, ceiling, tidy, mess, housework, comfortable, hang, fold, extra
قرارات ورأي | believe, choose, choice, decision, compare, notice, seem, solve, wonder, reason, opinion, fact, certain, already, suddenly, almost, although, especially, instead, while
في المطار | passenger, flight, pilot, luggage, visa, check in, check out, arrive, seat, airline, cabin, crew, journey, abroad, pack, return, cancel, border, get on, get off
وصفة طبخ | recipe, boil, bake, fry, mix, pour, slice, dish, plate, bowl, pan, pot, flour, pepper, fresh, raw, fried, frozen, taste, serve
عند الطبيب | illness, medicine, pain, hurt, dentist, patient, headache, stomach, throat, cough, fever, flu, pharmacy, health, sore, prevent, diet, What's the matter?, get better, lie down
شخصيات | lazy, polite, rude, clever, intelligent, serious, silly, smart, handsome, attractive, helpful, active, careless, curly, beard, strict, independent, personal, behave, quietly
معالم المدينة | bridge, tunnel, square, stadium, castle, palace, tower, mosque, capital, area, across, along, around, opposite, nearby, front, middle, entrance, exit, traffic
وظيفة جديدة | employ, employee, manager, colleague, secretary, receptionist, assistant, interview, experience, salary, career, earn, succeed, successful, success, opportunity, staff, task, full-time, part-time
بسرعة | hurry, hurry up, in a hurry, on time, rush, follow, chase, hide, run away, disappear, appear, enter, step, slip, hit, knock, search, look for, reach, direction
المدرسة والجامعة | education, knowledge, geography, timetable, term, degree, certificate, pass, fail, mark, result, score, course, college, pupil, project, presentation, prepare, improve, complete
مشاعر أكثر | nervous, worried, surprised, surprise, scared, frightened, relaxed, unhappy, pleased, glad, upset, jealous, embarrassed, confused, annoyed, cheerful, fear, feeling, lucky, miss you
البيئة | environment, pollution, recycle, climate, plastic, smoke, waste, rubbish, destroy, protect, reduce, earth, nature, natural, energy, planet, forest, ocean, wild, temperature
ملابس وموضة | boot, boots, scarf, sweater, suit, belt, glove, gloves, sunglasses, ring, necklace, pair, put on, take off, try on, fashion, style, pattern, tight, cotton
كيف شكله؟ | huge, narrow, wide, heavy, empty, deep, thick, sharp, broken, golden, wooden, shape, similar, normal, usual, unusual, strange, whole, weight, height
كلام ونقاش | reply, argue, complain, mention, recommend, discuss, chat, shout, joke, promise, suggest, warn, lie, truth, secret, advice, conversation, voice, honestly, clearly
الوقت والمواعيد | midnight, century, future, past, moment, period, daily, weekly, routine, calendar, recent, recently, immediately, normally, twice, during, at the moment, at last, right now, as soon as possible
الشراء والدفع | customer, bill, cash, coin, receipt, discount, sale, brand, purse, total, owner, queue, credit card, pick up, gold, silver, diamond, bakery, increase, double
أطعمة العالم | beef, lamb, pasta, sauce, spicy, yoghurt, nut, mushroom, garlic, bean, corn, seafood, shrimp, sausage, bacon, vegetarian, fast food, bitter, sour, salty
التقنية | technology, screen, download, upload, digital, online, password, machine, battery, button, keyboard, software, system, charger, headphones, plug in, log in, print, electric, power
المناسبات | celebrate, wedding, gift, festival, invitation, invite, guest, married, single, engaged, Congratulations, culture, tradition, traditional, crowd, couple, introduce, relationship, event, candle
عالم الحيوان | insect, bee, butterfly, spider, ant, mosquito, tiger, wolf, dolphin, shark, whale, goat, giraffe, turtle, frog, bite, hunt, wing, nest, shell
على الطريق | motorbike, speed, motorway, petrol, petrol station, traffic light, turn left, turn right, go straight, straight, route, distance, engine, garage, accident, ambulance, helicopter, set off, forward, towards
المنافسة | competition, compete, match, prize, winner, captain, champion, medal, goal, fan, hero, leader, lead, member, partner, support, skate, gym, exercise, fit
مهن | chef, architect, designer, lawyer, mechanic, electrician, plumber, hairdresser, barber, businessman, cleaner, painter, dancer, baker, butcher, firefighter, soldier, officer, journalist, photographer
قراءة وكتابة | article, title, chapter, paragraph, text, essay, grammar, vocabulary, pronunciation, translate, meaning, copy, note, notebook, author, novel, publish, detail, look up, write down
إصلاح وترتيب | fix, repair, tool, switch, lock, ladder, basket, bin, lift, gate, hall, burn, cover, remove, shut, wrap, tie, stick, tear, throw away
الجسم والإصابات | neck, shoulder, knee, skin, blood, bone, brain, ankle, chest, lip, elbow, wrist, toothache, stomach ache, injure, injury, operation, recover, cure, pill
القانون والبلد | government, law, prison, thief, steal, crime, kill, rescue, rob, president, vote, rule, army, war, peace, fair, allow, obey, respect, fight
مناظر طبيعية | desert, valley, cave, jungle, coast, countryside, wave, storm, fog, windy, cloud, thunder, lightning, view, shadow, ground, path, wood, branch, seed
أشياء حولك | toothbrush, toothpaste, shampoo, washing machine, vacuum cleaner, air conditioner, microwave, freezer, kettle, alarm, sheet, bell, scissors, glue, ruler, jog, noise, noisy, sound, silence
كم بالضبط؟ | actually, anyway, completely, exactly, nearly, simply, extremely, easily, badly, carefully, amount, bit, dozen, percent, quarter, centimetre, kilo, litre, several, few
الشاشة والمسرح | programme, series, cartoon, comedy, channel, advertisement, act, record, audience, band, character, director, stage, gallery, musician, have fun, typical, main, quiz, talent
سياحة ومغامرة | tour, guide, souvenir, sightseeing, adventure, explore, camping, tent, visitor, hire, platform, port, one-way ticket, return ticket, lost, danger, ancient, well-known, take a photo, come back
تعامل ومساعدة | borrow, lend, offer, accept, receive, belong, look after, give back, care, trust, Take care, Good luck, Never mind, How about, by the way, contact, greet, postcard, envelope, stamp
علوم واكتشافات | invent, discover, scientist, space, metal, biology, chemistry, physics, robot, develop, freeze, melt, heat, include, measure, weigh, divide, object, circle, hole
من البقالة | cookie, jam, peach, pear, cherry, watermelon, pineapple, cucumber, lettuce, cabbage, pumpkin, cereal, pancake, tin, packet, jar, medium, spill, shake, swallow
التفكير والذاكرة | realize, recognize, certainly, positive, negative, imagine, expect, suppose, doubt, exist, habit, memory, mind, solution, situation, chance, matter, able, prefer, find out
العائلة والمجتمع | relative, grandson, granddaughter, nephew, niece, birth, death, grow up, alive, dead, survive, female, male, population, religion, social, public, private, local, national
كلمات تربط الجملة | above, below, against, through, over, into, since, until, off, each, own, so, than, as, nobody, anybody, anything, somebody, everybody, anywhere, bottom, edge
شغل المكتب | factory, design, sign, arrange, manage, report, product, service, material, form, instruction, parcel, diary, board, topic, fill in, hand in, make a mistake, turn up, turn down
وصف أدق | crazy, stupid, awful, basic, clear, common, necessary, ordinary, quick, regular, various, worse, worst, better, best, powerful, weak, international, unfortunately, luckily
أفعال مفيدة | avoid, collect, continue, create, dig, fetch, pick, rise, feed, shine, attend, whisper, speech, skill, level, cheat, medical, blind, deaf, attack
عبارات جاهزة | for example, at least, on foot, instead of, because of, wake somebody up, laugh at, have a look, go on, go out, window shopping, day off, else, ahead, sort, row, activity, flag
`,
};
