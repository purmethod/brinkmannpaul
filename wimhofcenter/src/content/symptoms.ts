import type { Locale } from "@/i18n/locales";

/**
 * The questions between the hexes of the home page: what someone feels, as a question, and behind it
 * what research found about food, movement, sleep, cold and breath. A teaser, not a treatment: no
 * promise of a cure, nothing a source does not say, and where it matters, the line to a doctor.
 *
 * PREVIEW: shown only where WHC_SYMPTOMS=1 (not on wimhofcenter.com) until Paul approves; English
 * only until then, the other languages fall back to it.
 */

type Text = { en: string } & Partial<Record<Locale, string>>;
type Source = { label: string; href: string };

export const SYMPTOMS = ["testosterone", "low", "stress", "ill", "baby", "dating"] as const;
export type Symptom = (typeof SYMPTOMS)[number];

const S = {
  preston: { label: "Preston et al., Cell Metabolism 2025: ultra-processed food and male reproductive health", href: "https://doi.org/10.1016/j.cmet.2025.08.004" },
  corona: { label: "Corona et al., European Journal of Endocrinology 2013: weight loss and testosterone, 24 studies", href: "https://doi.org/10.1530/EJE-12-0955" },
  whittaker: { label: "Whittaker & Wu, J Steroid Biochem Mol Biol 2021: low-fat diets and testosterone", href: "https://doi.org/10.1016/j.jsbmb.2021.105878" },
  leproult: { label: "Leproult & Van Cauter, JAMA 2011: one week of short sleep and testosterone", href: "https://doi.org/10.1001/jama.2011.710" },
  jacka: { label: "Jacka et al., BMC Medicine 2017: the SMILES trial", href: "https://doi.org/10.1186/s12916-017-0791-y" },
  noetel: { label: "Noetel et al., BMJ 2024: exercise for depression, 218 trials", href: "https://doi.org/10.1136/bmj-2023-075847" },
  sramek: { label: "Šrámek et al., Eur J Appl Physiol 2000: immersion in water of different temperatures", href: "https://doi.org/10.1007/s004210050065" },
  yankouskaya: { label: "Yankouskaya et al., Biology 2023: five minutes of cold water and the brain", href: "https://doi.org/10.3390/biology12020211" },
  women: { label: "A randomised trial of the Wim Hof Method in women with high depressive symptoms, 2024", href: "https://doi.org/10.1016/j.cpnec.2024.100272" },
  sturm: { label: "Sturm et al., Emotion 2020: awe walks", href: "https://doi.org/10.1037/emo0000876" },
  fincham: { label: "Fincham et al., Scientific Reports 2023: breathwork and stress, a meta-analysis", href: "https://doi.org/10.1038/s41598-022-27247-y" },
  meditation: { label: "A semi-randomised trial of breathwork and cold against meditation, 2025", href: "https://doi.org/10.1038/s41598-025-29187-9" },
  stressTrial: { label: "Breathing and cold exposure on perceived stress: a randomised trial, 2022", href: "https://doi.org/10.1007/s12144-022-03739-y" },
  buijze: { label: "Buijze et al., PLOS ONE 2016: cold showers and sickness absence, 3,018 people", href: "https://doi.org/10.1371/journal.pone.0161749" },
  kox: { label: "Kox et al., PNAS 2014: voluntary activation of the sympathetic nervous system", href: "https://doi.org/10.1073/pnas.1322174111" },
  levine: { label: "Levine et al., Human Reproduction Update 2023: sperm counts worldwide", href: "https://doi.org/10.1093/humupd/dmac035" },
  salas: { label: "Salas-Huetos et al., Human Reproduction Update 2017: diet and male fertility", href: "https://doi.org/10.1093/humupd/dmx006" },
  chavarro: { label: "Chavarro et al., Obstetrics & Gynecology 2007: diet and ovulatory infertility, 17,544 women", href: "https://doi.org/10.1097/01.AOG.0000287293.25465.e1" },
  coldTraining: { label: "Jaklová Dytrtová et al., Frontiers in Physiology 2025: testosterone one week after exercise in the cold", href: "https://doi.org/10.3389/fphys.2025.1731242" },
  cryoRugby: { label: "Health Science Reports 2023: whole-body cryotherapy after rugby matches, testosterone at 60 hours", href: "https://doi.org/10.1002/hsr2.1227" },
  coldDip: { label: "Japanese Journal of Hygiene 1991: exercise, cold and serum testosterone in men", href: "https://pubmed.ncbi.nlm.nih.gov/1890772/" },
  hamalainen: { label: "Hämäläinen et al., Journal of Steroid Biochemistry 1984: less fat, less testosterone, 30 men", href: "https://doi.org/10.1016/0022-4731(84)90254-1" },
  obeseDiets: { label: "Nutrients 2026: ketogenic diet, fasting and testosterone in men with obesity, 52 studies", href: "https://doi.org/10.3390/nu18152417" },
  wim: { label: "Wim Hof to Highsnobiety: \u201cTeachings of the Iceman\u201d", href: "https://www.highsnobiety.com/p/iceman-wim-hof-interview/" },
  outside: { label: "Massey et al., Mental Health and Physical Activity 2025: the OUTSIDE trial, outdoor swimming for depression", href: "https://doi.org/10.1016/j.mhpa.2025.100723" },
  swimCase: { label: "van Tulleken et al., BMJ Case Reports 2018: open water swimming as a treatment for major depressive disorder", href: "https://doi.org/10.1136/bcr-2018-225007" },
  sell: { label: "Sell et al., Proceedings of the Royal Society B 2017: strength and men's attractiveness", href: "https://doi.org/10.1098/rspb.2017.1819" },
} satisfies Record<string, Source>;

export const symptomText: Record<Symptom, { question: Text; eyebrow: Text; paragraphs: Text[]; sources: Source[] }> = {
  testosterone: {
    question: { en: "Low testosterone?" },
    eyebrow: { en: "Food · fat · weight · sleep · cold" },
    paragraphs: [
      { en: "43 young men ate the same calories for three weeks each way: once mostly ultra-processed food, once mostly real food. On the ultra-processed weeks they put on more weight, and FSH, the hormone that drives the making of sperm, went down." },
      { en: "And weight is what testosterone answers to: across 24 studies, men who lost weight gained testosterone, and the more they lost, the more they gained. In 52 studies of men carrying too much weight, ketogenic eating, with almost no sugar or starch, raised it most reliably; fasting came next." },
      { en: "Fat is not the enemy. 30 men went from their usual food, 40 percent fat and mostly animal, to 25 percent fat for six weeks: their testosterone fell by 15 percent, and came back with the fat. Across six such studies, men on low-fat diets had 10 to 15 percent less." },
      { en: "Nor is the night: one week of five-hour nights cut young men's daytime testosterone by 10 to 15 percent." },
      { en: "And the cold. 12 young men trained outdoors at 2 to 3 °C for five days: a week later their testosterone was 56 percent above where it started. Rugby players who went into the cold chamber twice after a match had 143 percent more testosterone 60 hours later; without the cold it had fallen by a quarter. It is the repetition: one cold dip lowers it for a while; cold again and again, with effort and rest, raised it." },
      { en: "Real food, long nights, the cold, a mountain under your feet: three days in Wim's house, and what you take home." },
    ],
    sources: [S.preston, S.corona, S.obeseDiets, S.hamalainen, S.whittaker, S.leproult, S.coldTraining, S.cryoRugby, S.coldDip],
  },
  low: {
    question: { en: "Depression?" },
    eyebrow: { en: "Cold · breath · food · movement · awe" },
    paragraphs: [
      { en: "\u201cIt goes past the mind. It goes past your thoughts,\u201d Wim says of the cold water. \u201cIt breaks the loop.\u201d" },
      { en: "An hour in water at 14 °C raised dopamine in the blood by 250 percent. Five minutes in cold water, and people came out more alert, attentive and inspired and less nervous, the brain's networks for attention and self-control working more closely together." },
      { en: "87 adults with mild to moderate depression, split by lot: half swam outdoors eight times, in water of 13 to 22 °C. Their depression score fell from 11 to 6.4 and their anxiety almost halved; for the others it barely moved. Eight weeks on, the swimmers were still ahead." },
      { en: "A woman of 24, depressed since she was 17; two antidepressants had not helped. She began to swim in cold open water every week. Her mood lifted after every swim, the depression eased, she took less medication and then none. A year later she was still off it." },
      { en: "Three weeks of Wim Hof breathing and cold showers: women with high stress had about a quarter less depression, anxiety and stress, and brooded less after hard days. Adults with depression who were helped to eat real food went into remission four times as often, 32 against 8 percent. And across 218 trials, walking, running and lifting eased depression most, the harder the better." },
      { en: "And then the summit of Śnieżka at minus ten, after the climb. Older people who went looking for awe on weekly walks felt more joy and less distress in daily life. Up there, yesterday weighs less, and what is left is thanks for being alive." },
      { en: "On medication? You stop it with your doctor, never alone." },
    ],
    sources: [S.wim, S.sramek, S.yankouskaya, S.outside, S.swimCase, S.women, S.jacka, S.noetel, S.sturm],
  },
  stress: {
    question: { en: "Stressed?" },
    eyebrow: { en: "Breath · cold" },
    paragraphs: [
      { en: "Breath is the one part of the stress response you can steer. Across a dozen trials, breathwork lowered stress." },
      { en: "For 29 days, healthy adults did the Wim Hof Method or mindfulness meditation. After each day's practice the method gave more energy, clarity and calm under stress, and its effect grew day by day." },
      { en: "Breath and cold together clearly lowered stress in a randomised trial; each on its own did not do much. The parts work as a whole, and that whole is what you learn in the house." },
    ],
    sources: [S.fincham, S.meditation, S.stressTrial],
  },
  ill: {
    question: { en: "Always ill?" },
    eyebrow: { en: "Cold · breath" },
    paragraphs: [
      { en: "3,018 people ended their hot shower with 30 to 90 seconds of cold, every day for a month: 29 percent fewer days off sick. They fell ill as often; they carried on better." },
      { en: "Men trained in the Wim Hof Method were given a bacterial toxin that normally brings flu-like symptoms. They made more adrenaline, held back inflammation, and had fewer symptoms than men who had not trained." },
      { en: "The breathing and the cold, learned where Wim lived, to take home." },
    ],
    sources: [S.buijze, S.kox],
  },
  baby: {
    question: { en: "Trying for a baby?" },
    eyebrow: { en: "Food · the two of you" },
    paragraphs: [
      { en: "Since 1973, men's sperm counts worldwide have fallen by more than half, and the fall is speeding up." },
      { en: "Three weeks of mostly ultra-processed food, on the same calories: FSH, the hormone that drives the making of sperm, went down, and sperm moved less." },
      { en: "Men who eat fish, vegetables and fruit have better sperm; processed meat, sweets and sugary drinks point the other way. And among 17,544 women, those who ate less trans fat and sugar and more protein from plants had a third of the risk of infertility from ovulation problems." },
      { en: "Three days for the two of you: real food, the mountain, no screens. One thing first: if you might be pregnant, the breathing and the cold are not for you." },
    ],
    sources: [S.levine, S.preston, S.salas, S.chavarro],
  },
  dating: {
    question: { en: "Dating?" },
    eyebrow: { en: "Strength · presence" },
    paragraphs: [
      { en: "Women rated photos of men's bodies: how strong a body looked explained more than 70 percent of how attractive they found it. Height and leanness added most of the rest." },
      { en: "Strength is built: by moving, by real food, by sleep that keeps testosterone up." },
      { en: "And presence is built too: a cold morning, a mountain, a body that has done something hard. Come and see how it feels to stand in it." },
    ],
    sources: [S.sell, S.leproult],
  },
};

/** a text in the reader's language, English until it is translated */
export const say = (t: Text, locale: Locale) => t[locale] ?? t.en;

/** the preview switch: off on wimhofcenter.com until Paul approves */
export const symptomShown = () => process.env.WHC_SYMPTOMS === "1";
