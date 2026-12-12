/**
 * The magic waterfall: Wodospad Podgórnej, where the Podgórna stream falls into a pool below Śnieżka,
 * in Przesieka. Only what the sources say: Wikipedia (English and Polish) for the waterfall itself.
 * That it is the waterfall of Wim's groups and of the VICE film: what Paul knows of the house, and
 * what the Wim Hof Method's own trips to Przesieka say. English first; translated once the site is finished.
 */
export type WaterfallSheet = "waterfall" | "falls" | "cold";

export const waterfallText: Record<WaterfallSheet, { eyebrow: string; title: string; paragraphs: string[] }> = {
  waterfall: {
    eyebrow: "Ice-cold water",
    title: "The magic waterfall",
    paragraphs: [
      "Below Śnieżka, in the village of Przesieka, the Podgórna stream drops over a ledge of rock into a pool. The Poles call it Wodospad Podgórnej.",
      "This is the water Wim took his groups into, winter after winter, and the waterfall VICE filmed in 2015. The walk up to it, and the step into it, belong to a weekend at the house.",
    ],
  },
  falls: {
    eyebrow: "Two cascades",
    title: "Ten metres",
    paragraphs: [
      "The water falls ten metres, in two cascades, into the pool below. It is the third-highest waterfall in the Polish part of the Karkonosze, 547 metres above the sea.",
      "It is the great sight of Przesieka: walkers come for it, and so do the cold-water swimmers.",
    ],
  },
  cold: {
    eyebrow: "Step by step",
    title: "Into the cold",
    paragraphs: [
      "In winter the water is close to freezing. You go in with the instructors of the house, step by step, never alone, for as long as is right for you.",
      "The breathing is never done in or near the water: it can make you faint.",
    ],
  },
};

export const waterfallSources = [
  { label: "Wikipedia: Podgórna Falls", href: "https://en.wikipedia.org/wiki/Podg%C3%B3rna_Falls" },
  { label: "Wikipedia: Wodospad Podgórnej", href: "https://pl.wikipedia.org/wiki/Wodospad_Podg%C3%B3rnej" },
];

/**
 * Pictures of the waterfall: Paul's own, or with a free licence and its credit. Put the file in
 * /public/media/waterfall and add it here; each becomes a hex that opens large. Until then none.
 */
export const waterfallPhotos: { key: string; src: string; alt: string; credit?: string }[] = [];
