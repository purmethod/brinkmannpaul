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
      ar: "تحت جليد فنلندا. رقم قياسي في غينيس.",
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
      fr: "Un semi-marathon en Finlande, par −20 °C et moins : 2:16:34.",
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
    title: { en: "Arctic marathon", de: "Polar\u00admarathon", es: "Maratón ártico", fr: "Marathon arctique", nl: "Pool\u00admarathon", pl: "Maraton polarny", ar: "ماراثون قطبي", ru: "Полярный марафон" },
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
      ar: "أكثر من ساعة و40 دقيقة. حطّمه مرارًا.",
      ru: "Больше 1 ч 40 мин. Несколько раз бил свой рекорд.",
    },
  },
  {
    key: "namib",
    when: "2011",
    title: { en: "Namib Desert", de: "Wüste Namib", es: "Desierto de Namib", fr: "Désert du Namib", nl: "Namib\u00adwoestijn", pl: "Pustynia Namib", ar: "صحراء ناميب", ru: "Пустыня Намиб" },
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
      fr: "VICE : The Superhuman World of Wim Hof.",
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
 * Behind each hex of Wim's life: the story in a few lines, and the best piece the web has on it, a different one for every hex: Guinness World
 * Records, Goalcast, Rolling Stone, Outside, the Himalayan Database, RunningBE, NBC News (AP),
 * Red Bull, Radboud's own report, VICE. Only what those pages say (checked December 2026); where
 * they differ, the text says so or says less.
 */
export type LifeSheet = {
  paragraphs: Translated[];
  more?: { label: Translated; href: string; external?: boolean };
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
/** "Read it at …", in each language; where is the medium's name (the same everywhere, or its own words per language) */
const READ: Translated = { en: "Read it at {w}", de: "Bei {w} lesen", es: "Léelo en {w}", fr: "À lire sur {w}", nl: "Lees het bij {w}", pl: "Przeczytaj: {w}", ar: "اقرأه في {w}", ru: "Читать: {w}" };
const read = (where: string | Translated, href: string) => ({
  label: Object.fromEntries(Object.entries(READ).map(([l, t]) => [l, t.replace("{w}", typeof where === "string" ? where : where[l as keyof Translated])])) as Translated,
  href,
  external: true,
});

export const lifeSheets: Record<string, LifeSheet> = {
  wim: {
    paragraphs: [
      {
        en: "Wim Hof, born in 1959 in the Netherlands, is known around the world as the Iceman: for what he can take in the cold, and for the records he set in it. Guinness World Records counts 18 titles in his name.",
        de: "Wim Hof, 1959 in den Niederlanden geboren, ist weltweit als der Iceman bekannt: für das, was er in der Kälte aushält, und für die Rekorde, die er darin aufgestellt hat. Guinness World Records zählt 18 Titel auf seinen Namen.",
        es: "Wim Hof, nacido en 1959 en los Países Bajos, es conocido en todo el mundo como el Iceman: por lo que aguanta en el frío y por los récords que ha batido en él. Guinness World Records cuenta 18 títulos a su nombre.",
        fr: "Wim Hof, né en 1959 aux Pays-Bas, est connu dans le monde entier comme l'Iceman : pour ce qu'il supporte dans le froid, et pour les records qu'il y a établis. Le Guinness World Records compte 18 titres à son nom.",
        nl: "Wim Hof, in 1959 geboren in Nederland, is wereldwijd bekend als de Iceman: om wat hij in de kou verdraagt, en om de records die hij daarin vestigde. Guinness World Records telt 18 titels op zijn naam.",
        pl: "Wim Hof, urodzony w 1959 roku w Holandii, jest znany na całym świecie jako Iceman: z tego, co potrafi znieść w zimnie, i z rekordów, które w nim ustanowił. Guinness World Records odnotowuje 18 tytułów na jego koncie.",
        ar: "ويم هوف، المولود عام 1959 في هولندا، معروف في أنحاء العالم باسم «رجل الجليد»: لما يحتمله في البرد، وللأرقام القياسية التي سجّلها فيه. وتحصي Guinness World Records ثمانية عشر لقبًا باسمه.",
        ru: "Вим Хоф, родившийся в 1959 году в Нидерландах, известен во всём мире как Ледяной человек: тем, что он выдерживает на холоде, и рекордами, которые он там установил. Guinness World Records насчитывает 18 титулов на его имя.",
      },
      {
        en: "He traces it all back to his method: cold, breathing and commitment. Since 2011 researchers have been putting it to the test, with results that are promising in some things and mixed in others.",
        de: "Er führt alles auf seine Methode zurück: Kälte, Atmung und Hingabe. Seit 2011 prüfen Forscher sie, mit Ergebnissen, die in manchem vielversprechend und in anderem gemischt sind.",
        es: "Él lo atribuye todo a su método: frío, respiración y compromiso. Desde 2011 los investigadores lo ponen a prueba, con resultados prometedores en unas cosas y dispares en otras.",
        fr: "Il attribue tout à sa méthode : le froid, la respiration et l'engagement. Depuis 2011, des chercheurs la mettent à l'épreuve, avec des résultats prometteurs sur certains points et mitigés sur d'autres.",
        nl: "Hij voert alles terug op zijn methode: kou, ademhaling en toewijding. Sinds 2011 stellen onderzoekers haar op de proef, met resultaten die op sommige punten veelbelovend zijn en op andere wisselend.",
        pl: "Wszystko przypisuje swojej metodzie: zimnu, oddechowi i zaangażowaniu. Od 2011 roku badacze ją sprawdzają, z wynikami obiecującymi w jednych sprawach i niejednoznacznymi w innych.",
        ar: "وهو يردّ ذلك كله إلى طريقته: البرد والتنفس والالتزام. ومنذ عام 2011 يختبرها الباحثون، بنتائج واعدة في بعض الأمور ومتباينة في أخرى.",
        ru: "Всё это он объясняет своим методом: холод, дыхание и преданность. С 2011 года исследователи проверяют его, и результаты в одном обнадёживают, а в другом неоднозначны.",
      },
    ],
    more: read("Guinness World Records", SRC.guinness.href),
    sources: [SRC.guinness, SRC.week],
  },
  born: {
    paragraphs: [
      {
        en: "Wim Hof was born on 20 April 1959 in Sittard, in the south of the Netherlands, one of nine children.",
        de: "Wim Hof wurde am 20. April 1959 in Sittard im Süden der Niederlande geboren, als eines von neun Kindern.",
        es: "Wim Hof nació el 20 de abril de 1959 en Sittard, en el sur de los Países Bajos, uno de nueve hermanos.",
        fr: "Wim Hof est né le 20 avril 1959 à Sittard, dans le sud des Pays-Bas, l'un de neuf enfants.",
        nl: "Wim Hof werd op 20 april 1959 geboren in Sittard, in het zuiden van Nederland, als een van negen kinderen.",
        pl: "Wim Hof urodził się 20 kwietnia 1959 roku w Sittard na południu Holandii, jako jedno z dziewięciorga dzieci.",
        ar: "وُلد ويم هوف في 20 أبريل 1959 في سيتارد، جنوب هولندا، واحدًا من تسعة أطفال.",
        ru: "Вим Хоф родился 20 апреля 1959 года в Ситтарде, на юге Нидерландов, одним из девяти детей.",
      },
      {
        en: "He very nearly did not make it. His twin brother André came first, and the doctors had not known a second child was on the way. On the way to the operating theatre, afraid of being cut open, his mother pushed Wim out just before the doors, and prayed: “Oh God, let this child live, I will make him a missionary.”",
        de: "Er hätte es beinahe nicht geschafft. Sein Zwillingsbruder André kam zuerst, und die Ärzte hatten nicht gewusst, dass ein zweites Kind unterwegs war. Auf dem Weg in den Operationssaal, voller Angst, aufgeschnitten zu werden, presste seine Mutter Wim kurz vor den Türen heraus und betete: „O Gott, lass dieses Kind leben, ich mache einen Missionar aus ihm.“",
        es: "Estuvo a punto de no salir adelante. Su hermano gemelo André nació primero, y los médicos no sabían que venía un segundo niño. Camino del quirófano, con miedo a que la abrieran, su madre dio a luz a Wim justo antes de las puertas, y rezó: «Oh, Dios, deja vivir a este niño, haré de él un misionero».",
        fr: "Il a bien failli ne pas s'en sortir. Son frère jumeau André est venu en premier, et les médecins ne savaient pas qu'un deuxième enfant arrivait. En route vers le bloc opératoire, de peur d'être ouverte, sa mère a mis Wim au monde juste avant les portes, et a prié : « Oh mon Dieu, laisse vivre cet enfant, j'en ferai un missionnaire. »",
        nl: "Hij had het bijna niet gehaald. Zijn tweelingbroer André kwam eerst, en de artsen wisten niet dat er een tweede kind op komst was. Op weg naar de operatiekamer, bang om opengesneden te worden, perste zijn moeder Wim vlak voor de deuren eruit, en bad: ‘O God, laat dit kind leven, ik maak er een missionaris van.’",
        pl: "Omal nie przeżył. Jego brat bliźniak André urodził się pierwszy, a lekarze nie wiedzieli, że w drodze jest drugie dziecko. W drodze na salę operacyjną, w strachu przed cięciem, matka urodziła Wima tuż przed drzwiami i modliła się: „O Boże, pozwól temu dziecku żyć, zrobię z niego misjonarza”.",
        ar: "كاد ألّا ينجو. فقد وُلد توأمه أندريه أولًا، ولم يكن الأطباء يعلمون أن طفلًا ثانيًا في الطريق. وفي الطريق إلى غرفة العمليات، وخوفًا من أن يُشقّ بطنها، دفعت أمه ويم إلى الحياة قبيل الأبواب، وصلّت: «يا الله، دع هذا الطفل يعيش، وسأجعله مبشّرًا».",
        ru: "Он едва не погиб при рождении. Первым появился его брат-близнец Андре, а врачи не знали, что будет второй ребёнок. По дороге в операционную, боясь, что её разрежут, мать родила Вима прямо перед дверями и молилась: «Боже, дай этому ребёнку жить, я сделаю его миссионером».",
      },
    ],
    more: read("Goalcast", SRC.goalcast.href),
    sources: [SRC.goalcast, SRC.outside, SRC.tatler],
  },
  seventeen: {
    paragraphs: [
      {
        en: "One winter day in Amsterdam, at 17, he walked along a half-frozen canal in the Beatrixpark. He felt drawn to the cold water, took off his clothes and went in.",
        de: "An einem Wintertag in Amsterdam, mit 17, ging er an einem halb zugefrorenen Kanal im Beatrixpark entlang. Er fühlte sich zum kalten Wasser hingezogen, zog sich aus und ging hinein.",
        es: "Un día de invierno en Ámsterdam, a los 17 años, paseaba junto a un canal medio helado en el Beatrixpark. Se sintió atraído por el agua fría, se quitó la ropa y se metió.",
        fr: "Un jour d'hiver à Amsterdam, à 17 ans, il longeait un canal à moitié gelé dans le Beatrixpark. Il s'est senti attiré par l'eau froide, s'est déshabillé et y est entré.",
        nl: "Op een winterdag in Amsterdam, op zijn 17e, liep hij langs een half bevroren gracht in het Beatrixpark. Hij voelde zich aangetrokken tot het koude water, trok zijn kleren uit en ging erin.",
        pl: "Pewnego zimowego dnia w Amsterdamie, w wieku 17 lat, szedł wzdłuż na wpół zamarzniętego kanału w Beatrixpark. Poczuł, że ciągnie go do zimnej wody, zdjął ubranie i wszedł do niej.",
        ar: "في يوم شتوي في أمستردام، وهو في السابعة عشرة، كان يمشي على ضفة قناة نصف متجمّدة في حديقة بياتريكس. شعر بانجذاب إلى الماء البارد، فخلع ثيابه ونزل فيه.",
        ru: "Однажды зимой в Амстердаме, в 17 лет, он шёл вдоль полузамёрзшего канала в парке Беатрикс. Его потянуло к холодной воде, он разделся и вошёл в неё.",
      },
      {
        en: "It gave him a rush, he says, and his head went quiet. He came back the next day, and the day after: the cold never let go of him again.",
        de: "Es gab ihm einen Rausch, sagt er, und sein Kopf wurde still. Er kam am nächsten Tag wieder und am Tag danach: Die Kälte ließ ihn nie wieder los.",
        es: "Le dio un subidón, dice, y su cabeza se quedó en silencio. Volvió al día siguiente, y al otro: el frío ya no lo soltó nunca.",
        fr: "Cela lui a donné une montée d'euphorie, dit-il, et sa tête s'est tue. Il est revenu le lendemain, et le surlendemain : le froid ne l'a plus jamais lâché.",
        nl: "Het gaf hem een kick, zegt hij, en zijn hoofd werd stil. Hij kwam de volgende dag terug, en de dag daarna: de kou heeft hem nooit meer losgelaten.",
        pl: "Poczuł przypływ energii, mówi, a w głowie zrobiło się cicho. Wrócił następnego dnia i kolejnego: zimno już nigdy go nie puściło.",
        ar: "منحه ذلك نشوة، كما يقول، وهدأ رأسه. عاد في اليوم التالي، والذي بعده: ولم يتركه البرد منذ ذلك الحين.",
        ru: "Это дало ему прилив сил, говорит он, и в голове стало тихо. Он вернулся на следующий день и через день: холод больше никогда его не отпускал.",
      },
    ],
    more: read("Rolling Stone", SRC.rollingStone.href),
    sources: [SRC.rollingStone, SRC.week],
  },
  grief: {
    paragraphs: [
      {
        en: "In 1995 he lost his wife Olaya and was left alone with their four children. He fell into a deep depression.",
        de: "1995 verlor er seine Frau Olaya und blieb mit den vier Kindern allein zurück. Er fiel in eine tiefe Depression.",
        es: "En 1995 perdió a su esposa Olaya y se quedó solo con sus cuatro hijos. Cayó en una profunda depresión.",
        fr: "En 1995, il a perdu sa femme Olaya et s'est retrouvé seul avec leurs quatre enfants. Il est tombé dans une profonde dépression.",
        nl: "In 1995 verloor hij zijn vrouw Olaya en bleef hij alleen achter met hun vier kinderen. Hij raakte in een diepe depressie.",
        pl: "W 1995 roku stracił żonę Olayę i został sam z czwórką dzieci. Popadł w głęboką depresję.",
        ar: "في عام 1995 فقد زوجته أولايا وبقي وحيدًا مع أطفالهما الأربعة. وسقط في اكتئاب عميق.",
        ru: "В 1995 году он потерял жену Олайю и остался один с четырьмя детьми. Он впал в глубокую депрессию.",
      },
      {
        en: "Relief, he says, came from the cold: from training in it, and from breathing, which helped him master his emotions and come back to himself.",
        de: "Erleichterung, sagt er, kam aus der Kälte: aus dem Training darin und aus der Atmung, die ihm half, seine Gefühle zu meistern und wieder zu sich zu finden.",
        es: "El alivio, dice, llegó del frío: de entrenar en él, y de la respiración, que le ayudó a dominar sus emociones y a volver a sí mismo.",
        fr: "Le soulagement, dit-il, est venu du froid : de l'entraînement dans le froid, et de la respiration, qui l'a aidé à maîtriser ses émotions et à revenir à lui-même.",
        nl: "Verlichting, zegt hij, kwam uit de kou: uit het trainen erin, en uit de ademhaling, die hem hielp zijn emoties de baas te worden en bij zichzelf terug te komen.",
        pl: "Ulgę, jak mówi, przyniosło zimno: trening w nim i oddech, który pomógł mu zapanować nad emocjami i wrócić do siebie.",
        ar: "يقول إن الارتياح جاءه من البرد: من التدرّب فيه، ومن التنفس الذي ساعده على التحكّم في مشاعره والعودة إلى نفسه.",
        ru: "Облегчение, говорит он, пришло от холода: от тренировок в нём и от дыхания, которое помогло ему овладеть эмоциями и вернуться к себе.",
      },
    ],
    more: read("Guinness World Records", SRC.guinnessGrief.href),
    sources: [SRC.guinnessGrief, SRC.tatler, SRC.week],
  },
  "under-ice": {
    paragraphs: [
      {
        en: "In 2000, on a lake in the far north of Finland, he went into the water under the ice, without goggles, to swim from one hole to the next. His corneas froze, he could no longer see, and he could not find the exit hole. A safety diver brought him out.",
        de: "Im Jahr 2000, auf einem See im hohen Norden Finnlands, ging er ohne Schwimmbrille unter dem Eis ins Wasser, um von einem Loch zum nächsten zu schwimmen. Seine Hornhäute froren ein, er konnte nichts mehr sehen und fand das Ausstiegsloch nicht. Ein Sicherheitstaucher holte ihn heraus.",
        es: "En 2000, en un lago del extremo norte de Finlandia, se metió en el agua bajo el hielo, sin gafas, para nadar de un agujero al siguiente. Se le congelaron las córneas, dejó de ver y no encontró el agujero de salida. Un buceador de seguridad lo sacó.",
        fr: "En 2000, sur un lac du Grand Nord finlandais, il est entré dans l'eau sous la glace, sans lunettes, pour nager d'un trou au suivant. Ses cornées ont gelé, il ne voyait plus rien et ne trouvait pas le trou de sortie. Un plongeur de sécurité l'a sorti de là.",
        nl: "In 2000, op een meer in het hoge noorden van Finland, ging hij zonder zwembril het water onder het ijs in, om van het ene wak naar het volgende te zwemmen. Zijn hoornvliezen bevroren, hij kon niets meer zien en vond het uitgangswak niet. Een veiligheidsduiker haalde hem eruit.",
        pl: "W 2000 roku, na jeziorze na dalekiej północy Finlandii, wszedł pod lód bez okularów, by przepłynąć od jednego przerębla do następnego. Zamarzły mu rogówki, przestał widzieć i nie mógł znaleźć przerębla wyjściowego. Wyciągnął go nurek asekurujący.",
        ar: "في عام 2000، على بحيرة في أقصى شمال فنلندا، نزل إلى الماء تحت الجليد بلا نظارات سباحة، ليسبح من فتحة إلى أخرى. فتجمّدت قرنيتاه، ولم يعد يرى، ولم يجد فتحة الخروج. فأخرجه غوّاص الأمان.",
        ru: "В 2000 году на озере на крайнем севере Финляндии он ушёл под лёд без очков, чтобы проплыть от одной проруби до другой. Роговицы замёрзли, он перестал видеть и не смог найти выход. Его вытащил страхующий водолаз.",
      },
      {
        en: "The next day he went back in and set the record: 57.5 metres under the ice, holding his breath, without fins or a diving suit. In all his years in the cold, Outside wrote, it was his only close call.",
        de: "Am nächsten Tag ging er wieder hinein und stellte den Rekord auf: 57,5 Meter unter dem Eis, mit angehaltenem Atem, ohne Flossen und ohne Taucheranzug. In all seinen Jahren in der Kälte, schrieb Outside, war das das einzige Mal, dass es knapp wurde.",
        es: "Al día siguiente volvió a entrar y batió el récord: 57,5 metros bajo el hielo, aguantando la respiración, sin aletas ni traje de buceo. En todos sus años en el frío, escribió Outside, fue su único susto serio.",
        fr: "Le lendemain, il y est retourné et a établi le record : 57,5 mètres sous la glace, en apnée, sans palmes ni combinaison. En toutes ses années dans le froid, écrit Outside, ce fut sa seule vraie frayeur.",
        nl: "De volgende dag ging hij er weer in en vestigde het record: 57,5 meter onder het ijs, met ingehouden adem, zonder zwemvliezen of duikpak. In al zijn jaren in de kou, schreef Outside, was dit de enige keer dat het bijna misging.",
        pl: "Następnego dnia wszedł ponownie i ustanowił rekord: 57,5 metra pod lodem, na wstrzymanym oddechu, bez płetw i pianki. Przez wszystkie lata w zimnie, napisał Outside, była to jedyna groźna sytuacja.",
        ar: "وفي اليوم التالي عاد إلى الماء وسجّل الرقم القياسي: 57.5 مترًا تحت الجليد، حابسًا أنفاسه، بلا زعانف ولا بدلة غوص. وكتبت Outside أنها كانت المرة الوحيدة التي اقترب فيها من الخطر في كل سنواته في البرد.",
        ru: "На следующий день он снова вошёл в воду и установил рекорд: 57,5 метра подо льдом на задержке дыхания, без ласт и гидрокостюма. За все его годы в холоде, писал Outside, это был единственный по-настоящему опасный случай.",
      },
    ],
    more: read("Outside", SRC.outside.href),
    sources: [SRC.outside, SRC.guinness, SRC.howes],
  },
  "half-marathon": {
    paragraphs: [
      {
        en: "On 26 January 2007, near Oulu in Finland, he ran a half marathon barefoot on ice and snow, in shorts, at twenty to thirty degrees below zero. His time, 2 hours, 16 minutes and 34 seconds, became a Guinness World Record.",
        de: "Am 26. Januar 2007 lief er bei Oulu in Finnland einen Halbmarathon barfuß auf Eis und Schnee, in Shorts, bei zwanzig bis dreißig Grad unter null. Seine Zeit, 2 Stunden, 16 Minuten und 34 Sekunden, wurde ein Guinness-Weltrekord.",
        es: "El 26 de enero de 2007, cerca de Oulu, en Finlandia, corrió una media maratón descalzo sobre hielo y nieve, en pantalón corto, a entre veinte y treinta grados bajo cero. Su tiempo, 2 horas, 16 minutos y 34 segundos, se convirtió en un récord Guinness.",
        fr: "Le 26 janvier 2007, près d'Oulu en Finlande, il a couru un semi-marathon pieds nus sur la glace et la neige, en short, par vingt à trente degrés sous zéro. Son temps, 2 heures, 16 minutes et 34 secondes, est devenu un record Guinness.",
        nl: "Op 26 januari 2007 liep hij bij Oulu in Finland een halve marathon op blote voeten over ijs en sneeuw, in een korte broek, bij twintig tot dertig graden onder nul. Zijn tijd, 2 uur, 16 minuten en 34 seconden, werd een Guinness-wereldrecord.",
        pl: "26 stycznia 2007 roku pod Oulu w Finlandii przebiegł półmaraton boso po lodzie i śniegu, w szortach, przy dwudziestu do trzydziestu stopniach mrozu. Jego czas, 2 godziny, 16 minut i 34 sekundy, stał się rekordem Guinnessa.",
        ar: "في 26 يناير 2007، قرب أولو في فنلندا، ركض نصف ماراثون حافيًا على الجليد والثلج، بسروال قصير، في درجات تتراوح بين عشرين وثلاثين تحت الصفر. وصار زمنه، ساعتان و16 دقيقة و34 ثانية، رقمًا قياسيًا في موسوعة غينيس.",
        ru: "26 января 2007 года под Оулу в Финляндии он пробежал полумарафон босиком по льду и снегу, в шортах, при двадцати–тридцати градусах мороза. Его время — 2 часа 16 минут 34 секунды — стало рекордом Гиннесса.",
      },
      {
        en: "It held for years. In 2024 Josef Salek of Czechia broke it, in 1 hour, 50 minutes and 42 seconds, at Pec pod Sněžkou: in a valley near Śnieżka, the mountain above this house.",
        de: "Er hielt jahrelang. 2024 brach ihn Josef Salek aus Tschechien, in 1 Stunde, 50 Minuten und 42 Sekunden, in Pec pod Sněžkou: in einem Tal bei der Schneekoppe, dem Berg über diesem Haus.",
        es: "Se mantuvo durante años. En 2024 lo batió el checo Josef Salek, en 1 hora, 50 minutos y 42 segundos, en Pec pod Sněžkou: en un valle cerca del Śnieżka, la montaña que se alza sobre esta casa.",
        fr: "Il a tenu des années. En 2024, le Tchèque Josef Salek l'a battu, en 1 heure, 50 minutes et 42 secondes, à Pec pod Sněžkou : dans une vallée près du Śnieżka, la montagne qui domine cette maison.",
        nl: "Het hield jarenlang stand. In 2024 brak de Tsjech Josef Salek het, in 1 uur, 50 minuten en 42 seconden, in Pec pod Sněžkou: in een dal bij de Śnieżka, de berg boven dit huis.",
        pl: "Utrzymał się przez lata. W 2024 roku pobił go Czech Josef Salek, z czasem 1 godzina, 50 minut i 42 sekundy, w Pecu pod Śnieżką: w dolinie przy Śnieżce, górze nad tym domem.",
        ar: "وصمد لسنوات. وفي عام 2024 حطّمه التشيكي يوزف سالك، بزمن ساعة و50 دقيقة و42 ثانية، في بيتس بود سنيجكو: في وادٍ قرب سنيجكا، الجبل الذي يعلو هذا البيت.",
        ru: "Он держался годами. В 2024 году его побил чех Йозеф Салек — 1 час 50 минут 42 секунды — в Пеце-под-Снежкой: в долине у Снежки, горы над этим домом.",
      },
    ],
    more: read("Guinness World Records", SRC.guinnessHalf.href),
    sources: [SRC.guinnessHalf, SRC.guinness],
  },
  everest: {
    paragraphs: [
      {
        en: "In May 2007 he went up the north side of Mount Everest with a Dutch expedition: without bottled oxygen, bare-chested, in nothing but shorts, socks and high climbing boots.",
        de: "Im Mai 2007 stieg er mit einer niederländischen Expedition an der Nordseite des Mount Everest auf: ohne Flaschensauerstoff, mit nacktem Oberkörper, nur in Shorts, Socken und hohen Bergstiefeln.",
        es: "En mayo de 2007 subió por la cara norte del Everest con una expedición neerlandesa: sin oxígeno embotellado, con el torso desnudo, con solo pantalón corto, calcetines y botas altas de alpinismo.",
        fr: "En mai 2007, il a gravi la face nord de l'Everest avec une expédition néerlandaise : sans oxygène en bouteille, torse nu, avec pour seuls vêtements un short, des chaussettes et de hautes chaussures d'alpinisme.",
        nl: "In mei 2007 beklom hij met een Nederlandse expeditie de noordkant van de Mount Everest: zonder flessenzuurstof, met ontbloot bovenlijf, in niets dan een korte broek, sokken en hoge bergschoenen.",
        pl: "W maju 2007 roku wchodził północną stroną Mount Everestu z holenderską wyprawą: bez butli z tlenem, z nagim torsem, tylko w szortach, skarpetach i wysokich butach wspinaczkowych.",
        ar: "في مايو 2007 صعد الجانب الشمالي من جبل إيفرست مع بعثة هولندية: بلا أسطوانات أكسجين، عاري الصدر، لا يرتدي إلا سروالًا قصيرًا وجوارب وأحذية تسلّق عالية.",
        ru: "В мае 2007 года он поднимался по северному склону Эвереста с нидерландской экспедицией: без баллонного кислорода, с голым торсом, лишь в шортах, носках и высоких альпинистских ботинках.",
      },
      {
        en: "On 18 May, at 7,400 metres, he turned back: his legs, he told the leader of the expedition, were starting to freeze. Back in Kathmandu he said he was completely satisfied.",
        de: "Am 18. Mai, auf 7.400 Metern, kehrte er um: Seine Beine, sagte er dem Leiter der Expedition, begannen zu erfrieren. Zurück in Kathmandu sagte er, er sei vollkommen zufrieden.",
        es: "El 18 de mayo, a 7.400 metros, dio la vuelta: sus piernas, le dijo al jefe de la expedición, empezaban a congelarse. De vuelta en Katmandú dijo que estaba completamente satisfecho.",
        fr: "Le 18 mai, à 7 400 mètres, il a fait demi-tour : ses jambes, a-t-il dit au chef de l'expédition, commençaient à geler. De retour à Katmandou, il s'est dit entièrement satisfait.",
        nl: "Op 18 mei, op 7.400 meter, keerde hij om: zijn benen, zei hij tegen de leider van de expeditie, begonnen te bevriezen. Terug in Kathmandu zei hij volkomen tevreden te zijn.",
        pl: "18 maja, na wysokości 7400 metrów, zawrócił: nogi, jak powiedział kierownikowi wyprawy, zaczynały mu zamarzać. Po powrocie do Katmandu powiedział, że jest w pełni zadowolony.",
        ar: "وفي 18 مايو، على ارتفاع 7400 متر، عاد أدراجه: قال لقائد البعثة إن ساقيه بدأتا تتجمّدان. وعند عودته إلى كاتماندو قال إنه راضٍ تمامًا.",
        ru: "18 мая на высоте 7400 метров он повернул назад: ноги, сказал он руководителю экспедиции, начали замерзать. Вернувшись в Катманду, он сказал, что полностью доволен.",
      },
    ],
    more: read({ en: "the Himalayan Database", de: "der Himalayan Database", es: "la Himalayan Database", fr: "la Himalayan Database", nl: "de Himalayan Database", pl: "Himalayan Database", ar: "Himalayan Database", ru: "Himalayan Database" }, SRC.himalaya.href),
    sources: [SRC.himalaya],
  },
  "arctic-marathon": {
    paragraphs: [
      {
        en: "In March 2009, far north of the Arctic Circle in Finland, he ran a full marathon at down to twenty degrees below zero, in nothing but shorts and sandals: sandals, he said, so as not to slip in the snow. He had not trained for it, and he started on a sprained ankle.",
        de: "Im März 2009, weit nördlich des Polarkreises in Finnland, lief er einen ganzen Marathon bei bis zu zwanzig Grad unter null, nur in Shorts und Sandalen: Sandalen, sagte er, um im Schnee nicht auszurutschen. Er hatte nicht dafür trainiert und startete mit einem verstauchten Knöchel.",
        es: "En marzo de 2009, muy al norte del círculo polar ártico, en Finlandia, corrió una maratón completa a hasta veinte grados bajo cero, con solo pantalón corto y sandalias: sandalias, dijo, para no resbalar en la nieve. No había entrenado para ello y salió con un tobillo torcido.",
        fr: "En mars 2009, loin au nord du cercle polaire, en Finlande, il a couru un marathon complet par des températures allant jusqu'à vingt degrés sous zéro, en short et en sandales pour tout équipement : des sandales, a-t-il dit, pour ne pas glisser dans la neige. Il ne s'était pas entraîné et a pris le départ avec une cheville foulée.",
        nl: "In maart 2009, ver ten noorden van de poolcirkel in Finland, liep hij een hele marathon bij tot twintig graden onder nul, in niets dan een korte broek en sandalen: sandalen, zei hij, om niet uit te glijden in de sneeuw. Hij had er niet voor getraind en startte met een verstuikte enkel.",
        pl: "W marcu 2009 roku, daleko na północ od koła podbiegunowego w Finlandii, przebiegł pełny maraton przy temperaturze do dwudziestu stopni poniżej zera, tylko w szortach i sandałach: w sandałach, jak mówił, żeby nie ślizgać się na śniegu. Nie trenował do tego i wystartował ze skręconą kostką.",
        ar: "في مارس 2009، شمال الدائرة القطبية الشمالية بكثير في فنلندا، ركض ماراثونًا كاملًا في درجات حرارة تصل إلى عشرين تحت الصفر، لا يرتدي إلا سروالًا قصيرًا وصندلًا: صندلًا، كما قال، كي لا ينزلق في الثلج. لم يتدرّب لذلك، وانطلق بكاحل ملتوٍ.",
        ru: "В марте 2009 года, далеко за Полярным кругом в Финляндии, он пробежал полный марафон при морозе до двадцати градусов — лишь в шортах и сандалиях: сандалии, сказал он, чтобы не скользить по снегу. Он не готовился к этому и стартовал с подвёрнутой лодыжкой.",
      },
      {
        en: "Five kilometres from the end he had to walk. After a warm drink he went on, with his six-year-old son Noah beside him, and crossed the line after 5 hours and 25 minutes. Channel 4 followed him for its film Daredevils: The Ice Man.",
        de: "Fünf Kilometer vor dem Ziel musste er gehen. Nach einem warmen Getränk lief er weiter, mit seinem sechsjährigen Sohn Noah an seiner Seite, und kam nach 5 Stunden und 25 Minuten ins Ziel. Channel 4 begleitete ihn für seinen Film Daredevils: The Ice Man.",
        es: "A cinco kilómetros de la meta tuvo que caminar. Tras una bebida caliente siguió, con su hijo Noah, de seis años, a su lado, y cruzó la meta tras 5 horas y 25 minutos. Channel 4 lo siguió para su documental Daredevils: The Ice Man.",
        fr: "À cinq kilomètres de l'arrivée, il a dû marcher. Après une boisson chaude, il est reparti, avec son fils Noah, six ans, à ses côtés, et a franchi la ligne après 5 heures et 25 minutes. Channel 4 l'a suivi pour son film Daredevils: The Ice Man.",
        nl: "Vijf kilometer voor het einde moest hij wandelen. Na een warme drank ging hij verder, met zijn zesjarige zoon Noah naast zich, en kwam na 5 uur en 25 minuten over de streep. Channel 4 volgde hem voor zijn film Daredevils: The Ice Man.",
        pl: "Pięć kilometrów przed metą musiał iść. Po ciepłym napoju ruszył dalej, z sześcioletnim synem Noahem u boku, i przekroczył linię mety po 5 godzinach i 25 minutach. Channel 4 towarzyszył mu przy filmie Daredevils: The Ice Man.",
        ar: "قبل خمسة كيلومترات من النهاية اضطرّ إلى المشي. وبعد مشروب دافئ واصل، وإلى جانبه ابنه نوح ذو الست سنوات، وعبر خط النهاية بعد 5 ساعات و25 دقيقة. وقد رافقته قناة Channel 4 لفيلمها Daredevils: The Ice Man.",
        ru: "За пять километров до финиша ему пришлось перейти на шаг. Выпив горячего, он продолжил путь вместе с шестилетним сыном Ноа и пересёк финишную черту через 5 часов 25 минут. Channel 4 снимал его для фильма Daredevils: The Ice Man.",
      },
    ],
    more: read({ en: "RunningBE (in Dutch)", de: "RunningBE (auf Niederländisch)", es: "RunningBE (en neerlandés)", fr: "RunningBE (en néerlandais)", nl: "RunningBE", pl: "RunningBE (po niderlandzku)", ar: "RunningBE (بالهولندية)", ru: "RunningBE (на нидерландском)" }, SRC.runningBe.href),
    sources: [SRC.runningBe, SRC.daredevils],
  },
  ice: {
    paragraphs: [
      {
        en: "In January 2008 he stood on a street in Manhattan, in a clear container filled with ice, for an hour and 12 minutes: longer than his own record of 2004, an hour and eight.",
        de: "Im Januar 2008 stand er auf einer Straße in Manhattan in einem durchsichtigen, mit Eis gefüllten Behälter, eine Stunde und 12 Minuten lang: länger als sein eigener Rekord von 2004, eine Stunde und acht.",
        es: "En enero de 2008 estuvo en una calle de Manhattan, dentro de un contenedor transparente lleno de hielo, durante una hora y 12 minutos: más que su propio récord de 2004, una hora y ocho.",
        fr: "En janvier 2008, il est resté dans une rue de Manhattan, dans un caisson transparent rempli de glace, pendant une heure et 12 minutes : plus que son propre record de 2004, une heure et huit.",
        nl: "In januari 2008 stond hij op een straat in Manhattan in een doorzichtige bak vol ijs, een uur en 12 minuten lang: langer dan zijn eigen record uit 2004, een uur en acht.",
        pl: "W styczniu 2008 roku stał na ulicy na Manhattanie w przezroczystym pojemniku wypełnionym lodem przez godzinę i 12 minut: dłużej niż jego własny rekord z 2004 roku, godzina i osiem minut.",
        ar: "في يناير 2008 وقف في شارع في مانهاتن، داخل حاوية شفافة مليئة بالجليد، ساعة و12 دقيقة: أطول من رقمه القياسي لعام 2004، ساعة وثماني دقائق.",
        ru: "В январе 2008 года он простоял на улице Манхэттена в прозрачном контейнере со льдом час и 12 минут — дольше собственного рекорда 2004 года, часа и восьми минут.",
      },
      {
        en: "And he kept going. Guinness World Records counts 15 times that he broke the record for full body contact with ice. His best, in 2013: 1 hour, 53 minutes and 2 seconds.",
        de: "Und er machte weiter. Guinness World Records zählt 15 Mal, dass er den Rekord für den längsten Ganzkörperkontakt mit Eis brach. Sein bester, 2013: 1 Stunde, 53 Minuten und 2 Sekunden.",
        es: "Y siguió. Guinness World Records cuenta 15 veces que batió el récord de contacto de todo el cuerpo con hielo. Su mejor marca, en 2013: 1 hora, 53 minutos y 2 segundos.",
        fr: "Et il a continué. Le Guinness World Records compte 15 fois où il a battu le record de contact du corps entier avec la glace. Son meilleur, en 2013 : 1 heure, 53 minutes et 2 secondes.",
        nl: "En hij ging door. Guinness World Records telt 15 keer dat hij het record voor volledig lichaamscontact met ijs brak. Zijn beste, in 2013: 1 uur, 53 minuten en 2 seconden.",
        pl: "I nie przestawał. Guinness World Records liczy 15 razy, kiedy pobił rekord kontaktu całego ciała z lodem. Jego najlepszy wynik, z 2013 roku: 1 godzina, 53 minuty i 2 sekundy.",
        ar: "واستمرّ. وتحصي Guinness World Records خمس عشرة مرة حطّم فيها الرقم القياسي لملامسة الجسم كله للجليد. وأفضلها في عام 2013: ساعة و53 دقيقة وثانيتان.",
        ru: "И он продолжал. Guinness World Records насчитывает 15 раз, когда он бил рекорд полного контакта тела со льдом. Лучший результат, в 2013 году: 1 час 53 минуты 2 секунды.",
      },
    ],
    more: read("NBC News", SRC.nbc.href),
    sources: [SRC.nbc, SRC.guinness],
  },
  namib: {
    paragraphs: [
      {
        en: "In 2011, after the cold, he wanted to test the heat. He ran through the Namib Desert without drinking on the way, and without training for it, watched by the physiologist Thijs Eijsvogels.",
        de: "2011, nach der Kälte, wollte er die Hitze testen. Er lief durch die Namib-Wüste, ohne unterwegs zu trinken und ohne dafür trainiert zu haben, beobachtet vom Physiologen Thijs Eijsvogels.",
        es: "En 2011, después del frío, quiso probar el calor. Corrió por el desierto del Namib sin beber por el camino, y sin haber entrenado para ello, bajo la observación del fisiólogo Thijs Eijsvogels.",
        fr: "En 2011, après le froid, il a voulu éprouver la chaleur. Il a couru dans le désert du Namib sans boire en route, et sans s'y être entraîné, sous l'œil du physiologiste Thijs Eijsvogels.",
        nl: "In 2011, na de kou, wilde hij de hitte testen. Hij liep door de Namibwoestijn zonder onderweg te drinken, en zonder ervoor te trainen, gevolgd door de fysioloog Thijs Eijsvogels.",
        pl: "W 2011 roku, po zimnie, chciał sprawdzić upał. Przebiegł przez pustynię Namib bez picia po drodze i bez przygotowania, pod okiem fizjologa Thijsa Eijsvogelsa.",
        ar: "في عام 2011، بعد البرد، أراد أن يختبر الحرّ. فركض عبر صحراء ناميب دون أن يشرب في الطريق، ودون أن يتدرّب لذلك، تحت مراقبة عالم الفيزيولوجيا تايس آيسفوخلس.",
        ru: "В 2011 году, после холода, он захотел испытать жару. Он пробежал через пустыню Намиб, ни разу не попив по дороге и не готовясь к этому, под наблюдением физиолога Тейса Эйсфогелса.",
      },
      {
        en: "He lost 5.2 litres of fluid, and his core temperature stayed at 37 °C. Afterwards he drank some water and a couple of beers, and was fine. He calls it a marathon; Guinness World Records lists it as a half marathon.",
        de: "Er verlor 5,2 Liter Flüssigkeit, und seine Körperkerntemperatur blieb bei 37 °C. Danach trank er etwas Wasser und ein paar Bier, und es ging ihm gut. Er nennt es einen Marathon; Guinness World Records führt es als Halbmarathon.",
        es: "Perdió 5,2 litros de líquido, y su temperatura central se mantuvo en 37 °C. Después bebió algo de agua y un par de cervezas, y estaba bien. Él lo llama maratón; Guinness World Records lo registra como media maratón.",
        fr: "Il a perdu 5,2 litres de liquide, et sa température interne est restée à 37 °C. Ensuite, il a bu un peu d'eau et quelques bières, et allait bien. Il parle d'un marathon ; le Guinness World Records l'enregistre comme semi-marathon.",
        nl: "Hij verloor 5,2 liter vocht, en zijn kerntemperatuur bleef op 37 °C. Daarna dronk hij wat water en een paar biertjes, en was hij in orde. Hij noemt het een marathon; Guinness World Records vermeldt het als halve marathon.",
        pl: "Stracił 5,2 litra płynów, a temperatura wewnętrzna jego ciała pozostała na poziomie 37 °C. Potem wypił trochę wody i kilka piw i czuł się dobrze. On nazywa to maratonem; Guinness World Records podaje półmaraton.",
        ar: "فقد 5.2 لترات من السوائل، وبقيت حرارة جسمه الداخلية عند 37 °م. وبعدها شرب قليلًا من الماء وبضع جعّات، وكان بخير. وهو يسمّيه ماراثونًا، أما Guinness World Records فتسجّله نصف ماراثون.",
        ru: "Он потерял 5,2 литра жидкости, а температура тела осталась на уровне 37 °C. Потом он выпил немного воды и пару бутылок пива, и с ним всё было в порядке. Он называет это марафоном; Guinness World Records — полумарафоном.",
      },
    ],
    more: read({ en: "Red Bull, in his own words", de: "Red Bull, in seinen eigenen Worten", es: "Red Bull, en sus propias palabras", fr: "Red Bull, avec ses propres mots", nl: "Red Bull, in zijn eigen woorden", pl: "Red Bull, jego własnymi słowami", ar: "Red Bull، بكلماته", ru: "Red Bull, его собственными словами" }, SRC.redBull.href),
    sources: [SRC.redBull, SRC.ferriss, SRC.guinness],
  },
  lab: {
    paragraphs: [
      {
        en: "In April 2011 researchers at Radboud University in Nijmegen gave him a dead bacterial toxin that normally brings on fever and chills, while he practised his technique.",
        de: "Im April 2011 gaben ihm Forscher der Radboud-Universität in Nijmegen ein abgetötetes Bakteriengift, das normalerweise Fieber und Schüttelfrost auslöst, während er seine Technik übte.",
        es: "En abril de 2011, investigadores de la Universidad Radboud de Nimega le administraron una toxina bacteriana muerta que normalmente provoca fiebre y escalofríos, mientras él practicaba su técnica.",
        fr: "En avril 2011, des chercheurs de l'université Radboud de Nimègue lui ont administré une toxine bactérienne morte qui provoque normalement fièvre et frissons, pendant qu'il pratiquait sa technique.",
        nl: "In april 2011 gaven onderzoekers van de Radboud Universiteit in Nijmegen hem een dood bacterieel gif dat normaal koorts en koude rillingen veroorzaakt, terwijl hij zijn techniek toepaste.",
        pl: "W kwietniu 2011 roku naukowcy z Uniwersytetu Radboud w Nijmegen podali mu martwą toksynę bakteryjną, która zwykle wywołuje gorączkę i dreszcze, podczas gdy on stosował swoją technikę.",
        ar: "في أبريل 2011 أعطاه باحثون في جامعة رادبود في نايميخن سمًّا بكتيريًّا ميتًا يسبّب عادة الحمّى والقشعريرة، بينما كان يمارس تقنيته.",
        ru: "В апреле 2011 года исследователи Университета Радбауд в Неймегене ввели ему убитый бактериальный токсин, который обычно вызывает жар и озноб, пока он выполнял свою технику.",
      },
      {
        en: "His immune response was about half that of other volunteers, he hardly felt ill, and his stress hormone rose far higher. One man, the researchers said, proves nothing yet. So Wim trained twelve others, and in 2014 they showed it too.",
        de: "Seine Immunantwort war etwa halb so stark wie bei anderen Freiwilligen, er fühlte sich kaum krank, und sein Stresshormon stieg viel höher. Ein einzelner Mann, sagten die Forscher, beweist noch nichts. Also trainierte Wim zwölf andere, und 2014 zeigten auch sie es.",
        es: "Su respuesta inmunitaria fue más o menos la mitad que la de otros voluntarios, apenas se sintió enfermo y su hormona del estrés subió mucho más. Un solo hombre, dijeron los investigadores, aún no demuestra nada. Así que Wim entrenó a otros doce, y en 2014 ellos también lo mostraron.",
        fr: "Sa réponse immunitaire était environ moitié moindre que celle d'autres volontaires, il ne s'est presque pas senti malade, et son hormone du stress est montée bien plus haut. Un seul homme, ont dit les chercheurs, ne prouve encore rien. Alors Wim en a entraîné douze autres, et en 2014 ils l'ont montré eux aussi.",
        nl: "Zijn immuunreactie was ongeveer half zo sterk als bij andere vrijwilligers, hij voelde zich nauwelijks ziek en zijn stresshormoon steeg veel hoger. Eén man, zeiden de onderzoekers, bewijst nog niets. Dus trainde Wim twaalf anderen, en in 2014 lieten ook zij het zien.",
        pl: "Jego odpowiedź immunologiczna była mniej więcej o połowę słabsza niż u innych ochotników, prawie nie czuł się chory, a hormon stresu wzrósł u niego znacznie bardziej. Jeden człowiek, powiedzieli badacze, niczego jeszcze nie dowodzi. Wim wytrenował więc dwunastu innych, a w 2014 roku oni też to pokazali.",
        ar: "كانت استجابته المناعية نحو نصف استجابة المتطوعين الآخرين، ولم يكد يشعر بالمرض، وارتفع هرمون التوتر لديه أعلى بكثير. وقال الباحثون إن رجلًا واحدًا لا يثبت شيئًا بعد. فدرّب ويم اثني عشر آخرين، وفي عام 2014 أظهروا ذلك هم أيضًا.",
        ru: "Его иммунный ответ был примерно вдвое слабее, чем у других добровольцев, он почти не чувствовал себя больным, а гормон стресса поднялся гораздо выше. Один человек, сказали исследователи, ещё ничего не доказывает. Тогда Вим обучил двенадцать других, и в 2014 году они тоже это показали.",
      },
    ],
    more: read("ScienceDaily", SRC.radboud.href),
    sources: [SRC.radboud, SRC.pnas, SRC.smithsonian],
  },
  film: {
    paragraphs: [
      {
        en: "In 2015 two VICE journalists, Matt Shea and Daisy-May Hudson, came to Poland to train with Wim: the breathing, the snow, the ice-cold water, and in the end up Śnieżka in nothing but shorts.",
        de: "2015 kamen zwei VICE-Journalisten, Matt Shea und Daisy-May Hudson, nach Polen, um mit Wim zu trainieren: das Atmen, der Schnee, das eiskalte Wasser, und am Ende in nichts als Shorts auf die Schneekoppe.",
        es: "En 2015 dos periodistas de VICE, Matt Shea y Daisy-May Hudson, fueron a Polonia a entrenar con Wim: la respiración, la nieve, el agua helada y, al final, la subida al Śnieżka con solo pantalón corto.",
        fr: "En 2015, deux journalistes de VICE, Matt Shea et Daisy-May Hudson, sont venus en Pologne s'entraîner avec Wim : la respiration, la neige, l'eau glacée et, pour finir, l'ascension du Śnieżka en short pour tout vêtement.",
        nl: "In 2015 kwamen twee VICE-journalisten, Matt Shea en Daisy-May Hudson, naar Polen om met Wim te trainen: de ademhaling, de sneeuw, het ijskoude water, en tot slot in niets dan een korte broek de Śnieżka op.",
        pl: "W 2015 roku dwoje dziennikarzy VICE, Matt Shea i Daisy-May Hudson, przyjechało do Polski trenować z Wimem: oddech, śnieg, lodowata woda, a na koniec wejście na Śnieżkę w samych szortach.",
        ar: "في عام 2015 جاء صحفيّان من VICE، مات شي وديزي-ماي هدسون، إلى بولندا ليتدرّبا مع ويم: التنفس، والثلج، والماء المتجمّد، وفي النهاية الصعود إلى قمة سنيجكا بسروال قصير لا غير.",
        ru: "В 2015 году двое журналистов VICE, Мэтт Ши и Дейзи-Мэй Хадсон, приехали в Польшу тренироваться с Вимом: дыхание, снег, ледяная вода и в конце — подъём на Снежку в одних шортах.",
      },
      {
        en: "Their film has been watched millions of times. Much of what you see in it is what a weekend here is made of.",
        de: "Ihr Film wurde millionenfach angesehen. Vieles von dem, was du darin siehst, ist das, woraus ein Wochenende hier besteht.",
        es: "Su película se ha visto millones de veces. Mucho de lo que ves en ella es de lo que está hecho un fin de semana aquí.",
        fr: "Leur film a été vu des millions de fois. Une grande partie de ce que tu y vois, c'est ce dont est fait un week-end ici.",
        nl: "Hun film is miljoenen keren bekeken. Veel van wat je erin ziet, is waar een weekend hier uit bestaat.",
        pl: "Ich film obejrzano miliony razy. Wiele z tego, co w nim widać, składa się na weekend tutaj.",
        ar: "شوهد فيلمهما ملايين المرات. وكثير مما تراه فيه هو ما تتكوّن منه عطلة نهاية الأسبوع هنا.",
        ru: "Их фильм посмотрели миллионы раз. Многое из того, что вы в нём видите, — это и есть выходные здесь.",
      },
    ],
    more: { label: { en: "Watch the film", de: "Film ansehen", es: "Ver la película", fr: "Voir le film", nl: "Bekijk de film", pl: "Obejrzyj film", ar: "شاهد الفيلم", ru: "Смотреть фильм" }, href: VICE_FILM, external: true },
    sources: [SRC.vice],
  },
  book: {
    paragraphs: [
      {
        en: "In 2020 his own book came out: The Wim Hof Method, published by Penguin Random House.",
        de: "2020 erschien sein eigenes Buch: The Wim Hof Method, bei Penguin Random House.",
        es: "En 2020 salió su propio libro: The Wim Hof Method, publicado por Penguin Random House.",
        fr: "En 2020 est paru son propre livre : The Wim Hof Method, chez Penguin Random House.",
        nl: "In 2020 verscheen zijn eigen boek: The Wim Hof Method, uitgegeven door Penguin Random House.",
        pl: "W 2020 roku ukazała się jego własna książka: The Wim Hof Method, wydana przez Penguin Random House.",
        ar: "في عام 2020 صدر كتابه الخاص: The Wim Hof Method، عن دار Penguin Random House.",
        ru: "В 2020 году вышла его собственная книга: The Wim Hof Method, в издательстве Penguin Random House.",
      },
      {
        en: "In it he tells his story and lays out the method step by step, in his own words.",
        de: "Darin erzählt er seine Geschichte und erklärt die Methode Schritt für Schritt, in seinen eigenen Worten.",
        es: "En él cuenta su historia y expone el método paso a paso, con sus propias palabras.",
        fr: "Il y raconte son histoire et expose la méthode pas à pas, avec ses propres mots.",
        nl: "Daarin vertelt hij zijn verhaal en legt hij de methode stap voor stap uit, in zijn eigen woorden.",
        pl: "Opowiada w niej swoją historię i krok po kroku przedstawia metodę, własnymi słowami.",
        ar: "يروي فيه قصته ويشرح الطريقة خطوة خطوة، بكلماته.",
        ru: "В ней он рассказывает свою историю и шаг за шагом излагает метод своими словами.",
      },
    ],
    more: { label: { en: "See the book", de: "Zum Buch", es: "Ver el libro", fr: "Voir le livre", nl: "Bekijk het boek", pl: "Zobacz książkę", ar: "اطّلع على الكتاب", ru: "О книге" }, href: "https://www.penguin.co.uk/books/440919/the-wim-hof-method-by-wim-hof/9781846046308", external: true },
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
  /** a programme's own title stays as it is, in every language */
  title: Translated | string;
  paragraphs: Translated[];
  more: { label: Translated; href: string; external: true };
  /** the hex it sits after (where that hex is not on the page: before the pillars) */
  after: string;
};

export const knownFrom: KnownFrom[] = [
  {
    key: "rogan",
    by: "Joe Rogan",
    when: "The Joe Rogan Experience · 2015",
    title: { en: "Episode #712", de: "Folge #712", es: "Episodio #712", fr: "Épisode #712", nl: "Aflevering #712", pl: "Odcinek #712", ar: "الحلقة 712#", ru: "Выпуск №712" },
    paragraphs: [
      {
        en: "In October 2015 Joe Rogan had Wim on his podcast, one of the biggest in the world.",
        de: "Im Oktober 2015 hatte Joe Rogan Wim in seinem Podcast zu Gast, einem der größten der Welt.",
        es: "En octubre de 2015 Joe Rogan invitó a Wim a su pódcast, uno de los más grandes del mundo.",
        fr: "En octobre 2015, Joe Rogan a reçu Wim dans son podcast, l'un des plus grands au monde.",
        nl: "In oktober 2015 had Joe Rogan Wim te gast in zijn podcast, een van de grootste ter wereld.",
        pl: "W październiku 2015 roku Joe Rogan zaprosił Wima do swojego podcastu, jednego z największych na świecie.",
        ar: "في أكتوبر 2015 استضاف جو روغان ويم في البودكاست الخاص به، وهو من أكبر البودكاستات في العالم.",
        ru: "В октябре 2015 года Джо Роган пригласил Вима в свой подкаст, один из самых крупных в мире.",
      },
      {
        en: "Rogan did the breathing with him, right there in the studio.",
        de: "Rogan machte die Atmung mit ihm, direkt dort im Studio.",
        es: "Rogan hizo la respiración con él, allí mismo, en el estudio.",
        fr: "Rogan a fait la respiration avec lui, sur place, dans le studio.",
        nl: "Rogan deed de ademhaling met hem, daar in de studio.",
        pl: "Rogan oddychał razem z nim, tam, w studiu.",
        ar: "ومارس روغان التنفس معه، هناك في الاستوديو.",
        ru: "Роган сделал дыхание вместе с ним, прямо в студии.",
      },
    ],
    more: { label: { en: "Listen on Spotify", de: "Auf Spotify hören", es: "Escúchalo en Spotify", fr: "À écouter sur Spotify", nl: "Luister op Spotify", pl: "Posłuchaj na Spotify", ar: "استمع على Spotify", ru: "Слушать на Spotify" }, href: "https://open.spotify.com/episode/6TYjIjddUrlBLO4xgabW6u", external: true },
    after: "film",
  },
  {
    key: "rolling-stone",
    by: "Rolling Stone",
    when: "Rolling Stone · 2017",
    title: { en: "The key to a healthy life", de: "Der Schlüssel zu einem gesunden Leben", es: "La clave de una vida sana", fr: "La clé d'une vie saine", nl: "De sleutel tot een gezond leven", pl: "Klucz do zdrowego życia", ar: "مفتاح الحياة الصحية", ru: "Ключ к здоровой жизни" },
    paragraphs: [
      {
        en: "In 2017 Rolling Stone sent Erik Hedegaard to write about him: a man with world records, a global cultural phenomenon, and still he wants more. He wants to change the world.",
        de: "2017 schickte Rolling Stone Erik Hedegaard, um über ihn zu schreiben: ein Mann mit Weltrekorden, ein weltweites kulturelles Phänomen, und doch will er mehr. Er will die Welt verändern.",
        es: "En 2017 Rolling Stone envió a Erik Hedegaard a escribir sobre él: un hombre con récords mundiales, un fenómeno cultural global, y aun así quiere más. Quiere cambiar el mundo.",
        fr: "En 2017, Rolling Stone a envoyé Erik Hedegaard écrire sur lui : un homme aux records du monde, un phénomène culturel planétaire, et qui en veut pourtant davantage. Il veut changer le monde.",
        nl: "In 2017 stuurde Rolling Stone Erik Hedegaard om over hem te schrijven: een man met wereldrecords, een wereldwijd cultureel fenomeen, en toch wil hij meer. Hij wil de wereld veranderen.",
        pl: "W 2017 roku Rolling Stone wysłał Erika Hedegaarda, by o nim napisał: człowiek z rekordami świata, globalne zjawisko kulturowe, a mimo to chce więcej. Chce zmienić świat.",
        ar: "في عام 2017 أرسلت Rolling Stone إريك هيدغارد ليكتب عنه: رجل يحمل أرقامًا قياسية عالمية، وظاهرة ثقافية عالمية، ومع ذلك يريد المزيد. يريد أن يغيّر العالم.",
        ru: "В 2017 году Rolling Stone отправил Эрика Хедегаарда написать о нём: человек с мировыми рекордами, мировой культурный феномен, и всё же он хочет большего. Он хочет изменить мир.",
      },
      {
        en: "The question in the headline: Wim Hof says he holds the key to a healthy life, but will anyone listen?",
        de: "Die Frage in der Überschrift: Wim Hof sagt, er habe den Schlüssel zu einem gesunden Leben, aber wird ihm jemand zuhören?",
        es: "La pregunta del titular: Wim Hof dice tener la clave de una vida sana, pero ¿le escuchará alguien?",
        fr: "La question du titre : Wim Hof dit détenir la clé d'une vie saine, mais quelqu'un l'écoutera-t-il ?",
        nl: "De vraag in de kop: Wim Hof zegt dat hij de sleutel tot een gezond leven heeft, maar zal iemand luisteren?",
        pl: "Pytanie w tytule: Wim Hof mówi, że ma klucz do zdrowego życia, ale czy ktoś go posłucha?",
        ar: "والسؤال في العنوان: يقول ويم هوف إنه يملك مفتاح الحياة الصحية، فهل سيستمع إليه أحد؟",
        ru: "Вопрос в заголовке: Вим Хоф говорит, что знает ключ к здоровой жизни, но станет ли кто-нибудь слушать?",
      },
    ],
    more: { label: { en: "Read it at Rolling Stone", de: "Bei Rolling Stone lesen", es: "Léelo en Rolling Stone", fr: "À lire sur Rolling Stone", nl: "Lees het bij Rolling Stone", pl: "Przeczytaj: Rolling Stone", ar: "اقرأه في Rolling Stone", ru: "Читать: Rolling Stone" }, href: "https://www.rollingstone.com/culture/culture-features/wim-hof-says-he-holds-the-key-to-a-healthy-life-but-will-anyone-listen-196647/", external: true },
    after: "photo-amsterdam-2015",
  },
  {
    key: "netflix",
    by: "Netflix",
    when: "Netflix · 2020",
    title: "The Goop Lab: Cold Comfort",
    paragraphs: [
      {
        en: "In 2020 Netflix gave him a whole episode of The Goop Lab with Gwyneth Paltrow.",
        de: "2020 widmete ihm Netflix eine ganze Folge von The Goop Lab mit Gwyneth Paltrow.",
        es: "En 2020 Netflix le dedicó un episodio entero de The Goop Lab con Gwyneth Paltrow.",
        fr: "En 2020, Netflix lui a consacré un épisode entier de The Goop Lab avec Gwyneth Paltrow.",
        nl: "In 2020 wijdde Netflix een hele aflevering van The Goop Lab met Gwyneth Paltrow aan hem.",
        pl: "W 2020 roku Netflix poświęcił mu cały odcinek The Goop Lab z Gwyneth Paltrow.",
        ar: "في عام 2020 خصّصت له Netflix حلقة كاملة من The Goop Lab مع غوينيث بالترو.",
        ru: "В 2020 году Netflix посвятил ему целый выпуск The Goop Lab с Гвинет Пэлтроу.",
      },
      {
        en: "Her team learns his breathing, does yoga in the snow, and in the end jumps into a freezing Lake Tahoe.",
        de: "Ihr Team lernt seine Atmung, macht Yoga im Schnee und springt am Ende in den eiskalten Lake Tahoe.",
        es: "Su equipo aprende su respiración, hace yoga en la nieve y al final se lanza al helado lago Tahoe.",
        fr: "Son équipe apprend sa respiration, fait du yoga dans la neige et finit par sauter dans le lac Tahoe glacé.",
        nl: "Haar team leert zijn ademhaling, doet yoga in de sneeuw en springt aan het eind in het ijskoude Lake Tahoe.",
        pl: "Jej zespół uczy się jego oddechu, ćwiczy jogę na śniegu, a na koniec skacze do lodowatego jeziora Tahoe.",
        ar: "يتعلّم فريقها طريقته في التنفس، ويمارس اليوغا في الثلج، وفي النهاية يقفز في بحيرة تاهو المتجمّدة.",
        ru: "Её команда учится его дыханию, занимается йогой на снегу и в конце прыгает в ледяное озеро Тахо.",
      },
    ],
    more: { label: { en: "Watch on Netflix", de: "Auf Netflix ansehen", es: "Míralo en Netflix", fr: "À voir sur Netflix", nl: "Kijk op Netflix", pl: "Obejrzyj na Netflix", ar: "شاهده على Netflix", ru: "Смотреть на Netflix" }, href: "https://www.netflix.com/title/80244690", external: true },
    after: "book",
  },
  {
    key: "bbc",
    by: "BBC One",
    when: "BBC One · 2022",
    title: "Freeze the Fear with Wim Hof",
    paragraphs: [
      {
        en: "In 2022 BBC One gave him a series of his own.",
        de: "2022 gab ihm BBC One eine eigene Serie.",
        es: "En 2022 BBC One le dio una serie propia.",
        fr: "En 2022, BBC One lui a donné sa propre série.",
        nl: "In 2022 gaf BBC One hem een eigen serie.",
        pl: "W 2022 roku BBC One dało mu własną serię.",
        ar: "في عام 2022 منحته BBC One سلسلة خاصة به.",
        ru: "В 2022 году BBC One дал ему собственный сериал.",
      },
      {
        en: "Eight celebrities, trained by the Iceman: epic adventures, freezing temperatures, and the question whether they can face their fears.",
        de: "Acht Prominente, trainiert vom Iceman: epische Abenteuer, eisige Temperaturen und die Frage, ob sie sich ihren Ängsten stellen können.",
        es: "Ocho famosos, entrenados por el Iceman: aventuras épicas, temperaturas heladas y la pregunta de si podrán enfrentarse a sus miedos.",
        fr: "Huit célébrités, entraînées par l'Iceman : des aventures épiques, des températures glaciales, et la question de savoir si elles sauront affronter leurs peurs.",
        nl: "Acht bekende Britten, getraind door de Iceman: epische avonturen, ijzige temperaturen en de vraag of ze hun angsten aankunnen.",
        pl: "Ośmioro celebrytów trenowanych przez Icemana: epickie przygody, mroźne temperatury i pytanie, czy zmierzą się ze swoimi lękami.",
        ar: "ثمانية من المشاهير يدرّبهم «رجل الجليد»: مغامرات ملحمية، ودرجات حرارة متجمّدة، والسؤال: هل يستطيعون مواجهة مخاوفهم؟",
        ru: "Восемь знаменитостей, которых тренирует Ледяной человек: эпические приключения, ледяные температуры и вопрос, смогут ли они взглянуть в лицо своим страхам.",
      },
    ],
    more: { label: { en: "See it at the BBC", de: "Bei der BBC ansehen", es: "Míralo en la BBC", fr: "À voir sur la BBC", nl: "Bekijk het bij de BBC", pl: "Zobacz w BBC", ar: "شاهده على BBC", ru: "Смотреть на BBC" }, href: "https://www.bbc.co.uk/programmes/p0bwtn6q", external: true },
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
  ...knownFrom.map((k) => ({ label: `${k.when}: ${typeof k.title === "string" ? k.title : k.title.en}`, href: k.more.href })),
]
  .filter((s, i, all) => all.findIndex((x) => x.href === s.href) === i)
  .map(({ label, href }) => ({ label, url: href }));
