import type { Translated } from "@/i18n/locales";
import { VICE_FILM } from "@/content/wim";

/**
 * The house, hex by hex: what it is ({places} places, Thursday to Sunday, who leads it), and its
 * story in between: Wim's base winter after winter, the sceptic who came in 2013, the study of
 * 2014, the film. Only what the sources say: the Radboud paper (PNAS 2014) for the training in
 * Poland; Scott Carney's publisher for his visit and his book; VICE's own channel for the film.
 */
export type HouseSheet = "house" | "base" | "sceptic" | "study" | "vice" | "peak";

/**
 * Films made at the house: each is a "known from" hex that opens the film itself. More come in
 * here as they are confirmed (title, who made it, where it is).
 */
export const houseFilms: { key: string; by: string; year: number; title: string; url: string }[] = [
  { key: "vice", by: "VICE", year: 2015, title: "The Superhuman World of Wim Hof", url: VICE_FILM },
];

/**
 * Pictures of the house, Paul's own, in winter: each a picture hex, on /house, the home page and the other pages (see content/pictures.ts),
 * placed between the hexes that open (see the pages, which pick them by name). No words with them: the picture alone. `src` opens large, `hex` is
 * the small one the hex shows; `focus` is the part of the picture the hexagon keeps (CSS
 * background-position). Made from the originals turned upright and without their metadata (no place, no camera).
 */
export type HousePhoto = { key: string; src: string; hex: string; focus?: string };
const shot = (key: string, focus?: string): HousePhoto => ({ key, src: `/media/house/${key}.jpg`, hex: `/media/house/${key}-hex.jpg`, focus });
export const housePhotos: HousePhoto[] = [
  shot("lane", "50% 45%"),
  shot("garden"),
  shot("room"),
  shot("sun"),
  shot("carving"),
  shot("ice"),
  shot("profile", "50% 42%"),
  shot("table"), // the wooden sun over the river table, inside
  shot("totem", "50% 58%"), // the carved face looking up, in the snow
  // shown on the home page only
  shot("gaze", "50% 35%"),
];

/**
 * Scott Carney's own story of his week at the house for Playboy, "The Iceman Cometh", on his site:
 * the breathing, the snow, a dip below a waterfall and, on the last day, Śnieżka bare-chested.
 */
export const CARNEY_ICEMAN = "https://www.scottcarney.com/article/the-iceman-cometh/";

export const houseSources: Partial<Record<HouseSheet, { label: string; href: string }[]>> = {
  peak: [
    { label: "Scott Carney: The Iceman Cometh (Playboy)", href: CARNEY_ICEMAN },
    { label: "Karpacz: Śnieżka, 1,603 m", href: "https://www.karpacz.pl/sniezka-1603-masl-en/at" },
    { label: "3 Seas Europe: the observatory inspired by UFOs", href: "https://3seaseurope.com/meteorological-observatory-inspired-by-ufo-rumors/" },
  ],
  sceptic: [{ label: "Penguin Random House: What Doesn't Kill Us", href: "https://www.penguinrandomhouse.com/books/592234/what-doesnt-kill-us-by-scott-carney-foreword-by-wim-hof/" }],
  study: [{ label: "Kox et al., PNAS 2014", href: "https://doi.org/10.1073/pnas.1322174111" }],
};

export const houseWords = {
  /** heard, never shown: what a picture hex is, for those who cannot see it */
  picture: {
    en: "A picture of the house",
    de: "Ein Bild vom Haus",
    es: "Una foto de la casa",
    fr: "Une photo de la maison",
    nl: "Een foto van het huis",
    pl: "Zdjęcie domu",
    ar: "صورة للبيت",
    ru: "Фотография дома",
  },
  known: {
    en: "Known from",
    de: "Bekannt aus",
    es: "Visto en",
    fr: "Vu dans",
    nl: "Bekend van",
    pl: "Znany z",
    ar: "كما ظهر في",
    ru: "Известен по",
  },
  baseEyebrow: {
    en: "Winter after winter",
    de: "Winter für Winter",
    es: "Invierno tras invierno",
    fr: "Hiver après hiver",
    nl: "Winter na winter",
    pl: "Zima po zimie",
    ar: "شتاءً بعد شتاء",
    ru: "Зима за зимой",
  },
  baseTitle: {
    en: "Wim's base",
    de: "Wims Basis",
    es: "La base de Wim",
    fr: "La base de Wim",
    nl: "Wims basis",
    pl: "Baza Wima",
    ar: "قاعدة ويم",
    ru: "База Вима",
  },
  daysEyebrow: {
    en: "Retreats",
    de: "Retreats",
    es: "Retiros",
    fr: "Retraites",
    nl: "Retreats",
    pl: "Retreaty",
    ar: "الخلوات",
    ru: "Ретриты",
  },
  daysTitle: {
    en: "Thursday to Sunday",
    de: "Donnerstag bis Sonntag",
    es: "De jueves a domingo",
    fr: "Du jeudi au dimanche",
    nl: "Donderdag tot zondag",
    pl: "Od czwartku do niedzieli",
    ar: "من الخميس إلى الأحد",
    ru: "С четверга по воскресенье",
  },
  scepticTitle: {
    en: "The sceptic",
    de: "Der Skeptiker",
    es: "El escéptico",
    fr: "Le sceptique",
    nl: "De scepticus",
    pl: "Sceptyk",
    ar: "المتشكّك",
    ru: "Скептик",
  },
  team: {
    en: "Instructors of the house",
    de: "Instruktoren des Hauses",
    es: "Instructores de la casa",
    fr: "Instructeurs de la maison",
    nl: "Instructeurs van het huis",
    pl: "Instruktorzy domu",
    ar: "مدرّبو البيت",
    ru: "Инструкторы дома",
  },
  studyTitle: {
    en: "Trained in the snow",
    de: "Im Schnee trainiert",
    es: "Entrenados en la nieve",
    fr: "Entraînés dans la neige",
    nl: "Getraind in de sneeuw",
    pl: "Trening na śniegu",
    ar: "تدريب في الثلج",
    ru: "Тренировки в снегу",
  },
  peakEyebrow: {
    en: "Above the house",
    de: "Über dem Haus",
    es: "Sobre la casa",
    fr: "Au-dessus de la maison",
    nl: "Boven het huis",
    pl: "Nad domem",
    ar: "فوق البيت",
    ru: "Над домом",
  },
  peakTitle: {
    en: "Śnieżka, 1,603 m",
    de: "Schneekoppe, 1603 m",
    es: "Śnieżka, 1603 m",
    fr: "Śnieżka, 1 603 m",
    nl: "Śnieżka, 1603 m",
    pl: "Śnieżka, 1603 m",
    ar: "سنيجكا، 1603 م",
    ru: "Снежка, 1603 м",
  },
  weekends: {
    en: "See the weekends",
    de: "Zu den Wochenenden",
    es: "Ver los fines de semana",
    fr: "Voir les week-ends",
    nl: "Bekijk de weekenden",
    pl: "Zobacz weekendy",
    ar: "اطّلع على المواعيد",
    ru: "Смотреть выходные",
  },
  watch: {
    en: "Watch the film",
    de: "Den Film ansehen",
    es: "Ver la película",
    fr: "Voir le film",
    nl: "Bekijk de film",
    pl: "Obejrzyj film",
    ar: "شاهد الفيلم",
    ru: "Смотреть фильм",
  },
  study: {
    en: "The study",
    de: "Die Studie",
    es: "El estudio",
    fr: "L'étude",
    nl: "Het onderzoek",
    pl: "Badanie",
    ar: "الدراسة",
    ru: "Исследование",
  },
  story: {
    en: "Read Carney's story",
    de: "Carneys Geschichte lesen",
    es: "Leer la historia de Carney",
    fr: "Lire le récit de Carney",
    nl: "Lees het verhaal van Carney",
    pl: "Przeczytaj historię Carneya",
    ar: "اقرأ قصة كارني",
    ru: "Читать историю Карни",
  },
} satisfies Record<string, Translated>;

export const houseText: Record<HouseSheet, Translated[]> = {
  house: [
    {
      en: "You sleep where it all began: in Wim Hof's house, at the foot of Śnieżka, in the Karkonosze mountains of Poland. Winter after winter he brought people here, into the snow and the cold.",
      de: "Du schläfst dort, wo alles begann: in Wim Hofs Haus, am Fuß der Schneekoppe, im Riesengebirge in Polen. Winter für Winter brachte er Menschen hierher, in den Schnee und in die Kälte.",
      es: "Duermes donde todo empezó: en la casa de Wim Hof, al pie del Śnieżka, en los montes Karkonosze de Polonia. Invierno tras invierno trajo aquí a la gente, a la nieve y al frío.",
      fr: "Tu dors là où tout a commencé : dans la maison de Wim Hof, au pied du Śnieżka, dans les monts Karkonosze, en Pologne. Hiver après hiver, il y a amené des gens, dans la neige et le froid.",
      nl: "Je slaapt waar het allemaal begon: in het huis van Wim Hof, aan de voet van de Śnieżka, in het Reuzengebergte in Polen. Winter na winter bracht hij hier mensen, de sneeuw en de kou in.",
      pl: "Śpisz tam, gdzie wszystko się zaczęło: w domu Wima Hofa, u stóp Śnieżki, w Karkonoszach. Zima po zimie przywoził tu ludzi, na śnieg i w zimno.",
      ar: "تنام حيث بدأ كل شيء: في بيت ويم هوف، عند سفح جبل سنيجكا، في جبال كاركونوشه في بولندا. شتاءً بعد شتاء كان يأتي بالناس إلى هنا، إلى الثلج والبرد.",
      ru: "Вы спите там, где всё началось: в доме Вима Хофа, у подножия Снежки, в Карконоше, в Польше. Зима за зимой он привозил сюда людей, в снег и в холод.",
    },
    {
      en: "Now it is your turn. One group at a time: {places} participants, from Thursday to Sunday.",
      de: "Jetzt bist du dran. Immer nur eine Gruppe: {places} Teilnehmer, von Donnerstag bis Sonntag.",
      es: "Ahora te toca a ti. Un solo grupo cada vez: {places} participantes, de jueves a domingo.",
      fr: "Maintenant, c'est ton tour. Un seul groupe à la fois : {places} participants, du jeudi au dimanche.",
      nl: "Nu ben jij aan de beurt. Telkens één groep: {places} deelnemers, van donderdag tot zondag.",
      pl: "Teraz twoja kolej. Zawsze jedna grupa: {places} uczestnik, od czwartku do niedzieli.|Teraz twoja kolej. Zawsze jedna grupa: {places} uczestników, od czwartku do niedzieli.|Teraz twoja kolej. Zawsze jedna grupa: {places} uczestników, od czwartku do niedzieli.|Teraz twoja kolej. Zawsze jedna grupa: {places} uczestników, od czwartku do niedzieli.",
      ar: "والآن جاء دورك. مجموعة واحدة في كل مرة: {places} مشارك، من الخميس إلى الأحد.|والآن جاء دورك. مجموعة واحدة في كل مرة: مشارك واحد، من الخميس إلى الأحد.|والآن جاء دورك. مجموعة واحدة في كل مرة: مشاركان، من الخميس إلى الأحد.|والآن جاء دورك. مجموعة واحدة في كل مرة: {places} مشاركين، من الخميس إلى الأحد.|والآن جاء دورك. مجموعة واحدة في كل مرة: {places} مشاركًا، من الخميس إلى الأحد.|والآن جاء دورك. مجموعة واحدة في كل مرة: {places} مشارك، من الخميس إلى الأحد.",
      ru: "Теперь ваша очередь. Всегда одна группа: {places} участник, с четверга по воскресенье.|Теперь ваша очередь. Всегда одна группа: {places} участника, с четверга по воскресенье.|Теперь ваша очередь. Всегда одна группа: {places} участников, с четверга по воскресенье.|Теперь ваша очередь. Всегда одна группа: {places} участника, с четверга по воскресенье.",
    },
    {
      en: "You know this house from his book and from the films. Today it is the Wim Hof Center, a house of the Hof Foundation, and it is open to you.",
      de: "Du kennst dieses Haus aus seinem Buch und aus den Filmen. Heute ist es das Wim Hof Center, ein Haus der Hof Stiftung, und es steht dir offen.",
      es: "Conoces esta casa por su libro y por las películas. Hoy es el Wim Hof Center, una casa de la Fundación Hof, y está abierta para ti.",
      fr: "Tu connais cette maison par son livre et par les films. Aujourd'hui, c'est le Wim Hof Center, une maison de la Fondation Hof, et elle t'est ouverte.",
      nl: "Je kent dit huis uit zijn boek en uit de films. Nu is dit het Wim Hof Center, een huis van de Hof Stichting, en het staat voor je open.",
      pl: "Znasz ten dom z jego książki i z filmów. Dziś to Wim Hof Center, dom Fundacji Hof, i jest otwarty dla ciebie.",
      ar: "تعرف هذا البيت من كتابه ومن الأفلام. واليوم هو Wim Hof Center، بيت تابع لمؤسسة هوف، وبابه مفتوح لك.",
      ru: "Вы знаете этот дом по его книге и по фильмам. Сегодня это Wim Hof Center, дом Фонда Хоф, и он открыт для вас.",
    },
  ],
  base: [
    {
      en: "Before the studies, the books and the films, there was this house. Winter after winter Wim came here with the people he trained: barefoot through the snow, into ice-cold water, bare-chested up Śnieżka.",
      de: "Vor den Studien, den Büchern und den Filmen gab es dieses Haus. Winter für Winter kam Wim mit den Menschen hierher, die er trainierte: barfuß durch den Schnee, ins eiskalte Wasser, mit nacktem Oberkörper auf die Schneekoppe.",
      es: "Antes de los estudios, los libros y las películas, estaba esta casa. Invierno tras invierno, Wim venía aquí con las personas a las que entrenaba: descalzos por la nieve, al agua helada, con el torso desnudo hasta la cima del Śnieżka.",
      fr: "Avant les études, les livres et les films, il y avait cette maison. Hiver après hiver, Wim venait ici avec ceux qu'il entraînait : pieds nus dans la neige, dans l'eau glacée, torse nu jusqu'au sommet du Śnieżka.",
      nl: "Vóór de studies, de boeken en de films was er dit huis. Winter na winter kwam Wim hier met de mensen die hij trainde: blootsvoets door de sneeuw, het ijskoude water in, met ontbloot bovenlijf de Śnieżka op.",
      pl: "Zanim powstały badania, książki i filmy, był ten dom. Zima po zimie Wim przyjeżdżał tu z ludźmi, których trenował: boso po śniegu, do lodowatej wody, z nagim torsem na Śnieżkę.",
      ar: "قبل الدراسات والكتب والأفلام، كان هذا البيت. شتاءً بعد شتاء كان ويم يأتي إلى هنا مع من يدرّبهم: حفاةً عبر الثلج، إلى الماء المتجمّد، وعراة الصدور صعودًا إلى قمة سنيجكا.",
      ru: "До исследований, книг и фильмов был этот дом. Зима за зимой Вим приезжал сюда с теми, кого тренировал: босиком по снегу, в ледяную воду, с голым торсом на Снежку.",
    },
    {
      en: "In 2015 VICE came with cameras, and the world saw what happens in these mountains. On your weekend you climb the same mountain and step into the same water.",
      de: "2015 kam VICE mit Kameras, und die Welt sah, was in diesen Bergen geschieht. An deinem Wochenende steigst du auf denselben Berg und gehst in dasselbe Wasser.",
      es: "En 2015 llegó VICE con cámaras, y el mundo vio lo que pasa en estas montañas. En tu fin de semana subes a la misma montaña y entras en la misma agua.",
      fr: "En 2015, VICE est venu avec des caméras, et le monde a vu ce qui se passe dans ces montagnes. Pendant ton week-end, tu gravis la même montagne et tu entres dans la même eau.",
      nl: "In 2015 kwam VICE met camera's, en de wereld zag wat er in deze bergen gebeurt. Tijdens jouw weekend beklim je dezelfde berg en stap je in hetzelfde water.",
      pl: "W 2015 roku przyjechało VICE z kamerami i świat zobaczył, co dzieje się w tych górach. Podczas swojego weekendu wchodzisz na tę samą górę i do tej samej wody.",
      ar: "في عام 2015 جاءت VICE بكاميراتها، فرأى العالم ما يجري في هذه الجبال. وفي عطلتك هنا تصعد الجبل نفسه وتدخل الماء نفسه.",
      ru: "В 2015 году приехал VICE с камерами, и мир увидел, что происходит в этих горах. В свои выходные вы поднимаетесь на ту же гору и входите в ту же воду.",
    },
  ],
  sceptic: [
    {
      en: "In the winter of 2013 the American journalist Scott Carney came to this house with one plan: to expose Wim as a fraud.",
      de: "Im Winter 2013 kam der amerikanische Journalist Scott Carney mit einem Plan in dieses Haus: Er wollte Wim als Betrüger entlarven.",
      es: "En el invierno de 2013, el periodista estadounidense Scott Carney llegó a esta casa con un plan: desenmascarar a Wim como un fraude.",
      fr: "À l'hiver 2013, le journaliste américain Scott Carney est venu dans cette maison avec un seul but : démasquer Wim comme imposteur.",
      nl: "In de winter van 2013 kwam de Amerikaanse journalist Scott Carney met één plan naar dit huis: Wim als bedrieger ontmaskeren.",
      pl: "Zimą 2013 roku amerykański dziennikarz Scott Carney przyjechał do tego domu z jednym planem: zdemaskować Wima jako oszusta.",
      ar: "في شتاء 2013 جاء الصحفي الأمريكي سكوت كارني إلى هذا البيت بخطة واحدة: أن يفضح ويم بوصفه محتالًا.",
      ru: "Зимой 2013 года американский журналист Скотт Карни приехал в этот дом с одной целью: разоблачить Вима как обманщика.",
    },
    {
      en: "Then he breathed, went into the cold and stayed with it. In the end he climbed Kilimanjaro in 28 hours, in nothing but running shorts and sneakers. His book about it, What Doesn't Kill Us, became a New York Times bestseller.",
      de: "Dann atmete er, ging in die Kälte und blieb dabei. Am Ende stieg er in 28 Stunden auf den Kilimandscharo, nur in Laufshorts und Turnschuhen. Sein Buch darüber, What Doesn't Kill Us, wurde ein New-York-Times-Bestseller.",
      es: "Luego respiró, se metió en el frío y siguió adelante. Al final subió el Kilimanjaro en 28 horas, solo con un pantalón corto de correr y zapatillas. Su libro sobre ello, What Doesn't Kill Us, fue un éxito de ventas del New York Times.",
      fr: "Puis il a respiré, il est entré dans le froid, et il a continué. Pour finir, il a gravi le Kilimandjaro en 28 heures, vêtu d'un simple short de course et de baskets. Le livre qu'il en a tiré, What Doesn't Kill Us, est devenu un best-seller du New York Times.",
      nl: "Toen ademde hij, ging de kou in en hield vol. Uiteindelijk beklom hij de Kilimanjaro in 28 uur, in niets dan een hardloopbroekje en sportschoenen. Zijn boek erover, What Doesn't Kill Us, werd een bestseller van de New York Times.",
      pl: "Potem oddychał, wchodził w zimno i wytrwał. W końcu wszedł na Kilimandżaro w 28 godzin, tylko w spodenkach do biegania i butach sportowych. Jego książka o tym, What Doesn't Kill Us, stała się bestsellerem „New York Timesa”.",
      ar: "ثم تنفّس، ودخل البرد، وواصل. وفي النهاية صعد كليمنجارو في 28 ساعة، لا يرتدي سوى سروال جري قصير وحذاء رياضي. وأصبح كتابه عن ذلك، What Doesn't Kill Us، من الكتب الأكثر مبيعًا في قائمة نيويورك تايمز.",
      ru: "Потом он дышал, шёл в холод и не сдавался. В итоге он поднялся на Килиманджаро за 28 часов, в одних беговых шортах и кроссовках. Его книга об этом, What Doesn't Kill Us, стала бестселлером New York Times.",
    },
    {
      en: "Come with your doubts. He did too.",
      de: "Komm mit deinen Zweifeln. Er kam auch damit.",
      es: "Ven con tus dudas. Él también las traía.",
      fr: "Viens avec tes doutes. Lui aussi en avait.",
      nl: "Kom met je twijfels. Die had hij ook.",
      pl: "Przyjedź ze swoimi wątpliwościami. On też je miał.",
      ar: "تعال بشكوكك. هو أيضًا جاء بها.",
      ru: "Приезжайте со своими сомнениями. У него они тоже были.",
    },
  ],
  study: [
    {
      en: "Twelve healthy men trained with Wim, the first four days in Poland: barefoot in the snow, in ice-cold water, bare-chested up a snowy mountain.",
      de: "Zwölf gesunde Männer trainierten mit Wim, die ersten vier Tage in Polen: barfuß im Schnee, im eiskalten Wasser, mit nacktem Oberkörper einen verschneiten Berg hinauf.",
      es: "Doce hombres sanos entrenaron con Wim, los primeros cuatro días en Polonia: descalzos en la nieve, en agua helada, con el torso desnudo por una montaña nevada.",
      fr: "Douze hommes en bonne santé se sont entraînés avec Wim, les quatre premiers jours en Pologne : pieds nus dans la neige, dans l'eau glacée, torse nu sur une montagne enneigée.",
      nl: "Twaalf gezonde mannen trainden met Wim, de eerste vier dagen in Polen: blootsvoets in de sneeuw, in ijskoud water, met ontbloot bovenlijf een besneeuwde berg op.",
      pl: "Dwunastu zdrowych mężczyzn trenowało z Wimem, pierwsze cztery dni w Polsce: boso na śniegu, w lodowatej wodzie, z nagim torsem na ośnieżoną górę.",
      ar: "تدرّب اثنا عشر رجلًا سليمًا مع ويم، الأيام الأربعة الأولى في بولندا: حفاةً على الثلج، وفي الماء المتجمّد، وصعودًا إلى جبل مكسوّ بالثلج عراة الصدور.",
      ru: "Двенадцать здоровых мужчин тренировались с Вимом, первые четыре дня в Польше: босиком на снегу, в ледяной воде, с голым торсом на заснеженную гору.",
    },
    {
      en: "Then doctors at Radboud University Medical Center gave them a toxin from bacteria that normally brings fever and chills. The trained men had fewer symptoms and less inflammation in their blood: they had influenced their immune response at will. Until 2014 this was thought impossible.",
      de: "Dann gaben ihnen Ärzte am Radboud-Universitätsklinikum ein Gift aus Bakterien, das normalerweise Fieber und Schüttelfrost auslöst. Die Trainierten hatten weniger Beschwerden und weniger Entzündung im Blut: Sie hatten ihre Immunantwort willentlich beeinflusst. Bis 2014 galt das als unmöglich.",
      es: "Después, médicos del Centro Médico Universitario Radboud les administraron una toxina de bacterias que normalmente provoca fiebre y escalofríos. Los entrenados tuvieron menos síntomas y menos inflamación en la sangre: habían influido a voluntad en su respuesta inmunitaria. Hasta 2014 se creía imposible.",
      fr: "Puis des médecins du centre médical universitaire Radboud leur ont administré une toxine de bactéries qui provoque normalement fièvre et frissons. Les hommes entraînés avaient moins de symptômes et moins d'inflammation dans le sang : ils avaient influencé leur réponse immunitaire par la volonté. Jusqu'en 2014, on tenait cela pour impossible.",
      nl: "Daarna gaven artsen van het Radboudumc hun een gif uit bacteriën dat normaal koorts en rillingen geeft. De getrainde mannen hadden minder klachten en minder ontsteking in het bloed: ze hadden hun immuunreactie bewust beïnvloed. Tot 2014 gold dat als onmogelijk.",
      pl: "Potem lekarze z Centrum Medycznego Uniwersytetu Radboud podali im toksynę bakteryjną, która zwykle wywołuje gorączkę i dreszcze. Trenujący mieli mniej objawów i mniejszy stan zapalny we krwi: z własnej woli wpłynęli na swoją odpowiedź immunologiczną. Do 2014 roku uważano to za niemożliwe.",
      ar: "ثم أعطاهم أطباء المركز الطبي لجامعة رادبود سمًّا من البكتيريا يسبّب عادةً الحمّى والقشعريرة. كانت أعراض المتدرّبين أقل، وكان الالتهاب في دمهم أقل: لقد أثّروا في استجابتهم المناعية بإرادتهم. وحتى عام 2014 كان هذا يُعدّ مستحيلًا.",
      ru: "Затем врачи Медицинского центра Университета Радбауд ввели им бактериальный токсин, который обычно вызывает жар и озноб. У тренированных было меньше симптомов и меньше воспаления в крови: они повлияли на свой иммунный ответ усилием воли. До 2014 года это считалось невозможным.",
    },
    {
      en: "What they learned from Wim, you learn here: the breathing, the cold, the commitment.",
      de: "Was sie von Wim gelernt haben, lernst du hier: das Atmen, die Kälte, die Hingabe.",
      es: "Lo que ellos aprendieron de Wim, tú lo aprendes aquí: la respiración, el frío, el compromiso.",
      fr: "Ce qu'ils ont appris de Wim, tu l'apprends ici : le souffle, le froid, l'engagement.",
      nl: "Wat zij van Wim leerden, leer jij hier: de ademhaling, de kou, de toewijding.",
      pl: "Czego oni nauczyli się od Wima, tego ty uczysz się tutaj: oddechu, zimna, zaangażowania.",
      ar: "ما تعلّموه من ويم تتعلّمه أنت هنا: التنفس، والبرد، والالتزام.",
      ru: "Чему они научились у Вима, тому вы учитесь здесь: дыханию, холоду, преданности.",
    },
  ],
  vice: [
    {
      en: "In 2015 VICE came to Wim in Poland with a camera. Their film, The Superhuman World of Wim Hof, shows the training here, in these mountains and in this house: the breathing, the snow, the ice-cold water, the climb.",
      de: "2015 kam VICE mit einer Kamera zu Wim nach Polen. Ihr Film, The Superhuman World of Wim Hof, zeigt das Training hier, in diesen Bergen und in diesem Haus: das Atmen, den Schnee, das eiskalte Wasser, den Aufstieg.",
      es: "En 2015 VICE fue a ver a Wim a Polonia con una cámara. Su película, The Superhuman World of Wim Hof, muestra el entrenamiento aquí, en estas montañas y en esta casa: la respiración, la nieve, el agua helada, la subida.",
      fr: "En 2015, VICE est venu voir Wim en Pologne avec une caméra. Leur film, The Superhuman World of Wim Hof, montre l'entraînement ici, dans ces montagnes et dans cette maison : la respiration, la neige, l'eau glacée, l'ascension.",
      nl: "In 2015 kwam VICE met een camera naar Wim in Polen. Hun film, The Superhuman World of Wim Hof, laat de training hier zien, in deze bergen en in dit huis: de ademhaling, de sneeuw, het ijskoude water, de klim.",
      pl: "W 2015 roku VICE przyjechało z kamerą do Wima w Polsce. Ich film, The Superhuman World of Wim Hof, pokazuje trening tutaj, w tych górach i w tym domu: oddech, śnieg, lodowatą wodę, wspinaczkę.",
      ar: "في عام 2015 جاءت VICE إلى ويم في بولندا ومعها كاميرا. ويُظهر فيلمها The Superhuman World of Wim Hof التدريب هنا، في هذه الجبال وفي هذا البيت: التنفس، والثلج، والماء المتجمّد، والصعود.",
      ru: "В 2015 году VICE приехал к Виму в Польшу с камерой. Их фильм The Superhuman World of Wim Hof показывает тренировки здесь, в этих горах и в этом доме: дыхание, снег, ледяную воду, восхождение.",
    },
    {
      en: "Watch it, and you know what is waiting for you.",
      de: "Schau ihn dir an, und du weißt, was dich erwartet.",
      es: "Mírala y sabrás lo que te espera.",
      fr: "Regarde-le, et tu sauras ce qui t'attend.",
      nl: "Kijk hem, en je weet wat je te wachten staat.",
      pl: "Obejrzyj go, a będziesz wiedzieć, co cię czeka.",
      ar: "شاهده، وستعرف ما الذي ينتظرك.",
      ru: "Посмотрите его, и вы будете знать, что вас ждёт.",
    },
  ],
  peak: [
    {
      en: "Scott Carney came to the house as a sceptic. On his last day Wim took him and three others up Śnieżka: bare-chested, through 60 centimetres of fresh snow, at −4 °C at the foot and −13 °C higher up. A skier stopped to take pictures; the ski patrol came on a snowmobile to see if they were all right.",
      de: "Scott Carney kam als Skeptiker ins Haus. An seinem letzten Tag nahm Wim ihn und drei andere mit auf die Schneekoppe: mit nacktem Oberkörper, durch 60 Zentimeter Neuschnee, bei −4 °C am Fuß und −13 °C weiter oben. Ein Skifahrer hielt an, um Fotos zu machen; die Bergwacht kam mit dem Schneemobil, um nachzusehen, ob alles in Ordnung war.",
      es: "Scott Carney llegó a la casa como escéptico. En su último día, Wim lo llevó a él y a otros tres a lo alto del Śnieżka: con el torso desnudo, por 60 centímetros de nieve fresca, a −4 °C al pie y −13 °C más arriba. Un esquiador se paró a hacer fotos; la patrulla de esquí llegó en moto de nieve para ver si estaban bien.",
      fr: "Scott Carney est venu à la maison en sceptique. Le dernier jour, Wim l'a emmené avec trois autres au sommet du Śnieżka : torse nu, dans 60 centimètres de neige fraîche, par −4 °C au pied et −13 °C plus haut. Un skieur s'est arrêté pour prendre des photos ; la patrouille de ski est venue en motoneige voir si tout allait bien.",
      nl: "Scott Carney kwam als scepticus naar het huis. Op zijn laatste dag nam Wim hem en drie anderen mee de Śnieżka op: met ontbloot bovenlijf, door 60 centimeter verse sneeuw, bij −4 °C aan de voet en −13 °C hogerop. Een skiër stopte om foto's te maken; de pistedienst kwam met een sneeuwscooter kijken of alles goed ging.",
      pl: "Scott Carney przyjechał do domu jako sceptyk. Ostatniego dnia Wim zabrał go i trzy inne osoby na Śnieżkę: z nagim torsem, przez 60 centymetrów świeżego śniegu, przy −4 °C u podnóża i −13 °C wyżej. Narciarz zatrzymał się, żeby robić zdjęcia; ratownicy przyjechali skuterem śnieżnym sprawdzić, czy wszystko w porządku.",
      ar: "جاء سكوت كارني إلى البيت متشكّكًا. وفي يومه الأخير أخذه ويم مع ثلاثة آخرين إلى قمة سنيجكا: عراة الصدور، عبر 60 سنتيمترًا من الثلج الطازج، في −4 °م عند السفح و−13 °م في الأعلى. توقّف متزلّج ليلتقط الصور، وجاءت دورية التزلّج على زلّاجة آلية لتتأكد أنهم بخير.",
      ru: "Скотт Карни приехал в дом скептиком. В последний день Вим повёл его и ещё троих на Снежку: с голым торсом, по 60 сантиметрам свежего снега, при −4 °C у подножия и −13 °C выше. Лыжник остановился, чтобы сфотографировать их; горный патруль приехал на снегоходе проверить, всё ли в порядке.",
    },
    {
      en: "More than seven hours later, just below the summit, the wind rose, and every step was harder than the last. Twenty minutes later he stood on top.",
      de: "Mehr als sieben Stunden später, kurz unter dem Gipfel, frischte der Wind auf, und jeder Schritt war schwerer als der davor. Zwanzig Minuten später stand er oben.",
      es: "Más de siete horas después, justo debajo de la cima, se levantó el viento y cada paso costaba más que el anterior. Veinte minutos más tarde estaba arriba.",
      fr: "Plus de sept heures plus tard, juste sous le sommet, le vent s'est levé et chaque pas était plus dur que le précédent. Vingt minutes après, il était en haut.",
      nl: "Meer dan zeven uur later, vlak onder de top, stak de wind op en was elke stap zwaarder dan de vorige. Twintig minuten later stond hij boven.",
      pl: "Ponad siedem godzin później, tuż pod szczytem, zerwał się wiatr i każdy krok był trudniejszy od poprzedniego. Dwadzieścia minut później stał na górze.",
      ar: "وبعد أكثر من سبع ساعات، تحت القمة مباشرة، اشتدّت الريح وصارت كل خطوة أصعب من سابقتها. وبعد عشرين دقيقة وقف على القمة.",
      ru: "Больше семи часов спустя, у самой вершины, поднялся ветер, и каждый шаг давался тяжелее предыдущего. Через двадцать минут он стоял наверху.",
    },
    {
      en: "Śnieżka is 1,603 metres high, the highest mountain of the Karkonosze: fog on some 300 days a year, wind of up to 234 km/h, a chapel from 1681 and an observatory inspired by flying saucers. On your weekend it is your mountain too. You climb it with the instructors of the house.",
      de: "Die Schneekoppe ist 1.603 Meter hoch, der höchste Berg des Riesengebirges: Nebel an rund 300 Tagen im Jahr, Wind bis 234 km/h, eine Kapelle von 1681 und ein Observatorium, das fliegenden Untertassen nachempfunden ist. An deinem Wochenende ist es auch dein Berg. Du steigst mit den Instruktoren des Hauses hinauf.",
      es: "El Śnieżka mide 1.603 metros y es la montaña más alta de los Karkonosze: niebla unos 300 días al año, viento de hasta 234 km/h, una capilla de 1681 y un observatorio inspirado en los platillos volantes. En tu fin de semana también es tu montaña. Subes con los instructores de la casa.",
      fr: "Le Śnieżka culmine à 1 603 mètres, c'est la plus haute montagne des Karkonosze : du brouillard quelque 300 jours par an, du vent jusqu'à 234 km/h, une chapelle de 1681 et un observatoire inspiré des soucoupes volantes. Pendant ton week-end, c'est aussi ta montagne. Tu y montes avec les instructeurs de la maison.",
      nl: "De Śnieżka is 1.603 meter hoog, de hoogste berg van het Reuzengebergte: mist op zo'n 300 dagen per jaar, wind tot 234 km/u, een kapel uit 1681 en een observatorium geïnspireerd op vliegende schotels. Tijdens jouw weekend is het ook jouw berg. Je beklimt hem met de instructeurs van het huis.",
      pl: "Śnieżka ma 1603 metry i jest najwyższą górą Karkonoszy: mgła przez około 300 dni w roku, wiatr do 234 km/h, kaplica z 1681 roku i obserwatorium inspirowane latającymi spodkami. Podczas twojego weekendu to także twoja góra. Wchodzisz na nią z instruktorami domu.",
      ar: "يبلغ ارتفاع سنيجكا 1603 أمتار، وهو أعلى جبال كاركونوشه: ضباب في نحو 300 يوم من السنة، ورياح تصل إلى 234 كم/س، وكنيسة صغيرة من عام 1681، ومرصد مستوحى من الأطباق الطائرة. وفي عطلتك هنا يصبح جبلك أنت أيضًا، تصعده مع مدرّبي البيت.",
      ru: "Высота Снежки 1603 метра, это самая высокая гора Карконоше: туман около 300 дней в году, ветер до 234 км/ч, часовня 1681 года и обсерватория, похожая на летающие тарелки. В ваши выходные это и ваша гора. Вы поднимаетесь на неё с инструкторами дома.",
    },
  ],
};
