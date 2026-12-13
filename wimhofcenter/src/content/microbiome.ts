/**
 * The fourth pillar: the microbiome. The method is a honeycomb, so it can grow: breath, cold and
 * commitment are its first three cells, and at the house the microbiome joins them. Paul's idea,
 * with what PURE knows (fasting, gluten, the lining that renews itself) and what the papers say.
 * Only what the sources say, in our own words: every sheet lists the papers it rests on (DOI links).
 * Findings in mice or rats say so. No promise of healing: research, not a treatment.
 * English first; translated once the site is finished.
 */
export type MicrobiomeSheet = "pillar" | "brain" | "birth" | "mood" | "day" | "lining" | "feed" | "fast" | "cold" | "stress";

type Source = { label: string; href: string };
const doi = (label: string, id: string): Source => ({ label, href: `https://doi.org/${id}` });

const S = {
  sender: doi("Sender, Fuchs & Milo, PLOS Biology 2016", "10.1371/journal.pbio.1002533"),
  furness: doi("Furness & Stebbing, Neurogastroenterology & Motility 2018: The first brain", "10.1111/nmo.13234"),
  breit: doi("Breit et al., Frontiers in Psychiatry 2018", "10.3389/fpsyt.2018.00044"),
  bravo: doi("Bravo et al., PNAS 2011", "10.1073/pnas.1102999108"),
  dominguez: doi("Dominguez-Bello et al., PNAS 2010", "10.1073/pnas.1002601107"),
  shao: doi("Shao et al., Nature 2019", "10.1038/s41586-019-1560-1"),
  yano: doi("Yano et al., Cell 2015", "10.1016/j.cell.2015.02.047"),
  valles: doi("Valles-Colomer et al., Nature Microbiology 2019", "10.1038/s41564-018-0337-x"),
  kelly: doi("Kelly et al., Journal of Psychiatric Research 2016", "10.1016/j.jpsychires.2016.07.019"),
  jacka: doi("Jacka et al., BMC Medicine 2017 (SMILES)", "10.1186/s12916-017-0791-y"),
  david: doi("David et al., Nature 2014", "10.1038/nature12820"),
  darwich: doi("Darwich et al., Drug Metabolism and Disposition 2014", "10.1124/dmd.114.058404"),
  palleja: doi("Palleja et al., Nature Microbiology 2018", "10.1038/s41564-018-0257-9"),
  mcdonald: doi("McDonald et al., mSystems 2018 (American Gut)", "10.1128/mSystems.00031-18"),
  wastyk: doi("Wastyk et al., Cell 2021", "10.1016/j.cell.2021.06.019"),
  hollon: doi("Hollon et al., Nutrients 2015", "10.3390/nu7031565"),
  maifeld: doi("Maifeld et al., Nature Communications 2021", "10.1038/s41467-021-22097-0"),
  chevalier: doi("Chevalier et al., Cell 2015", "10.1016/j.cell.2015.11.004"),
  sudo: doi("Sudo et al., Journal of Physiology 2004", "10.1113/jphysiol.2004.063388"),
};

export const microbiomeText: Record<MicrobiomeSheet, { eyebrow: string; title: string; long?: boolean; paragraphs: string[]; sources: Source[] }> = {
  pillar: {
    eyebrow: "The fourth pillar",
    title: "Microbiome",
    paragraphs: [
      "The method is built like a honeycomb: cell by cell, it can grow. Breath, cold and commitment are its first three pillars. At the house a fourth joins them: the microbiome, the life in your gut.",
      "Some 38 trillion bacteria live in you, most of them in the colon: about as many as the cells of your own body.",
      "What you eat feeds them, and they answer: in your gut, in your blood, in your mood. Of all four pillars, this is the one you feed three times a day.",
    ],
    sources: [S.sender],
  },
  brain: {
    eyebrow: "Older than the brain",
    title: "The first brain",
    paragraphs: [
      "Between 100 and 500 million nerve cells sit in the wall of your gut, from the gullet to the end. They work on their own, which is why the gut is often called the second brain.",
      "It is really the first. A nervous system around the gut is found in every animal studied, even in the hydra, which has no brain at all. It came first; the brain came later. Researchers call it the first brain.",
      "Gut and brain talk all day through the vagus nerve. In mice, a gut bacterium lowered stress hormones and anxious behaviour, and did nothing once the vagus nerve was cut.",
    ],
    sources: [S.furness, S.breit, S.bravo],
  },
  birth: {
    eyebrow: "From the first day",
    title: "The mother's gift",
    paragraphs: [
      "A baby is born without bacteria of its own. On the way through the birth canal it takes on its mother's: babies born this way carry bacteria like those of their mother's vagina.",
      "Babies born by caesarean section start with others, from skin and from the hospital. In 596 babies born in British hospitals, the mother's gut bacteria passed on less often, and hospital germs settled more often. The difference was still there months later.",
      "Then comes what the mother gives her child: in babies who were not breastfed in their first month, the same pattern showed, to a lesser degree.",
    ],
    sources: [S.dominguez, S.shao],
  },
  mood: {
    eyebrow: "How you feel",
    title: "Gut and mood",
    paragraphs: [
      "More than 90 percent of the body's serotonin is made in the gut, and gut bacteria help decide how much.",
      "Among 1,054 people in Belgium, two kinds of gut bacteria, Coprococcus and Dialister, were scarce in those with depression, even with antidepressants taken into account; a second group of 1,070 people bore it out. When rats were given gut bacteria from people with depression, they lost interest in pleasure and grew anxious.",
      "And in a trial with adults with depression, those helped for twelve weeks to eat better went into remission four times as often: 32 against 8 percent. Research, not a treatment: depression belongs with a doctor.",
    ],
    sources: [S.yano, S.valles, S.kelly, S.jacka],
  },
  day: {
    eyebrow: "In 24 hours",
    title: "One day",
    paragraphs: [
      "At Harvard, volunteers ate for five days only animal foods, or only plants. Their gut bacteria changed one day after the new food reached them.",
      "And they forgot just as fast: two days after the meat diet ended, the old pattern was back. One good day changes your gut. Good days, again and again, keep it changed.",
    ],
    sources: [S.david],
  },
  lining: {
    eyebrow: "Every few days",
    title: "A new lining",
    paragraphs: [
      "The inner lining of your gut renews itself all the time, from stem cells at its base. In people its cells live about three and a half days.",
      "So within a week the lining is new, built from what you gave it. The bacteria are tougher: after a strong course of antibiotics, the gut flora of healthy young men was nearly back within six weeks, yet nine common species were still missing in most of them after six months.",
    ],
    sources: [S.darwich, S.palleja],
  },
  feed: {
    eyebrow: "What feeds it",
    title: "Plants and ferments",
    paragraphs: [
      "In the American Gut project, people who ate more than 30 different plants a week had more of the bacteria that turn fibre into short-chain fatty acids, and fewer genes that resist antibiotics, than people who ate 10 or fewer.",
      "At Stanford, healthy adults ate more fermented food: yoghurt, kefir, kimchi, sauerkraut, kombucha. Week by week their gut flora grew more diverse, and 19 markers of inflammation in their blood fell.",
      "Gluten works the other way: in gut tissue in the lab, gliadin from wheat made the barrier more permeable, in people with coeliac disease and without.",
    ],
    sources: [S.mcdonald, S.wastyk, S.hollon],
  },
  fast: {
    eyebrow: "Five days",
    title: "Fasting",
    paragraphs: [
      "At the Charité in Berlin, people with high blood pressure and metabolic syndrome fasted for five days before changing their diet. Their gut flora changed, above all the bacteria that make short-chain fatty acids.",
      "Three months later their blood pressure, their need for pills and their weight were lower than in those who only changed their diet.",
    ],
    sources: [S.maifeld],
  },
  cold: {
    eyebrow: "Cold and gut",
    title: "Cold reaches the gut",
    long: true,
    paragraphs: [
      "In mice, cold changed the gut flora markedly. In Geneva this cold flora was given to mice that had none of their own: they grew more sensitive to insulin, bore the cold better and turned white fat brown, burning more energy.",
      "Mice are not people. But it shows the pillars belong to one comb: the cold reaches all the way into the gut.",
    ],
    sources: [S.chevalier],
  },
  stress: {
    eyebrow: "Breath and gut",
    title: "The stress response",
    long: true,
    paragraphs: [
      "Mice raised without gut bacteria overreact to stress: their stress hormones climb far higher. Give them a single kind of bacterium, Bifidobacterium infantis, and the overreaction goes.",
      "The breathing works on stress from the top down. The gut works on it from the bottom up.",
    ],
    sources: [S.sudo, S.bravo],
  },
};
