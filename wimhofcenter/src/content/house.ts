import type { Translated } from "@/i18n/locales";
import { VICE_FILM } from "@/content/wim";

/**
 * The house, hex by hex: what it is (17 places, Thursday to Sunday, who leads it), and its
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
 * Pictures of the house, Paul's own, in winter: each a picture hex on /house, placed between the
 * hexes that open (see the page). `src` opens large, `hex` is the small one the hex shows;
 * `focus` is the part of the picture the hexagon keeps (CSS background-position).
 * Made from the originals turned upright and without their metadata (no place, no camera).
 */
export type HousePhoto = { key: string; src: string; hex: string; focus?: string; alt: Translated; credit?: string };
const shot = (key: string, alt: Translated, focus?: string): HousePhoto => ({
  key,
  src: `/media/house/${key}.jpg`,
  hex: `/media/house/${key}-hex.jpg`,
  focus,
  alt,
});
export const housePhotos: HousePhoto[] = [
  shot("lane", {
    en: "The house from the lane: snow on the roofs, a stone wall, a spruce beside it.",
    de: "Das Haus vom Weg aus: Schnee auf den Dächern, eine Steinmauer, eine Fichte daneben.",
    es: "La casa desde el camino: nieve en los tejados, un muro de piedra y un abeto al lado.",
    fr: "La maison depuis le chemin : neige sur les toits, un mur de pierre, un épicéa à côté.",
    nl: "Het huis vanaf het pad: sneeuw op de daken, een stenen muur, een spar ernaast.",
    pl: "Dom widziany z drogi: śnieg na dachach, kamienny mur, obok świerk.",
    ar: "البيت من الطريق: ثلج على الأسطح، وجدار من الحجر، وشجرة تنوب بجانبه.",
    ru: "Дом с дороги: снег на крышах, каменная стена, рядом ель.",
  }, "50% 45%"),
  shot("garden", {
    en: "The house from the garden, deep in snow; carved wooden figures stand on the slope.",
    de: "Das Haus vom Garten aus, tief verschneit; am Hang stehen geschnitzte Holzfiguren.",
    es: "La casa desde el jardín, cubierta de nieve; en la ladera hay figuras talladas en madera.",
    fr: "La maison depuis le jardin, sous la neige ; des figures sculptées en bois se dressent sur la pente.",
    nl: "Het huis vanuit de tuin, diep in de sneeuw; op de helling staan gesneden houten figuren.",
    pl: "Dom od strony ogrodu, w głębokim śniegu; na zboczu stoją rzeźbione drewniane postacie.",
    ar: "البيت من الحديقة تحت الثلج؛ وعلى المنحدر تماثيل منحوتة من الخشب.",
    ru: "Дом со стороны сада, в глубоком снегу; на склоне стоят резные деревянные фигуры.",
  }),
  shot("room", {
    en: "The room with the long tables, low sun on the wooden ceiling; through the door, the wooden sun.",
    de: "Der Raum mit den langen Tischen, tiefe Sonne auf der Holzdecke; durch die Tür die Holzsonne.",
    es: "La sala de las mesas largas, sol bajo sobre el techo de madera; tras la puerta, el sol de madera.",
    fr: "La salle aux longues tables, soleil bas sur le plafond de bois ; par la porte, le soleil de bois.",
    nl: "De ruimte met de lange tafels, laag zonlicht op het houten plafond; door de deur de houten zon.",
    pl: "Sala z długimi stołami, niskie słońce na drewnianym suficie; za drzwiami drewniane słońce.",
    ar: "الغرفة ذات الطاولات الطويلة، وشمس منخفضة على السقف الخشبي؛ ومن الباب تظهر الشمس الخشبية.",
    ru: "Комната с длинными столами, низкое солнце на деревянном потолке; за дверью деревянное солнце.",
  }),
  shot("sun", {
    en: "The wooden sun inside the house: planks around a small round window.",
    de: "Die Holzsonne im Haus: Bretter rund um ein kleines rundes Fenster.",
    es: "El sol de madera dentro de la casa: tablas alrededor de una pequeña ventana redonda.",
    fr: "Le soleil de bois dans la maison : des planches autour d'une petite fenêtre ronde.",
    nl: "De houten zon in het huis: planken rond een klein rond raam.",
    pl: "Drewniane słońce w domu: deski wokół małego okrągłego okienka.",
    ar: "الشمس الخشبية داخل البيت: ألواح حول نافذة صغيرة مستديرة.",
    ru: "Деревянное солнце в доме: доски вокруг маленького круглого окошка.",
  }),
  shot("carving", {
    en: "A carved wooden face in the garden, snow on its cap.",
    de: "Ein geschnitztes Holzgesicht im Garten, Schnee auf der Mütze.",
    es: "Un rostro tallado en madera en el jardín, con nieve sobre el gorro.",
    fr: "Un visage sculpté dans le bois, au jardin, de la neige sur son bonnet.",
    nl: "Een gesneden houten gezicht in de tuin, sneeuw op de muts.",
    pl: "Rzeźbiona drewniana twarz w ogrodzie, śnieg na czapce.",
    ar: "وجه منحوت من الخشب في الحديقة، والثلج على قبعته.",
    ru: "Резное деревянное лицо в саду, снег на шапке.",
  }),
  shot("ice", {
    en: "Wood under ice, a small flame beside it.",
    de: "Holz unter Eis, daneben eine kleine Flamme.",
    es: "Madera bajo el hielo y, al lado, una pequeña llama.",
    fr: "Du bois sous la glace, une petite flamme à côté.",
    nl: "Hout onder ijs, een klein vlammetje ernaast.",
    pl: "Drewno pod lodem, obok mały płomień.",
    ar: "خشب تحت الجليد، وبجانبه لهب صغير.",
    ru: "Дерево подо льдом, рядом маленький огонёк.",
  }),
  shot("profile", {
    en: "A carved face in profile; behind it, the garden under snow.",
    de: "Ein geschnitztes Gesicht im Profil; dahinter der verschneite Garten.",
    es: "Un rostro tallado de perfil; detrás, el jardín bajo la nieve.",
    fr: "Un visage sculpté de profil ; derrière, le jardin sous la neige.",
    nl: "Een gesneden gezicht van opzij; erachter de tuin onder de sneeuw.",
    pl: "Rzeźbiona twarz z profilu; za nią ogród pod śniegiem.",
    ar: "وجه منحوت من الجانب؛ وخلفه الحديقة تحت الثلج.",
    ru: "Резное лицо в профиль; за ним сад под снегом.",
  }, "50% 42%"),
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

/** a paragraph: English first, the other languages once the site is finished (until then: English) */
export type Para = Partial<Translated> & { en: string };

export const houseText: Record<HouseSheet, Para[]> = {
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
      en: "Today it is the Wim Hof Center, a house of the Wim Hof Foundation. One group at a time: 17 participants, from Thursday to Sunday.",
      de: "Heute ist es das Wim Hof Center, ein Haus der Wim Hof Stiftung. Immer nur eine Gruppe: 17 Teilnehmer, von Donnerstag bis Sonntag.",
      es: "Hoy es el Wim Hof Center, una casa de la Fundación Wim Hof. Un solo grupo cada vez: 17 participantes, de jueves a domingo.",
      fr: "Aujourd'hui, c'est le Wim Hof Center, une maison de la Fondation Wim Hof. Un seul groupe à la fois : 17 participants, du jeudi au dimanche.",
      nl: "Nu is het het Wim Hof Center, een huis van de Wim Hof Stichting. Telkens één groep: 17 deelnemers, van donderdag tot zondag.",
      pl: "Dziś to Wim Hof Center, dom Fundacji Wima Hofa. Zawsze jedna grupa: 17 uczestników, od czwartku do niedzieli.",
      ar: "واليوم هو Wim Hof Center، بيت تابع لمؤسسة ويم هوف. مجموعة واحدة في كل مرة: 17 مشاركًا، من الخميس إلى الأحد.",
      ru: "Сегодня это Wim Hof Center, дом Фонда Вима Хофа. Всегда одна группа: 17 участников, с четверга по воскресенье.",
    },
    { en: "This is the house from his book and from the films. Today it is becoming the Wim Hof Center." },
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
    { en: "In 2015 VICE came to Wim in Poland with a camera. Their film, The Superhuman World of Wim Hof, shows the training here, in these mountains and in this house: the breathing, the snow, the ice-cold water, the climb." },
    { en: "Much of what you see in it is what a weekend here is made of. Watch it, and you know where you are coming to." },
  ],
  peak: [
    { en: "Scott Carney came to the house as a sceptic and wrote about his week for Playboy. On the last day Wim took him and three others up Śnieżka: bare-chested, through 60 centimetres of fresh snow, at −4 °C at the foot and −13 °C higher up. A skier stopped to take pictures; the ski patrol came on a snowmobile to see if they were all right." },
    { en: "More than seven hours later, ninety metres below the summit, the wind rose and every step was harder than the last. Twenty minutes later he stood on top. Then the surprise: in the warmth of the observatory he began to shake. He had never been so cold, he wrote." },
    { en: "The mountain: 1,603 metres, the highest of the Karkonosze and of all the Sudetes, on the border with the Czech Republic. Fog some 300 days a year, winds of up to 234 km/h, a chapel consecrated in 1681, and an observatory of three discs whose engineer was inspired by flying saucers. On a weekend at the house it is your mountain too." },
  ],
};
