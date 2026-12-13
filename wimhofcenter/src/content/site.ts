/**
 * Everything Paul fills in himself lives here and in /public.
 * Drop a file into /public and set its path. Without one the pages are laid out without an image: no empty frames.
 */
export const site = {
  name: "Wim Hof Center",
  /** The foundation's legal name, for the imprint and the waiver. On the pages it is named in the visitor's language (messages: foundation). */
  foundation: "Wim Hof Stiftung",
  place: "Śnieżka · Poland",
  /**
   * The clips of the hero, one after the other, a cut every two seconds: the climb up the mountain,
   * the drum, the ice. Files in /public/media, h264 MP4, muted, 2–4 s each, ~1280 px wide, < 1.5 MB, e.g.
   *   { src: "/media/climb.mp4", poster: "/media/climb.jpg" }
   * Without clips the hero shows the breathing circle in the fog.
   */
  heroClips: [] as { src: string; poster?: string | null }[],
  /**
   * A picture of Wim Hof for his hex on the home page, e.g. "/media/wim.jpg" (square or 4:3, ~1200 px,
   * < 300 KB). Only a photo the foundation holds the rights to. Without one the hex shows his name.
   */
  wimPhoto: null as string | null,
  /** A logo image for the header, e.g. "/brand/logo.svg". Empty: the name is set in type, the wordmark of the official logo (brand/wim-hof-center-logo.svg). */
  logo: null as string | null,
  description: "One house at the foot of Śnieżka. Weekends from Thursday to Sunday, 17 places.",
  contactEmail: "hello@wimhofcenter.com",
};

export type HouseRoom = {
  key: string;
  title: string;
  text: string;
  /** e.g. "/house/ice-bath.jpg" (3:2 or 4:5, ~2400 px on the long side, < 400 KB) */
  image: string | null;
  alt: string;
};

export const house = {
  title: "The House",
  intro: "A house at the foot of Śnieżka, in the Karkonosze mountains of Poland. Breath, cold and quiet, for a few days at a time.",
  heroImage: null as string | null,
  rooms: [
    {
      key: "house",
      title: "The house",
      text: "One house, one group at a time. Nothing to rush to, nothing to prove.",
      image: null,
      alt: "The house at the foot of Śnieżka",
    },
    {
      key: "rooms",
      title: "The rooms",
      text: "Rooms kept simple, made for deep sleep after the cold.",
      image: null,
      alt: "A room in the house",
    },
    {
      key: "ice",
      title: "The ice bath",
      text: "Where every retreat meets the cold. A little longer each day.",
      image: null,
      alt: "The ice bath",
    },
    {
      key: "nature",
      title: "The nature",
      text: "Mountain forest around the house, Śnieżka above it. Barefoot at dawn, quiet at dusk.",
      image: null,
      alt: "Mountain forest around the house",
    },
  ] satisfies HouseRoom[],
};

/**
 * The idea of the house, in Paul's words, made plain: instructors find it hard to fill a retreat;
 * here the participants come first, and when a weekend is full the instructors are told.
 */
export const idea = {
  title: "Where the method was born.",
  intro:
    "Instructors of the Wim Hof Method find it hard to fill a retreat. Here the participants come first: they apply for a weekend and pay. When a weekend is full, every instructor of the house gets an e-mail: this weekend is yours to lead.",
  sides: [
    {
      title: "For participants",
      text: "Breathe, take the cold, hike up to the waterfall and climb Śnieżka, at the place where the Wim Hof Method was born. There is no other place like it.",
    },
    {
      title: "For instructors",
      text: "No more searching for participants. The house fills the weekend; you lead it, at the place where the method was born.",
    },
  ],
};

/** The method's pillars: three, and the fourth the house adds (see /microbiome). */
export const pillars = [
  { n: "01", title: "Breath", text: "Conscious breathing that changes how the body responds to stress." },
  { n: "02", title: "Cold", text: "Gradual exposure to the cold, done with care and with a guide." },
  { n: "03", title: "Commitment", text: "Patience and practice. The method works when you do." },
  { n: "04", title: "Microbiome", text: "The life in your gut: it talks to your brain, and food changes it within a day." },
];

/**
 * Health: what participants confirm before they join.
 * Source: wimhofmethod.com (FAQ and safety warnings). Review with the house's own medical advice.
 */
export const contraindications = [
  "Pregnancy",
  "Epilepsy",
  "Cardiovascular disease, such as coronary heart disease, heart failure or a history of stroke",
  "High blood pressure treated with medication",
  "Kidney failure",
  "Cold urticaria",
  "Raynaud's syndrome (type II)",
];
