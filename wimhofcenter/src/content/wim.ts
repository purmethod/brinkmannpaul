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

export const bornText: Translated = {
  en: "In Sittard, one of nine children.",
  de: "In Sittard, eines von neun Kindern.",
  es: "En Sittard, uno de nueve hijos.",
  fr: "À Sittard, l'un de neuf enfants.",
  nl: "In Sittard, een van negen kinderen.",
  pt: "Em Sittard, um de nove filhos.",
};

export const life: LifeStep[] = [
  {
    key: "seventeen",
    when: { en: "At 17", de: "Mit 17", es: "A los 17", fr: "À 17 ans", nl: "Op 17", pt: "Aos 17" },
    title: { en: "The first cold", de: "Die erste Kälte", es: "El primer frío", fr: "Le premier froid", nl: "De eerste kou", pt: "O primeiro frio" },
    text: {
      en: "The urge to jump into the frozen water of a canal.",
      de: "Der Drang, ins gefrorene Wasser eines Kanals zu springen.",
      es: "Las ganas de saltar al agua helada de un canal.",
      fr: "L'envie de sauter dans l'eau gelée d'un canal.",
      nl: "De drang om in het bevroren water van een gracht te springen.",
      pt: "A vontade de saltar na água gelada de um canal.",
    },
  },
  {
    key: "grief",
    when: "1995",
    title: { en: "Through the grief", de: "Durch die Trauer", es: "A través del duelo", fr: "À travers le deuil", nl: "Door het verdriet", pt: "Através do luto" },
    text: {
      en: "After his wife's death, the cold became his way through.",
      de: "Nach dem Tod seiner Frau wird die Kälte sein Weg hindurch.",
      es: "Tras la muerte de su esposa, el frío fue su camino.",
      fr: "Après la mort de sa femme, le froid devient son chemin.",
      nl: "Na de dood van zijn vrouw werd de kou zijn weg erdoorheen.",
      pt: "Após a morte da esposa, o frio virou o seu caminho.",
    },
  },
  {
    key: "under-ice",
    when: "2000",
    title: { en: "57.5 m under ice", de: "57,5 m unter dem Eis", es: "57,5 m bajo el hielo", fr: "57,5 m sous la glace", nl: "57,5 m onder het ijs", pt: "57,5 m sob o gelo" },
    text: {
      en: "Swimming under the ice in Finland. A Guinness World Record.",
      de: "Unter dem Eis in Finnland. Ein Weltrekord.",
      es: "Nadando bajo el hielo en Finlandia. Un récord Guinness.",
      fr: "À la nage sous la glace, en Finlande. Un record Guinness.",
      nl: "Zwemmend onder het ijs in Finland. Een Guinness-wereldrecord.",
      pt: "Nadando sob o gelo na Finlândia. Um recorde do Guinness.",
    },
  },
  {
    key: "half-marathon",
    when: "2007",
    title: { en: "Barefoot on snow", de: "Barfuß im Schnee", es: "Descalzo en la nieve", fr: "Pieds nus sur la neige", nl: "Blootsvoets in de sneeuw", pt: "Descalço na neve" },
    text: {
      en: "A half marathon north of the Arctic Circle: 2:16:34.",
      de: "21 km nördlich des Polarkreises: 2:16:34.",
      es: "Media maratón al norte del círculo polar: 2:16:34.",
      fr: "Un semi-marathon au nord du cercle polaire : 2:16:34.",
      nl: "Een halve marathon boven de poolcirkel: 2:16:34.",
      pt: "Meia maratona ao norte do círculo polar: 2:16:34.",
    },
  },
  {
    key: "everest",
    when: "2007",
    title: { en: "Everest in shorts", de: "Everest in Shorts", es: "El Everest en pantalón corto", fr: "L'Everest en short", nl: "Everest in korte broek", pt: "Everest de calção" },
    text: {
      en: "Up to 7,400 m. A foot injury turned him back.",
      de: "Bis auf 7.400 m. Eine Fußverletzung zwang ihn umzukehren.",
      es: "Hasta 7.400 m. Una lesión en el pie le hizo volver.",
      fr: "Jusqu'à 7 400 m. Une blessure au pied l'a fait redescendre.",
      nl: "Tot 7.400 m. Een voetblessure dwong hem terug.",
      pt: "Até 7.400 m. Uma lesão no pé o fez voltar.",
    },
  },
  {
    key: "arctic-marathon",
    when: "2009",
    title: { en: "Arctic marathon", de: "Polar\u00admarathon", es: "Maratón ártico", fr: "Marathon arctique", nl: "Poolmarathon", pt: "Maratona ártica" },
    text: {
      en: "42 km in shorts, near −20 °C, in 5 h 25 min.",
      de: "42 km in Shorts, bei fast −20 °C, in 5 h 25 min.",
      es: "42 km en pantalón corto, cerca de −20 °C, en 5 h 25 min.",
      fr: "42 km en short, près de −20 °C, en 5 h 25.",
      nl: "42 km in korte broek, bij bijna −20 °C, in 5 u 25 min.",
      pt: "42 km de calção, perto de −20 °C, em 5 h 25 min.",
    },
  },
  {
    key: "ice",
    when: "2010",
    title: { en: "Up to his neck in ice", de: "Bis zum Hals im Eis", es: "Hasta el cuello en hielo", fr: "Jusqu'au cou dans la glace", nl: "Tot zijn nek in het ijs", pt: "Até o pescoço no gelo" },
    text: {
      en: "More than 1 h 40 min. He broke his own record several times.",
      de: "Mehr als 1 h 40 min. Er brach seinen eigenen Rekord mehrmals.",
      es: "Más de 1 h 40 min. Batió su récord varias veces.",
      fr: "Plus d'1 h 40. Il a battu son propre record plusieurs fois.",
      nl: "Meer dan 1 u 40 min. Hij verbrak zijn eigen record meermaals.",
      pt: "Mais de 1 h 40 min. Bateu o recorde várias vezes.",
    },
  },
  {
    key: "namib",
    when: "2011",
    title: { en: "Namib Desert", de: "Wüste Namib", es: "Desierto de Namib", fr: "Désert du Namib", nl: "Namibwoestijn", pt: "Deserto do Namibe" },
    text: {
      en: "A full marathon in the heat, without drinking water.",
      de: "Ein ganzer Marathon in der Hitze, ohne Wasser zu trinken.",
      es: "Una maratón entera en el calor, sin beber agua.",
      fr: "Un marathon complet dans la chaleur, sans boire d'eau.",
      nl: "Een hele marathon in de hitte, zonder water te drinken.",
      pt: "Uma maratona inteira no calor, sem beber água.",
    },
  },
  {
    key: "lab",
    when: "2011",
    title: { en: "Into the lab", de: "Ins Labor", es: "Al laboratorio", fr: "Au laboratoire", nl: "Het lab in", pt: "Ao laboratório" },
    text: {
      en: "Radboud University starts to measure what he does.",
      de: "Die Radboud-Universität beginnt zu messen, was er tut.",
      es: "La Universidad de Radboud empieza a medir lo que hace.",
      fr: "L'université Radboud commence à mesurer ce qu'il fait.",
      nl: "De Radboud Universiteit gaat meten wat hij doet.",
      pt: "A Universidade Radboud começa a medir o que ele faz.",
    },
    href: "/science#case-study-2012",
  },
  {
    key: "film",
    when: "2015",
    title: { en: "The film", de: "Der Film", es: "La película", fr: "Le film", nl: "De film", pt: "O filme" },
    text: {
      en: "VICE: Inside the Superhuman World of the Iceman.",
      de: "VICE: Inside the Superhuman World of the Iceman.",
      es: "VICE: Inside the Superhuman World of the Iceman.",
      fr: "VICE : Inside the Superhuman World of the Iceman.",
      nl: "VICE: Inside the Superhuman World of the Iceman.",
      pt: "VICE: Inside the Superhuman World of the Iceman.",
    },
  },
  {
    key: "book",
    when: "2020",
    title: { en: "The book", de: "Das Buch", es: "El libro", fr: "Le livre", nl: "Het boek", pt: "O livro" },
    text: {
      en: "The Wim Hof Method, published by Penguin Random House.",
      de: "The Wim Hof Method, erschienen bei Penguin Random House.",
      es: "The Wim Hof Method, publicado por Penguin Random House.",
      fr: "The Wim Hof Method, paru chez Penguin Random House.",
      nl: "De Wim Hof Methode, uitgegeven door Penguin Random House.",
      pt: "The Wim Hof Method, publicado pela Penguin Random House.",
    },
  },
];

/** the one rule that keeps the breathing safe, said plainly */
export const safety: { title: Translated; text: Translated } = {
  title: { en: "Safely", de: "Sicher", es: "Con seguridad", fr: "En sécurité", nl: "Veilig", pt: "Com segurança" },
  text: {
    en: "Never do the breathing in or near water, or while driving.",
    de: "Die Atmung nie im oder am Wasser üben, nie beim Fahren.",
    es: "Nunca respires así en el agua o cerca, ni al conducir.",
    fr: "Jamais la respiration dans ou près de l'eau, ni au volant.",
    nl: "Doe de ademhaling nooit in of bij water, of tijdens het rijden.",
    pt: "Nunca faça a respiração na água ou perto, nem ao dirigir.",
  },
};

/** where the life above is written down, with the references behind it */
export const lifeSources = [
  { label: "Wikipedia (English)", url: "https://en.wikipedia.org/wiki/Wim_Hof" },
  { label: "Wikipedia (Deutsch)", url: "https://de.wikipedia.org/wiki/Wim_Hof" },
  { label: "Wikipedia (Nederlands)", url: "https://nl.wikipedia.org/wiki/Wim_Hof" },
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
      pt: "Wim Hof, 2019",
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
      pt: "Wim Hof no gelo, Roterdã 2007",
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
      pt: "Wim Hof no Theater Amsterdam, 2015",
    },
    author: "Kees en Margriet",
    license: "CC BY 2.0",
    licenseUrl: "https://creativecommons.org/licenses/by/2.0/deed.en",
    source: "https://commons.wikimedia.org/wiki/File:Wim_Hof_at_Theater_Amsterdam.jpg",
  },
];
