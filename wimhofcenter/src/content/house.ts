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
} satisfies Record<string, Translated>;

export const houseText: Record<HouseSheet, Translated[]> = {
  house: [
    {
      en: "A house at the foot of Śnieżka, in the Karkonosze mountains of Poland. Wim Hof's house, where it all began: winter after winter he brought people here, into the snow and the cold.",
      de: "Ein Haus am Fuß der Schneekoppe, im Riesengebirge in Polen. Wim Hofs Haus, wo alles begann: Winter für Winter brachte er Menschen hierher, in den Schnee und in die Kälte.",
      es: "Una casa al pie del Śnieżka, en los montes Karkonosze de Polonia. La casa de Wim Hof, donde todo empezó: invierno tras invierno trajo aquí a personas, a la nieve y al frío.",
      fr: "Une maison au pied du Śnieżka, dans les monts Karkonosze, en Pologne. La maison de Wim Hof, où tout a commencé : hiver après hiver, il y a amené des gens, dans la neige et le froid.",
      nl: "Een huis aan de voet van de Śnieżka, in het Reuzengebergte in Polen. Het huis van Wim Hof, waar het allemaal begon: winter na winter bracht hij hier mensen, de sneeuw en de kou in.",
      pl: "Dom u stóp Śnieżki, w Karkonoszach w Polsce. Dom Wima Hofa, gdzie wszystko się zaczęło: zima po zimie przywoził tu ludzi, na śnieg i w zimno.",
      ar: "بيت عند سفح جبل سنيجكا، في جبال كاركونوشه في بولندا. بيت ويم هوف، حيث بدأ كل شيء: شتاءً بعد شتاء كان يأتي بالناس إلى هنا، إلى الثلج والبرد.",
      ru: "Дом у подножия Снежки, в Карконоше, в Польше. Дом Вима Хофа, где всё началось: зима за зимой он привозил сюда людей — в снег и в холод.",
    },
    {
      en: "Today it is the Wim Hof Center, a house of the Wim Hof Foundation. One group at a time: {places} participants, from Thursday to Sunday.",
      de: "Heute ist es das Wim Hof Center, ein Haus der Wim Hof Stiftung. Immer nur eine Gruppe: {places} Teilnehmer, von Donnerstag bis Sonntag.",
      es: "Hoy es el Wim Hof Center, una casa de la Fundación Wim Hof. Un solo grupo cada vez: {places} participantes, de jueves a domingo.",
      fr: "Aujourd'hui, c'est le Wim Hof Center, une maison de la Fondation Wim Hof. Un seul groupe à la fois : {places} participants, du jeudi au dimanche.",
      nl: "Nu is het het Wim Hof Center, een huis van de Wim Hof Stichting. Telkens één groep: {places} deelnemers, van donderdag tot zondag.",
      pl: "Dziś to Wim Hof Center, dom Fundacji Wima Hofa. Zawsze jedna grupa: {places} uczestnik, od czwartku do niedzieli.|Dziś to Wim Hof Center, dom Fundacji Wima Hofa. Zawsze jedna grupa: {places} uczestników, od czwartku do niedzieli.|Dziś to Wim Hof Center, dom Fundacji Wima Hofa. Zawsze jedna grupa: {places} uczestników, od czwartku do niedzieli.|Dziś to Wim Hof Center, dom Fundacji Wima Hofa. Zawsze jedna grupa: {places} uczestników, od czwartku do niedzieli.",
      ar: "واليوم هو Wim Hof Center، بيت تابع لمؤسسة ويم هوف. مجموعة واحدة في كل مرة: {places} مشارك، من الخميس إلى الأحد.|واليوم هو Wim Hof Center، بيت تابع لمؤسسة ويم هوف. مجموعة واحدة في كل مرة: مشارك واحد، من الخميس إلى الأحد.|واليوم هو Wim Hof Center، بيت تابع لمؤسسة ويم هوف. مجموعة واحدة في كل مرة: مشاركان، من الخميس إلى الأحد.|واليوم هو Wim Hof Center، بيت تابع لمؤسسة ويم هوف. مجموعة واحدة في كل مرة: {places} مشاركين، من الخميس إلى الأحد.|واليوم هو Wim Hof Center، بيت تابع لمؤسسة ويم هوف. مجموعة واحدة في كل مرة: {places} مشاركًا، من الخميس إلى الأحد.|واليوم هو Wim Hof Center، بيت تابع لمؤسسة ويم هوف. مجموعة واحدة في كل مرة: {places} مشارك، من الخميس إلى الأحد.",
      ru: "Сегодня это Wim Hof Center, дом Фонда Вима Хофа. Всегда одна группа: {places} участник, с четверга по воскресенье.|Сегодня это Wim Hof Center, дом Фонда Вима Хофа. Всегда одна группа: {places} участника, с четверга по воскресенье.|Сегодня это Wim Hof Center, дом Фонда Вима Хофа. Всегда одна группа: {places} участников, с четверга по воскресенье.|Сегодня это Wim Hof Center, дом Фонда Вима Хофа. Всегда одна группа: {places} участника, с четверга по воскресенье.",
    },
    {
      en: "This is the house from his book and from the films. Today it is becoming the Wim Hof Center.",
      de: "Das ist das Haus aus seinem Buch und aus den Filmen. Heute wird es zum Wim Hof Center.",
      es: "Es la casa de su libro y de las películas. Hoy se está convirtiendo en el Wim Hof Center.",
      fr: "C'est la maison de son livre et des films. Aujourd'hui, elle devient le Wim Hof Center.",
      nl: "Dit is het huis uit zijn boek en uit de films. Nu wordt het het Wim Hof Center.",
      pl: "To dom z jego książki i z filmów. Dziś staje się Wim Hof Center.",
      ar: "هذا هو البيت الذي في كتابه وفي الأفلام. واليوم يصبح Wim Hof Center.",
      ru: "Это дом из его книги и из фильмов. Сегодня он становится Wim Hof Center.",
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
      en: "In 2015 VICE came with cameras: The Superhuman World of Wim Hof. Since then the world knows what happens in these mountains.",
      de: "2015 kam VICE mit Kameras: The Superhuman World of Wim Hof. Seitdem weiß die Welt, was in diesen Bergen geschieht.",
      es: "En 2015 llegó VICE con cámaras: The Superhuman World of Wim Hof. Desde entonces, el mundo sabe lo que pasa en estas montañas.",
      fr: "En 2015, VICE est venu avec des caméras : The Superhuman World of Wim Hof. Depuis, le monde sait ce qui se passe dans ces montagnes.",
      nl: "In 2015 kwam VICE met camera's: The Superhuman World of Wim Hof. Sindsdien weet de wereld wat er in deze bergen gebeurt.",
      pl: "W 2015 roku przyjechało VICE z kamerami: The Superhuman World of Wim Hof. Od tamtej pory świat wie, co dzieje się w tych górach.",
      ar: "في عام 2015 جاءت VICE بكاميراتها: The Superhuman World of Wim Hof. ومنذ ذلك الحين يعرف العالم ما يجري في هذه الجبال.",
      ru: "В 2015 году приехал VICE с камерами: The Superhuman World of Wim Hof. С тех пор мир знает, что происходит в этих горах.",
    },
  ],
  sceptic: [
    {
      en: "In the winter of 2013 the American investigative journalist Scott Carney came to this house: Wim's farmhouse in Poland. He came to expose Wim as a fraud.",
      de: "Im Winter 2013 kam der amerikanische Investigativjournalist Scott Carney in Wims Bauernhaus in Polen. Er kam, um ihn als Betrüger zu entlarven.",
      es: "En el invierno de 2013, el periodista de investigación estadounidense Scott Carney llegó a la casa de campo de Wim en Polonia. Venía a desenmascararlo como un fraude.",
      fr: "À l'hiver 2013, le journaliste d'investigation américain Scott Carney est venu dans la ferme de Wim, en Pologne. Il venait le démasquer comme imposteur.",
      nl: "In de winter van 2013 kwam de Amerikaanse onderzoeksjournalist Scott Carney naar Wims boerderij in Polen. Hij kwam om hem als bedrieger te ontmaskeren.",
      pl: "Zimą 2013 roku amerykański dziennikarz śledczy Scott Carney przyjechał do wiejskiego domu Wima w Polsce. Przyjechał, by zdemaskować go jako oszusta.",
      ar: "في شتاء 2013 جاء الصحفي الاستقصائي الأمريكي سكوت كارني إلى بيت ويم الريفي في بولندا. جاء ليفضحه بوصفه محتالًا.",
      ru: "Зимой 2013 года американский журналист-расследователь Скотт Карни приехал на ферму Вима в Польше. Он приехал, чтобы разоблачить его как обманщика.",
    },
    {
      en: "He breathed, went into the cold and stayed with it. In the end he climbed Kilimanjaro in 28 hours, in nothing but running shorts and sneakers. His book about it, What Doesn't Kill Us, became a New York Times bestseller.",
      de: "Er atmete, ging in die Kälte und blieb dabei. Am Ende stieg er in 28 Stunden auf den Kilimandscharo, nur in Laufshorts und Turnschuhen. Sein Buch darüber, What Doesn't Kill Us, wurde ein New-York-Times-Bestseller.",
      es: "Respiró, se metió en el frío y siguió adelante. Al final subió el Kilimanjaro en 28 horas, solo con un pantalón corto de correr y zapatillas. Su libro, What Doesn't Kill Us, fue un éxito de ventas del New York Times.",
      fr: "Il a respiré, il est entré dans le froid, et il a continué. Pour finir, il a gravi le Kilimandjaro en 28 heures, vêtu d'un simple short de course et de baskets. Son livre, What Doesn't Kill Us, est devenu un best-seller du New York Times.",
      nl: "Hij ademde, ging de kou in en hield vol. Uiteindelijk beklom hij de Kilimanjaro in 28 uur, in niets dan een hardloopbroekje en sportschoenen. Zijn boek erover, What Doesn't Kill Us, werd een bestseller van de New York Times.",
      pl: "Oddychał, wchodził w zimno i wytrwał. W końcu wszedł na Kilimandżaro w 28 godzin, tylko w spodenkach do biegania i butach sportowych. Jego książka o tym, What Doesn't Kill Us, stała się bestsellerem „New York Timesa”.",
      ar: "تنفّس، ودخل البرد، وواصل. وفي النهاية صعد كليمنجارو في 28 ساعة، لا يرتدي سوى سروال جري قصير وحذاء رياضي. وأصبح كتابه عن ذلك، What Doesn't Kill Us، من الكتب الأكثر مبيعًا في قائمة نيويورك تايمز.",
      ru: "Он дышал, шёл в холод и не сдавался. В итоге он поднялся на Килиманджаро за 28 часов — в одних беговых шортах и кроссовках. Его книга об этом, What Doesn't Kill Us, стала бестселлером New York Times.",
    },
  ],
  study: [
    {
      en: "In 2014 twelve healthy men trained with Wim, the first four days in Poland: barefoot in the snow, in ice-cold water, bare-chested up a snowy mountain.",
      de: "2014 trainierten zwölf gesunde Männer mit Wim, die ersten vier Tage in Polen: barfuß im Schnee, im eiskalten Wasser, mit nacktem Oberkörper einen verschneiten Berg hinauf.",
      es: "En 2014, doce hombres sanos entrenaron con Wim, los cuatro primeros días en Polonia: descalzos en la nieve, en agua helada, subiendo con el torso desnudo una montaña nevada.",
      fr: "En 2014, douze hommes en bonne santé se sont entraînés avec Wim, les quatre premiers jours en Pologne : pieds nus dans la neige, dans l'eau glacée, torse nu sur une montagne enneigée.",
      nl: "In 2014 trainden twaalf gezonde mannen met Wim, de eerste vier dagen in Polen: blootsvoets in de sneeuw, in ijskoud water, met ontbloot bovenlijf een besneeuwde berg op.",
      pl: "W 2014 roku dwunastu zdrowych mężczyzn trenowało z Wimem, pierwsze cztery dni w Polsce: boso na śniegu, w lodowatej wodzie, z nagim torsem na ośnieżoną górę.",
      ar: "في عام 2014 تدرّب اثنا عشر رجلًا سليمًا مع ويم، الأيام الأربعة الأولى في بولندا: حفاةً على الثلج، وفي الماء المتجمّد، وصعودًا إلى جبل مكسوّ بالثلج عراة الصدور.",
      ru: "В 2014 году двенадцать здоровых мужчин тренировались с Вимом, первые четыре дня в Польше: босиком на снегу, в ледяной воде, с голым торсом на заснеженную гору.",
    },
    {
      en: "Then Radboud University Medical Center gave them a bacterial toxin that normally brings fever and chills. The trained men had fewer symptoms and more of an anti-inflammatory messenger: they had influenced their immune response at will. Until then this was thought impossible.",
      de: "Dann gab ihnen das Radboud-Universitätsklinikum ein Bakteriengift, das normalerweise Fieber und Schüttelfrost auslöst. Die Trainierten hatten weniger Beschwerden und mehr von einem entzündungshemmenden Botenstoff: Sie hatten ihre Immunantwort willentlich beeinflusst. Bis dahin galt das als unmöglich.",
      es: "Después, el Centro Médico Universitario Radboud les administró una toxina bacteriana que normalmente provoca fiebre y escalofríos. Los entrenados tuvieron menos síntomas y más de un mensajero antiinflamatorio: habían influido a voluntad en su respuesta inmunitaria. Hasta entonces se creía imposible.",
      fr: "Puis le centre médical universitaire Radboud leur a administré une toxine bactérienne qui provoque normalement fièvre et frissons. Les hommes entraînés avaient moins de symptômes et davantage d'un messager anti-inflammatoire : ils avaient influencé leur réponse immunitaire par la volonté. On tenait cela pour impossible.",
      nl: "Daarna gaf het Radboudumc hun een bacterieel gif dat normaal koorts en rillingen geeft. De getrainde mannen hadden minder klachten en meer van een ontstekingsremmende boodschapper: ze hadden hun immuunreactie bewust beïnvloed. Tot dan toe gold dat als onmogelijk.",
      pl: "Potem Centrum Medyczne Uniwersytetu Radboud podało im toksynę bakteryjną, która zwykle wywołuje gorączkę i dreszcze. Trenujący mieli mniej objawów i więcej przeciwzapalnego przekaźnika: z własnej woli wpłynęli na swoją odpowiedź immunologiczną. Do tej pory uważano to za niemożliwe.",
      ar: "ثم أعطاهم المركز الطبي لجامعة رادبود سمًّا بكتيريًا يسبّب عادةً الحمّى والقشعريرة. كانت أعراض المتدرّبين أقل، وكان لديهم قدر أكبر من ناقل مضاد للالتهاب: لقد أثّروا في استجابتهم المناعية بإرادتهم. وحتى ذلك الحين كان هذا يُعدّ مستحيلًا.",
      ru: "Затем Медицинский центр Университета Радбауд ввёл им бактериальный токсин, который обычно вызывает жар и озноб. У тренированных было меньше симптомов и больше противовоспалительного медиатора: они повлияли на свой иммунный ответ усилием воли. До тех пор это считалось невозможным.",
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
      en: "Much of what you see in it is what a weekend here is made of. Watch it, and you know where you are coming to.",
      de: "Vieles von dem, was du darin siehst, ist das, woraus ein Wochenende hier besteht. Schau ihn dir an, und du weißt, wohin du kommst.",
      es: "Mucho de lo que ves en ella es de lo que está hecho un fin de semana aquí. Mírala y sabrás adónde vienes.",
      fr: "Une grande partie de ce que tu y vois, c'est ce dont est fait un week-end ici. Regarde-le, et tu sauras où tu viens.",
      nl: "Veel van wat je erin ziet, is waar een weekend hier uit bestaat. Kijk hem, en je weet waar je naartoe komt.",
      pl: "Wiele z tego, co w nim widać, składa się na weekend tutaj. Obejrzyj go, a będziesz wiedzieć, dokąd przyjeżdżasz.",
      ar: "كثير مما تراه فيه هو ما تتكوّن منه عطلة نهاية الأسبوع هنا. شاهده، وستعرف إلى أين أنت قادم.",
      ru: "Многое из того, что вы в нём видите, — это и есть выходные здесь. Посмотрите его, и вы будете знать, куда едете.",
    },
  ],
  peak: [
    {
      en: "Scott Carney came to the house as a sceptic and wrote about his week for Playboy. On the last day Wim took him and three others up Śnieżka: bare-chested, through 60 centimetres of fresh snow, at −4 °C at the foot and −13 °C higher up. A skier stopped to take pictures; the ski patrol came on a snowmobile to see if they were all right.",
      de: "Scott Carney kam als Skeptiker ins Haus und schrieb für den Playboy über seine Woche. Am letzten Tag nahm Wim ihn und drei andere mit auf die Schneekoppe: mit nacktem Oberkörper, durch 60 Zentimeter Neuschnee, bei −4 °C am Fuß und −13 °C weiter oben. Ein Skifahrer hielt an, um Fotos zu machen; die Bergwacht kam mit dem Schneemobil, um nachzusehen, ob alles in Ordnung war.",
      es: "Scott Carney llegó a la casa como escéptico y escribió sobre su semana para Playboy. El último día, Wim lo llevó a él y a otros tres a lo alto del Śnieżka: con el torso desnudo, por 60 centímetros de nieve fresca, a −4 °C al pie y −13 °C más arriba. Un esquiador se paró a hacer fotos; la patrulla de esquí llegó en moto de nieve para ver si estaban bien.",
      fr: "Scott Carney est venu à la maison en sceptique et a raconté sa semaine pour Playboy. Le dernier jour, Wim l'a emmené avec trois autres au sommet du Śnieżka : torse nu, dans 60 centimètres de neige fraîche, par −4 °C au pied et −13 °C plus haut. Un skieur s'est arrêté pour prendre des photos ; la patrouille de ski est venue en motoneige voir si tout allait bien.",
      nl: "Scott Carney kwam als scepticus naar het huis en schreef voor Playboy over zijn week. Op de laatste dag nam Wim hem en drie anderen mee de Śnieżka op: met ontbloot bovenlijf, door 60 centimeter verse sneeuw, bij −4 °C aan de voet en −13 °C hogerop. Een skiër stopte om foto's te maken; de pistedienst kwam met een sneeuwscooter kijken of alles goed ging.",
      pl: "Scott Carney przyjechał do domu jako sceptyk i opisał swój tydzień dla Playboya. Ostatniego dnia Wim zabrał go i trzy inne osoby na Śnieżkę: z nagim torsem, przez 60 centymetrów świeżego śniegu, przy −4 °C u podnóża i −13 °C wyżej. Narciarz zatrzymał się, żeby robić zdjęcia; ratownicy przyjechali skuterem śnieżnym sprawdzić, czy wszystko w porządku.",
      ar: "جاء سكوت كارني إلى البيت متشكّكًا، وكتب عن أسبوعه لمجلة Playboy. وفي اليوم الأخير أخذه ويم مع ثلاثة آخرين إلى قمة سنيجكا: عراة الصدور، عبر 60 سنتيمترًا من الثلج الطازج، في −4 °م عند السفح و−13 °م في الأعلى. توقّف متزلّج ليلتقط الصور، وجاءت دورية التزلّج على زلّاجة آلية لتتأكد أنهم بخير.",
      ru: "Скотт Карни приехал в дом скептиком и написал о своей неделе для Playboy. В последний день Вим повёл его и ещё троих на Снежку: с голым торсом, по 60 сантиметрам свежего снега, при −4 °C у подножия и −13 °C выше. Лыжник остановился, чтобы сфотографировать их; горный патруль приехал на снегоходе проверить, всё ли в порядке.",
    },
    {
      en: "More than seven hours later, ninety metres below the summit, the wind rose and every step was harder than the last. Twenty minutes later he stood on top. Then the surprise: in the warmth of the observatory he began to shake. He had never been so cold, he wrote.",
      de: "Mehr als sieben Stunden später, neunzig Meter unter dem Gipfel, frischte der Wind auf, und jeder Schritt war schwerer als der davor. Zwanzig Minuten später stand er oben. Dann die Überraschung: In der Wärme des Observatoriums begann er zu zittern. So kalt sei ihm noch nie gewesen, schrieb er.",
      es: "Más de siete horas después, a noventa metros de la cima, se levantó el viento y cada paso costaba más que el anterior. Veinte minutos más tarde estaba arriba. Entonces, la sorpresa: al calor del observatorio empezó a temblar. Nunca había tenido tanto frío, escribió.",
      fr: "Plus de sept heures plus tard, à quatre-vingt-dix mètres du sommet, le vent s'est levé et chaque pas était plus dur que le précédent. Vingt minutes après, il était en haut. Puis la surprise : dans la chaleur de l'observatoire, il s'est mis à trembler. Il n'avait jamais eu aussi froid, a-t-il écrit.",
      nl: "Meer dan zeven uur later, negentig meter onder de top, stak de wind op en was elke stap zwaarder dan de vorige. Twintig minuten later stond hij boven. Toen de verrassing: in de warmte van het observatorium begon hij te rillen. Hij had het nog nooit zo koud gehad, schreef hij.",
      pl: "Ponad siedem godzin później, dziewięćdziesiąt metrów pod szczytem, zerwał się wiatr i każdy krok był trudniejszy od poprzedniego. Dwadzieścia minut później stał na górze. Potem niespodzianka: w cieple obserwatorium zaczął się trząść. Nigdy nie było mu tak zimno, napisał.",
      ar: "وبعد أكثر من سبع ساعات، على بُعد تسعين مترًا تحت القمة، اشتدّت الريح وصارت كل خطوة أصعب من سابقتها. وبعد عشرين دقيقة وقف على القمة. ثم جاءت المفاجأة: في دفء المرصد بدأ يرتجف. كتب أنه لم يشعر بالبرد هكذا قط.",
      ru: "Больше семи часов спустя, в девяноста метрах ниже вершины, поднялся ветер, и каждый шаг давался тяжелее предыдущего. Через двадцать минут он стоял наверху. А затем неожиданность: в тепле обсерватории его начало трясти. Так холодно ему ещё никогда не было, написал он.",
    },
    {
      en: "The mountain: 1,603 metres, the highest of the Karkonosze and of all the Sudetes, on the border with the Czech Republic. Fog some 300 days a year, winds of up to 234 km/h, a chapel consecrated in 1681, and an observatory of three discs whose engineer was inspired by flying saucers. On a weekend at the house it is your mountain too.",
      de: "Der Berg: 1.603 Meter, der höchste des Riesengebirges und der ganzen Sudeten, an der Grenze zu Tschechien. Nebel an rund 300 Tagen im Jahr, Wind bis 234 km/h, eine Kapelle, geweiht 1681, und ein Observatorium aus drei Scheiben, dessen Ingenieur sich von fliegenden Untertassen inspirieren ließ. An einem Wochenende im Haus ist es auch dein Berg.",
      es: "La montaña: 1.603 metros, la más alta de los Karkonosze y de todos los Sudetes, en la frontera con la República Checa. Niebla unos 300 días al año, vientos de hasta 234 km/h, una capilla consagrada en 1681 y un observatorio de tres discos cuyo ingeniero se inspiró en los platillos volantes. En un fin de semana en la casa, también es tu montaña.",
      fr: "La montagne : 1 603 mètres, la plus haute des Karkonosze et de tous les Sudètes, à la frontière tchèque. Du brouillard quelque 300 jours par an, des vents jusqu'à 234 km/h, une chapelle consacrée en 1681, et un observatoire de trois disques dont l'ingénieur s'est inspiré des soucoupes volantes. Le temps d'un week-end à la maison, c'est aussi ta montagne.",
      nl: "De berg: 1.603 meter, de hoogste van het Reuzengebergte en van de hele Sudeten, op de grens met Tsjechië. Mist op zo'n 300 dagen per jaar, wind tot 234 km/u, een kapel die in 1681 werd ingewijd, en een observatorium van drie schijven waarvan de ingenieur zich liet inspireren door vliegende schotels. Tijdens een weekend in het huis is het ook jouw berg.",
      pl: "Góra: 1603 metry, najwyższa w Karkonoszach i w całych Sudetach, na granicy z Czechami. Mgła przez około 300 dni w roku, wiatr do 234 km/h, kaplica konsekrowana w 1681 roku i obserwatorium z trzech dysków, którego inżynier inspirował się latającymi spodkami. Podczas weekendu w domu to także twoja góra.",
      ar: "الجبل: 1603 أمتار، أعلى قمم كاركونوشه والسوديت كلها، على الحدود مع التشيك. ضباب في نحو 300 يوم من السنة، ورياح تصل إلى 234 كم/س، وكنيسة صغيرة كُرّست عام 1681، ومرصد من ثلاثة أقراص استلهم مهندسه الأطباق الطائرة. وفي عطلة نهاية أسبوع في البيت، يصبح جبلك أنت أيضًا.",
      ru: "Гора: 1603 метра, высшая точка Карконоше и всех Судет, на границе с Чехией. Туман около 300 дней в году, ветер до 234 км/ч, часовня, освящённая в 1681 году, и обсерватория из трёх дисков, инженер которой вдохновлялся летающими тарелками. На выходных в доме это и ваша гора.",
    },
  ],
};
