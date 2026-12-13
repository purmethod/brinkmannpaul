import type { Translated } from "@/i18n/locales";

/**
 * Wim Hof's life, hex by hex: what he did, when and where. Only what the sources below agree on
 * (Wikipedia in English, German and Dutch, and the Guinness entries they cite); where they differ,
 * the hex says less rather than more. Figures as the records give them.
 */
export type LifeStep = {
  key: string;
  /** the year, or an age when there is no year */
  when: Translated | string;
  title: Translated;
  text: Translated;
  href?: string;
};

/** the VICE film, shot where it all began: on YouTube, from VICE's own channel */
export const VICE_FILM = "https://www.youtube.com/watch?v=VaMjhwFE1Zw";

/** the line on the "born" hex */
export const bornText: Translated = {
  en: "In Sittard, one of nine children.",
  de: "In Sittard, eines von neun Kindern.",
  es: "En Sittard, uno de nueve hijos.",
  fr: "À Sittard, l'un de neuf enfants.",
  nl: "In Sittard, een van negen kinderen.",
  pl: "W Sittard, jako jedno z dziewięciorga dzieci.",
  ar: "في سيتارد، واحد من تسعة أطفال.",
  ru: "В Ситтарде, один из девяти детей.",
};

export const life: LifeStep[] = [
  {
    key: "seventeen",
    when: { en: "At 17", de: "Mit 17", es: "A los 17", fr: "À 17 ans", nl: "Op 17", pl: "W wieku 17 lat", ar: "في السابعة عشرة", ru: "В 17 лет" },
    title: { en: "The first cold", de: "Die erste Kälte", es: "El primer frío", fr: "Le premier froid", nl: "De eerste kou", pl: "Pierwsze zimno", ar: "البرد الأول", ru: "Первый холод" },
    text: {
      en: "The urge to jump into the frozen water of a canal.",
      de: "Der Drang, ins gefrorene Wasser eines Kanals zu springen.",
      es: "Las ganas de saltar al agua helada de un canal.",
      fr: "L'envie de sauter dans l'eau gelée d'un canal.",
      nl: "De drang om in het bevroren water van een gracht te springen.",
      pl: "Pragnienie, by wskoczyć do zamarzniętej wody kanału.",
      ar: "رغبة في القفز إلى الماء المتجمّد في قناة.",
      ru: "Желание прыгнуть в ледяную воду канала.",
    },
  },
  {
    key: "grief",
    when: "1995",
    title: { en: "Through the grief", de: "Durch die Trauer", es: "A través del duelo", fr: "À travers le deuil", nl: "Door het verdriet", pl: "Przez żałobę", ar: "عبر الحزن", ru: "Сквозь горе" },
    text: {
      en: "After his wife's death, the cold became his way through.",
      de: "Nach dem Tod seiner Frau wird die Kälte sein Weg hindurch.",
      es: "Tras la muerte de su esposa, el frío fue su camino.",
      fr: "Après la mort de sa femme, le froid devient son chemin.",
      nl: "Na de dood van zijn vrouw werd de kou zijn weg erdoorheen.",
      pl: "Po śmierci żony zimno stało się jego drogą.",
      ar: "بعد وفاة زوجته، صار البرد طريقه للعبور.",
      ru: "После смерти жены холод стал его путём.",
    },
  },
  {
    key: "under-ice",
    when: "2000",
    title: { en: "57.5 m under ice", de: "57,5 m unter dem Eis", es: "57,5 m bajo el hielo", fr: "57,5 m sous la glace", nl: "57,5 m onder het ijs", pl: "57,5 m pod lodem", ar: "57.5 م تحت الجليد", ru: "57,5 м подо льдом" },
    text: {
      en: "Swimming under the ice in Finland. A Guinness World Record.",
      de: "Unter dem Eis in Finnland. Ein Weltrekord.",
      es: "Nadando bajo el hielo en Finlandia. Un récord Guinness.",
      fr: "À la nage sous la glace, en Finlande. Un record Guinness.",
      nl: "Zwemmend onder het ijs in Finland. Een Guinness-wereldrecord.",
      pl: "Pływanie pod lodem w Finlandii. Rekord Guinnessa.",
      ar: "سباحة تحت الجليد في فنلندا. رقم قياسي في غينيس.",
      ru: "Заплыв подо льдом в Финляндии. Рекорд Гиннесса.",
    },
  },
  {
    key: "half-marathon",
    when: "2007",
    title: { en: "Barefoot on snow", de: "Barfuß im Schnee", es: "Descalzo en la nieve", fr: "Pieds nus sur la neige", nl: "Blootsvoets in de sneeuw", pl: "Boso po śniegu", ar: "حافيًا على الثلج", ru: "Босиком по снегу" },
    text: {
      en: "A half marathon in Finland at −20 °C and colder: 2:16:34.",
      de: "21 km in Finnland, bei −20 °C und kälter: 2:16:34.",
      es: "Media maratón en Finlandia, a −20 °C y menos: 2:16:34.",
      fr: "Un semi-marathon en Finlande, par −20 °C et moins : 2:16:34.",
      nl: "Een halve marathon in Finland, bij −20 °C en kouder: 2:16:34.",
      pl: "Półmaraton w Finlandii, przy −20 °C i zimniej: 2:16:34.",
      ar: "نصف ماراثون في فنلندا، في −20 °م وأبرد: 2:16:34.",
      ru: "Полумарафон в Финляндии, при −20 °C и холоднее: 2:16:34.",
    },
  },
  {
    key: "everest",
    when: "2007",
    title: { en: "Everest in shorts", de: "Everest in Shorts", es: "El Everest en pantalón corto", fr: "L'Everest en short", nl: "Everest in korte broek", pl: "Everest w szortach", ar: "إيفرست بسروال قصير", ru: "Эверест в шортах" },
    text: {
      en: "Up to 7,400 m, without bottled oxygen.",
      de: "Bis auf 7.400 m, ohne Flaschensauerstoff.",
      es: "Hasta 7.400 m, sin oxígeno embotellado.",
      fr: "Jusqu'à 7 400 m, sans oxygène en bouteille.",
      nl: "Tot 7.400 m, zonder flessenzuurstof.",
      pl: "Do 7400 m, bez tlenu z butli.",
      ar: "حتى 7,400 م، دون أكسجين معبأ.",
      ru: "До 7400 м, без баллонного кислорода.",
    },
  },
  {
    key: "arctic-marathon",
    when: "2009",
    title: { en: "Arctic marathon", de: "Polar\u00admarathon", es: "Maratón ártico", fr: "Marathon arctique", nl: "Poolmarathon", pl: "Maraton polarny", ar: "ماراثون قطبي", ru: "Полярный марафон" },
    text: {
      en: "42 km in shorts, near −20 °C, in 5 h 25 min.",
      de: "42 km in Shorts, bei fast −20 °C, in 5 h 25 min.",
      es: "42 km en pantalón corto, cerca de −20 °C, en 5 h 25 min.",
      fr: "42 km en short, près de −20 °C, en 5 h 25.",
      nl: "42 km in korte broek, bij bijna −20 °C, in 5 u 25 min.",
      pl: "42 km w szortach, przy prawie −20 °C, w 5 h 25 min.",
      ar: "42 كم بسروال قصير، في نحو −20 °م، خلال 5 س 25 د.",
      ru: "42 км в шортах, почти при −20 °C, за 5 ч 25 мин.",
    },
  },
  {
    key: "ice",
    when: "2010",
    title: { en: "Up to his neck in ice", de: "Bis zum Hals im Eis", es: "Hasta el cuello en hielo", fr: "Jusqu'au cou dans la glace", nl: "Tot zijn nek in het ijs", pl: "Po szyję w lodzie", ar: "حتى العنق في الجليد", ru: "По шею во льду" },
    text: {
      en: "More than 1 h 40 min. He broke his own record several times.",
      de: "Mehr als 1 h 40 min. Er brach seinen eigenen Rekord mehrmals.",
      es: "Más de 1 h 40 min. Batió su récord varias veces.",
      fr: "Plus d'1 h 40. Il a battu son propre record plusieurs fois.",
      nl: "Meer dan 1 u 40 min. Hij verbrak zijn eigen record meermaals.",
      pl: "Ponad 1 h 40 min. Kilka razy pobił własny rekord.",
      ar: "أكثر من ساعة و40 دقيقة. حطّم رقمه مرّات عدّة.",
      ru: "Больше 1 ч 40 мин. Несколько раз бил свой рекорд.",
    },
  },
  {
    key: "namib",
    when: "2011",
    title: { en: "Namib Desert", de: "Wüste Namib", es: "Desierto de Namib", fr: "Désert du Namib", nl: "Namibwoestijn", pl: "Pustynia Namib", ar: "صحراء ناميب", ru: "Пустыня Намиб" },
    text: {
      en: "A marathon through the heat, without drinking water.",
      de: "Ein ganzer Marathon in der Hitze, ohne Wasser zu trinken.",
      es: "Una maratón entera en el calor, sin beber agua.",
      fr: "Un marathon complet dans la chaleur, sans boire d'eau.",
      nl: "Een hele marathon in de hitte, zonder water te drinken.",
      pl: "Cały maraton w upale, bez picia wody.",
      ar: "ماراثون كامل في الحرّ، دون شرب الماء.",
      ru: "Целый марафон в жару, без воды.",
    },
  },
  {
    key: "lab",
    when: "2011",
    title: { en: "Into the lab", de: "Ins Labor", es: "Al laboratorio", fr: "Au laboratoire", nl: "Het lab in", pl: "Do laboratorium", ar: "إلى المختبر", ru: "В лабораторию" },
    text: {
      en: "Radboud University starts to measure what he does.",
      de: "Die Radboud-Universität beginnt zu messen, was er tut.",
      es: "La Universidad de Radboud empieza a medir lo que hace.",
      fr: "L'université Radboud commence à mesurer ce qu'il fait.",
      nl: "De Radboud Universiteit gaat meten wat hij doet.",
      pl: "Uniwersytet Radboud zaczyna mierzyć, co on robi.",
      ar: "تبدأ جامعة رادبود بقياس ما يفعله.",
      ru: "Университет Радбауд начинает измерять, что он делает.",
    },
    href: "/science#case-study-2012",
  },
  {
    key: "film",
    when: "2015",
    title: { en: "The film", de: "Der Film", es: "La película", fr: "Le film", nl: "De film", pl: "Film", ar: "الفيلم", ru: "Фильм" },
    text: {
      en: "VICE: The Superhuman World of Wim Hof.",
      de: "VICE: The Superhuman World of Wim Hof.",
      es: "VICE: The Superhuman World of Wim Hof.",
      fr: "VICE : The Superhuman World of Wim Hof.",
      nl: "VICE: The Superhuman World of Wim Hof.",
      pl: "VICE: The Superhuman World of Wim Hof.",
      ar: "VICE: The Superhuman World of Wim Hof.",
      ru: "VICE: The Superhuman World of Wim Hof.",
    },
    href: VICE_FILM,
  },
  {
    key: "book",
    when: "2020",
    title: { en: "The book", de: "Das Buch", es: "El libro", fr: "Le livre", nl: "Het boek", pl: "Książka", ar: "الكتاب", ru: "Книга" },
    text: {
      en: "The Wim Hof Method, published by Penguin Random House.",
      de: "The Wim Hof Method, erschienen bei Penguin Random House.",
      es: "The Wim Hof Method, publicado por Penguin Random House.",
      fr: "The Wim Hof Method, paru chez Penguin Random House.",
      nl: "De Wim Hof Methode, uitgegeven door Penguin Random House.",
      pl: "The Wim Hof Method, wydana przez Penguin Random House.",
      ar: "The Wim Hof Method، صادر عن Penguin Random House.",
      ru: "The Wim Hof Method, изд. Penguin Random House.",
    },
    href: "https://www.penguin.co.uk/books/440919/the-wim-hof-method-by-wim-hof/9781846046308",
  },
];

/** the one rule that keeps the breathing safe, said plainly */
export const safety: { title: Translated; text: Translated } = {
  title: { en: "Safely", de: "Sicher", es: "Con seguridad", fr: "En sécurité", nl: "Veilig", pl: "Bezpiecznie", ar: "بأمان", ru: "Безопасно" },
  text: {
    en: "Never do the breathing in or near water, or while driving.",
    de: "Die Atmung nie im oder am Wasser üben, nie beim Fahren.",
    es: "Nunca respires así en el agua o cerca, ni al conducir.",
    fr: "Jamais la respiration dans ou près de l'eau, ni au volant.",
    nl: "Doe de ademhaling nooit in of bij water, of tijdens het rijden.",
    pl: "Nigdy nie ćwicz oddechu w wodzie ani przy niej, ani za kierownicą.",
    ar: "لا تمارس التنفّس أبدًا في الماء أو قربه، ولا أثناء القيادة.",
    ru: "Никогда не дышите так в воде, у воды или за рулём.",
  },
};

/** behind the safety hex: the rule in full, and who talks to a doctor first (as the waiver lists it) */
export const safetySheet: Translated[] = [
  {
    en: "The breathing can make you faint. So never do it in or near water, in the bath, while driving, or anywhere a fall could hurt you. Do it sitting or lying down.",
    de: "Die Atmung kann dich ohnmächtig werden lassen. Darum nie im oder am Wasser, nie in der Badewanne, nie beim Fahren und nie dort, wo ein Sturz dich verletzen kann. Übe im Sitzen oder Liegen.",
    es: "La respiración puede hacer que te desmayes. Por eso nunca en el agua ni cerca de ella, ni en la bañera, ni al conducir, ni donde una caída pueda herirte. Practícala sentado o tumbado.",
    fr: "La respiration peut te faire perdre connaissance. Donc jamais dans l'eau ni près de l'eau, ni dans le bain, ni au volant, ni là où une chute pourrait te blesser. Pratique assis ou allongé.",
    nl: "De ademhaling kan je laten flauwvallen. Doe haar daarom nooit in of bij water, niet in bad, niet achter het stuur en nergens waar een val je kan verwonden. Oefen zittend of liggend.",
    pl: "Ten oddech może sprawić, że zemdlejesz. Dlatego nigdy w wodzie ani przy wodzie, nie w wannie, nie za kierownicą i nie tam, gdzie upadek mógłby cię zranić. Ćwicz na siedząco lub na leżąco.",
    ar: "قد يُفقدك هذا التنفّس وعيك. لذلك لا تمارسه أبدًا في الماء أو قربه، ولا في حوض الاستحمام، ولا أثناء القيادة، ولا حيث قد يؤذيك السقوط. مارسه جالسًا أو مستلقيًا.",
    ru: "От такого дыхания можно потерять сознание. Поэтому никогда не дышите так в воде или у воды, в ванне, за рулём и там, где падение может вас травмировать. Практикуйте сидя или лёжа.",
  },
  {
    en: "Talk to a doctor first if you are pregnant or have epilepsy, heart or vascular disease (such as coronary heart disease, heart failure or a past stroke), high blood pressure treated with medication, kidney failure, cold urticaria or Raynaud's syndrome (type II).",
    de: "Sprich vorher mit einer Ärztin oder einem Arzt, wenn du schwanger bist oder Epilepsie hast, eine Herz- oder Gefäßerkrankung (etwa koronare Herzkrankheit, Herzschwäche oder einen früheren Schlaganfall), medikamentös behandelten Bluthochdruck, Nierenversagen, Kälteurtikaria oder das Raynaud-Syndrom (Typ II).",
    es: "Habla antes con un médico si estás embarazada o tienes epilepsia, una enfermedad cardiovascular (como cardiopatía coronaria, insuficiencia cardíaca o un ictus previo), hipertensión tratada con medicación, insuficiencia renal, urticaria por frío o síndrome de Raynaud (tipo II).",
    fr: "Parles-en d'abord à un médecin si tu es enceinte ou si tu as une épilepsie, une maladie cardiovasculaire (maladie coronarienne, insuffisance cardiaque, antécédent d'AVC), une hypertension traitée par médicaments, une insuffisance rénale, une urticaire au froid ou un syndrome de Raynaud (type II).",
    nl: "Overleg eerst met een arts als je zwanger bent of epilepsie hebt, een hart- of vaatziekte (zoals coronaire hartziekte, hartfalen of een eerdere beroerte), hoge bloeddruk waarvoor je medicijnen neemt, nierfalen, koude-urticaria of het syndroom van Raynaud (type II).",
    pl: "Najpierw porozmawiaj z lekarzem, jeśli jesteś w ciąży lub masz padaczkę, chorobę serca lub naczyń (np. chorobę wieńcową, niewydolność serca lub przebyty udar), nadciśnienie leczone lekami, niewydolność nerek, pokrzywkę z zimna albo zespół Raynauda (typu II).",
    ar: "تحدّث إلى طبيب أولًا إن كنتِ حاملًا، أو إن كان لديك صرع، أو مرض في القلب أو الأوعية الدموية (مثل مرض الشريان التاجي أو قصور القلب أو سكتة دماغية سابقة)، أو ارتفاع ضغط الدم المعالَج بالأدوية، أو فشل كلوي، أو شرى البرد، أو متلازمة رينو (النوع الثاني).",
    ru: "Сначала поговорите с врачом, если вы беременны или у вас эпилепсия, болезнь сердца или сосудов (например, ишемическая болезнь сердца, сердечная недостаточность или перенесённый инсульт), гипертония, которую лечат лекарствами, почечная недостаточность, холодовая крапивница или синдром Рейно (II типа).",
  },
  {
    en: "Before you pay for a place at the house, you confirm this.",
    de: "Bevor du einen Platz im Haus bezahlst, bestätigst du das.",
    es: "Antes de pagar tu plaza en la casa, lo confirmas.",
    fr: "Avant de payer ta place à la maison, tu le confirmes.",
    nl: "Voordat je een plek in het huis betaalt, bevestig je dit.",
    pl: "Zanim zapłacisz za miejsce w domu, potwierdzasz to.",
    ar: "قبل أن تدفع ثمن مكانك في البيت، تؤكّد ذلك.",
    ru: "Перед оплатой места в доме вы подтверждаете это.",
  },
];

/**
 * Photos of Wim with a free licence (Wikimedia Commons), shown with their credit. A photo appears
 * once its file is in /public/media/wim (src set); until then its hex is simply not there.
 */
export type WimPhoto = {
  key: string;
  src: string | null;
  alt: Translated;
  author: string;
  license: string;
  licenseUrl: string;
  source: string;
};

export const wimPhotos: WimPhoto[] = [
  {
    key: "portrait-2019",
    src: null, // /media/wim/portrait-2019.jpg
    alt: {
      en: "Wim Hof, 2019",
      de: "Wim Hof, 2019",
      es: "Wim Hof, 2019",
      fr: "Wim Hof, 2019",
      nl: "Wim Hof, 2019",
      pl: "Wim Hof, 2019",
      ar: "ويم هوف، 2019",
      ru: "Вим Хоф, 2019",
    },
    author: "Stefan Brending",
    license: "CC BY-SA 3.0 DE",
    licenseUrl: "https://creativecommons.org/licenses/by-sa/3.0/de/legalcode",
    source: "https://commons.wikimedia.org/wiki/File:2019_Wim_Hof_-_by_2eight_-_DSC6933.jpg",
  },
  {
    key: "ice-2007",
    src: null, // /media/wim/ice-2007.jpg
    alt: {
      en: "Wim Hof in the ice, Rotterdam 2007",
      de: "Wim Hof im Eis, Rotterdam 2007",
      es: "Wim Hof en el hielo, Róterdam 2007",
      fr: "Wim Hof dans la glace, Rotterdam 2007",
      nl: "Wim Hof in het ijs, Rotterdam 2007",
      pl: "Wim Hof w lodzie, Rotterdam 2007",
      ar: "ويم هوف في الجليد، روتردام 2007",
      ru: "Вим Хоф во льду, Роттердам 2007",
    },
    author: "Aad Villerius",
    license: "CC BY-SA 2.0",
    licenseUrl: "https://creativecommons.org/licenses/by-sa/2.0/deed.en",
    source: "https://commons.wikimedia.org/wiki/File:Wim_Hof.jpg",
  },
  {
    key: "amsterdam-2015",
    src: null, // /media/wim/amsterdam-2015.jpg
    alt: {
      en: "Wim Hof at Theater Amsterdam, 2015",
      de: "Wim Hof im Theater Amsterdam, 2015",
      es: "Wim Hof en el Theater Amsterdam, 2015",
      fr: "Wim Hof au Theater Amsterdam, 2015",
      nl: "Wim Hof in Theater Amsterdam, 2015",
      pl: "Wim Hof w Theater Amsterdam, 2015",
      ar: "ويم هوف في Theater Amsterdam، 2015",
      ru: "Вим Хоф в Theater Amsterdam, 2015",
    },
    author: "Kees en Margriet",
    license: "CC BY 2.0",
    licenseUrl: "https://creativecommons.org/licenses/by/2.0/deed.en",
    source: "https://commons.wikimedia.org/wiki/File:Wim_Hof_at_Theater_Amsterdam.jpg",
  },
];

/**
 * Behind each hex of Wim's life: the story in a few lines (English first; translated once the site
 * is finished), and the best piece the web has on it, a different one for every hex: Guinness World
 * Records, Goalcast, Rolling Stone, Outside, the Himalayan Database, RunningBE, NBC News (AP),
 * Red Bull, Radboud's own report, VICE. Only what those pages say (checked December 2026); where
 * they differ, the text says so or says less.
 */
export type LifeSheet = {
  paragraphs: string[];
  more?: { label: string; href: string; external?: boolean };
  sources?: { label: string; href: string }[];
};

const SRC = {
  guinness: { label: "Guinness World Records: Wim Hof, the Iceman", href: "https://www.guinnessworldrecords.com/records/hall-of-fame/wim-hof-the-iceman" },
  week: { label: "The Week (2022): Wim Hof, the Iceman", href: "https://theweek.com/news/people/956472/who-is-wim-hof" },
  goalcast: { label: "Goalcast (2024): the Iceman's heroic journey", href: "https://www.goalcast.com/wim-hof-iceman/" },
  outside: {
    label: "Outside (2020), Susan Casey: the highly effective madness of Wim Hof",
    href: "https://www.outsideonline.com/outdoor-adventure/exploration-survival/wim-hof-method/",
  },
  tatler: { label: "Tatler Asia (2026): Wim Hof and the body's inner pharmacy", href: "https://www.tatlerasia.com/power-purpose/leadership/wim-hof-ice-man" },
  rollingStone: {
    label: "Rolling Stone (2018): Wim Hof says he holds the key to a healthy life",
    href: "https://au.rollingstone.com/culture/culture-news/wim-hof-says-he-holds-the-key-to-a-healthy-life-but-will-anyone-listen-2226/",
  },
  guinnessGrief: {
    label: "Guinness World Records (2024): how ice swimming helped Wim Hof heal",
    href: "https://www.guinnessworldrecords.com/news/2024/2/how-ice-swimming-in-freezing-waters-helped-wim-hof-heal-after-wifes-suicide-763853",
  },
  howes: { label: "The School of Greatness: Wim Hof in his own words", href: "https://lewishowes.com/legacy/wim-hof-breathe/" },
  guinnessHalf: {
    label: "Guinness World Records (2024): his half marathon record is broken",
    href: "https://www.guinnessworldrecords.com/news/commercial/2024/3/topless-man-braves-cold-to-run-fastest-barefoot-ice-half-marathon-in-snowy-mounta-767656",
  },
  himalaya: { label: "Himalayan Database: Everest 2007, Dutch expedition", href: "https://himalayan-database.climbing-history.org/expedition/EVER07125/2007" },
  runningBe: { label: "RunningBE (2010, in Dutch): a marathon almost naked at −20 °C", href: "https://running.be/marathon-in-zn-blootje-bij-20c/" },
  daredevils: { label: "Firecracker Films for Channel 4: Daredevils, The Ice Man", href: "https://www.firecrackerfilms.com/tv-production/daredevils/" },
  nbc: { label: "NBC News, The Associated Press (2008): Ice man plays it cool", href: "https://www.nbcnews.com/id/wbna22870215" },
  redBull: { label: "Red Bull (2015): this guy can sit in ice for two hours", href: "https://www.redbull.com/int-en/meet-the-record-holder-of-the-longest-icebath" },
  ferriss: { label: "Tim Ferriss (2015): The Iceman", href: "https://tim.blog/2015/09/07/the-iceman-wim-hof/" },
  radboud: {
    label: "Radboud University via ScienceDaily (2011): research on the Iceman",
    href: "https://www.sciencedaily.com/releases/2011/04/110422090203.htm",
  },
  pnas: { label: "Kox et al., PNAS 2014", href: "https://doi.org/10.1073/pnas.1322174111" },
  smithsonian: { label: "Smithsonian (2018): science explains how the Iceman resists extreme cold", href: "https://www.smithsonianmag.com/science-nature/science-explains-how-iceman-resists-extreme-cold-180969134/" },
  vice: { label: "VICE: Inside the Superhuman World of the Iceman", href: "https://www.vice.com/en/article/inside-the-superhuman-world-of-the-iceman" },
};
const read = (where: string, href: string) => ({ label: `Read it at ${where}`, href, external: true });

export const lifeSheets: Record<string, LifeSheet> = {
  wim: {
    paragraphs: [
      "Wim Hof, born in 1959 in the Netherlands, is known around the world as the Iceman: for what he can take in the cold, and for the records he set in it. Guinness World Records counts 18 titles in his name.",
      "He traces it all back to his method: cold, breathing and commitment. Since 2011 researchers have been putting it to the test, with results that are promising in some things and mixed in others.",
    ],
    more: read("Guinness World Records", SRC.guinness.href),
    sources: [SRC.guinness, SRC.week],
  },
  born: {
    paragraphs: [
      "Wim Hof was born on 20 April 1959 in Sittard, in the south of the Netherlands, one of nine children.",
      "He very nearly did not make it. His twin brother André came first, and the doctors had not known a second child was on the way. On the way to the operating theatre, afraid of being cut open, his mother pushed Wim out just before the doors, and prayed: “Oh God, let this child live, I will make him a missionary.”",
    ],
    more: read("Goalcast", SRC.goalcast.href),
    sources: [SRC.goalcast, SRC.outside, SRC.tatler],
  },
  seventeen: {
    paragraphs: [
      "One winter day in Amsterdam, at 17, he walked along a half-frozen canal in the Beatrixpark. He felt drawn to the cold water, took off his clothes and went in.",
      "It gave him a rush, he says, and his head went quiet. He came back the next day, and the day after: the cold never let go of him again.",
    ],
    more: read("Rolling Stone", SRC.rollingStone.href),
    sources: [SRC.rollingStone, SRC.week],
  },
  grief: {
    paragraphs: [
      "In 1995 he lost his wife Olaya and was left alone with their four children. He fell into a deep depression.",
      "Relief, he says, came from the cold: from training in it, and from breathing, which helped him master his emotions and come back to himself.",
    ],
    more: read("Guinness World Records", SRC.guinnessGrief.href),
    sources: [SRC.guinnessGrief, SRC.tatler, SRC.week],
  },
  "under-ice": {
    paragraphs: [
      "In 2000, on a lake in the far north of Finland, he went into the water under the ice, without goggles, to swim from one hole to the next. His corneas froze, he could no longer see, and he could not find the exit hole. A safety diver brought him out.",
      "The next day he went back in and set the record: 57.5 metres under the ice, holding his breath, without fins or a diving suit. In all his years in the cold, Outside wrote, it was his only close call.",
    ],
    more: read("Outside", SRC.outside.href),
    sources: [SRC.outside, SRC.guinness, SRC.howes],
  },
  "half-marathon": {
    paragraphs: [
      "On 26 January 2007, near Oulu in Finland, he ran a half marathon barefoot on ice and snow, in shorts, at twenty to thirty degrees below zero. His time, 2 hours, 16 minutes and 34 seconds, became a Guinness World Record.",
      "It held for years. In 2024 Josef Salek of Czechia broke it, in 1 hour, 50 minutes and 42 seconds, at Pec pod Sněžkou: in a valley near Śnieżka, the mountain above this house.",
    ],
    more: read("Guinness World Records", SRC.guinnessHalf.href),
    sources: [SRC.guinnessHalf, SRC.guinness],
  },
  everest: {
    paragraphs: [
      "In May 2007 he went up the north side of Mount Everest with a Dutch expedition: without bottled oxygen, bare-chested, in nothing but shorts, socks and high climbing boots.",
      "On 18 May, at 7,400 metres, he turned back: his legs, he told the leader of the expedition, were starting to freeze. Back in Kathmandu he said he was completely satisfied.",
    ],
    more: read("the Himalayan Database", SRC.himalaya.href),
    sources: [SRC.himalaya],
  },
  "arctic-marathon": {
    paragraphs: [
      "In March 2009, far north of the Arctic Circle in Finland, he ran a full marathon at down to twenty degrees below zero, in nothing but shorts and sandals: sandals, he said, so as not to slip in the snow. He had not trained for it, and he started on a sprained ankle.",
      "Five kilometres from the end he had to walk. After a warm drink he went on, with his six-year-old son Noah beside him, and crossed the line after 5 hours and 25 minutes. Channel 4 followed him for its film Daredevils: The Ice Man.",
    ],
    more: read("RunningBE (in Dutch)", SRC.runningBe.href),
    sources: [SRC.runningBe, SRC.daredevils],
  },
  ice: {
    paragraphs: [
      "In January 2008 he stood on a street in Manhattan, in a clear container filled with ice, for an hour and 12 minutes: longer than his own record of 2004, an hour and eight.",
      "And he kept going. Guinness World Records counts 15 times that he broke the record for full body contact with ice. His best, in 2013: 1 hour, 53 minutes and 2 seconds.",
    ],
    more: read("NBC News", SRC.nbc.href),
    sources: [SRC.nbc, SRC.guinness],
  },
  namib: {
    paragraphs: [
      "In 2011, after the cold, he wanted to test the heat. He ran through the Namib Desert without drinking on the way, and without training for it, watched by the physiologist Thijs Eijsvogels.",
      "He lost 5.2 litres of fluid, and his core temperature stayed at 37 °C. Afterwards he drank some water and a couple of beers, and was fine. He calls it a marathon; Guinness World Records lists it as a half marathon.",
    ],
    more: read("Red Bull, in his own words", SRC.redBull.href),
    sources: [SRC.redBull, SRC.ferriss, SRC.guinness],
  },
  lab: {
    paragraphs: [
      "In April 2011 researchers at Radboud University in Nijmegen gave him a dead bacterial toxin that normally brings on fever and chills, while he practised his technique.",
      "His immune response was about half that of other volunteers, he hardly felt ill, and his stress hormone rose far higher. One man, the researchers said, proves nothing yet. So Wim trained twelve others, and in 2014 they showed it too.",
    ],
    more: read("ScienceDaily", SRC.radboud.href),
    sources: [SRC.radboud, SRC.pnas, SRC.smithsonian],
  },
  film: {
    paragraphs: [
      "In 2015 two VICE journalists, Matt Shea and Daisy-May Hudson, came to Poland to train with Wim: the breathing, the snow, the ice-cold water, and in the end up Śnieżka in nothing but shorts.",
      "Their film has been watched millions of times. Much of what you see in it is what a weekend here is made of.",
    ],
    more: { label: "Watch the film", href: VICE_FILM, external: true },
    sources: [SRC.vice],
  },
  book: {
    paragraphs: [
      "In 2020 his own book came out: The Wim Hof Method, published by Penguin Random House.",
      "In it he tells his story and lays out the method step by step, in his own words.",
    ],
    more: { label: "See the book", href: "https://www.penguin.co.uk/books/440919/the-wim-hof-method-by-wim-hof/9781846046308", external: true },
  },
};

/**
 * Known from: the big names that told his story, each a hex with the medium's own mark (where it has a
 * free one) that opens a teaser, and from there what that medium itself made: "known from" has to say
 * where (OLG Hamburg, 15 U 108/22). Checked December 2026 on those pages: Netflix lists the episode,
 * BBC its programme, Spotify the episode of The Joe Rogan Experience, Rolling Stone its piece (the
 * original, on rollingstone.com, by Erik Hedegaard, 3 November 2017).
 */
export type KnownFrom = {
  key: string;
  /** the medium, as PressTitle knows it: its mark where there is one */
  by: string;
  /** when, as the sheet's eyebrow */
  when: string;
  title: string;
  paragraphs: string[];
  more: { label: string; href: string; external: true };
  /** the hex it sits after (where that hex is not on the page: before the pillars) */
  after: string;
};

export const knownFrom: KnownFrom[] = [
  {
    key: "rogan",
    by: "Joe Rogan",
    when: "The Joe Rogan Experience · 2015",
    title: "Episode #712",
    paragraphs: [
      "In October 2015 Joe Rogan had Wim on his podcast, one of the biggest in the world.",
      "Rogan did the breathing with him, right there in the studio.",
    ],
    more: { label: "Listen on Spotify", href: "https://open.spotify.com/episode/6TYjIjddUrlBLO4xgabW6u", external: true },
    after: "film",
  },
  {
    key: "rolling-stone",
    by: "Rolling Stone",
    when: "Rolling Stone · 2017",
    title: "The key to a healthy life",
    paragraphs: [
      "In 2017 Rolling Stone sent Erik Hedegaard to write about him: a man with world records, a global cultural phenomenon, and still he wants more. He wants to change the world.",
      "The question in the headline: Wim Hof says he holds the key to a healthy life, but will anyone listen?",
    ],
    more: { label: "Read it at Rolling Stone", href: "https://www.rollingstone.com/culture/culture-features/wim-hof-says-he-holds-the-key-to-a-healthy-life-but-will-anyone-listen-196647/", external: true },
    after: "photo-amsterdam-2015",
  },
  {
    key: "netflix",
    by: "Netflix",
    when: "Netflix · 2020",
    title: "The Goop Lab: Cold Comfort",
    paragraphs: [
      "In 2020 Netflix gave him a whole episode of The Goop Lab with Gwyneth Paltrow.",
      "Her team learns his breathing, does yoga in the snow, and in the end jumps into a freezing Lake Tahoe.",
    ],
    more: { label: "Watch on Netflix", href: "https://www.netflix.com/title/80244690", external: true },
    after: "book",
  },
  {
    key: "bbc",
    by: "BBC One",
    when: "BBC One · 2022",
    title: "Freeze the Fear with Wim Hof",
    paragraphs: [
      "In 2022 BBC One gave him a series of his own.",
      "Eight celebrities, trained by the Iceman: epic adventures, freezing temperatures, and the question whether they can face their fears.",
    ],
    more: { label: "See it at the BBC", href: "https://www.bbc.co.uk/programmes/p0bwtn6q", external: true },
    after: "known-netflix",
  },
];

/** where the life above is told best: the pieces behind the hexes, under the page */
export const lifeSources = [
  SRC.guinness,
  SRC.outside,
  SRC.rollingStone,
  SRC.goalcast,
  SRC.himalaya,
  SRC.runningBe,
  SRC.nbc,
  SRC.redBull,
  SRC.radboud,
  SRC.pnas,
  SRC.vice,
  ...knownFrom.map((k) => ({ label: `${k.when}: ${k.title}`, href: k.more.href })),
]
  .filter((s, i, all) => all.findIndex((x) => x.href === s.href) === i)
  .map(({ label, href }) => ({ label, url: href }));
