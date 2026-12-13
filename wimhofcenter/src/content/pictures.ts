import type { Cell } from "@/components/honeycomb";
import type { Locale, Translated } from "@/i18n/locales";
import { housePhotos, houseWords, type HousePhoto } from "./house";

/**
 * Paul's pictures of Wim: two of his own, three photographed from the prints on the walls of the
 * house. Like the house pictures: no words with them, only a name for those who cannot see it; the
 * hex shows the small one, it opens large as a hexagon. Turned upright and without their metadata.
 */
const wimShot = (key: string, focus?: string): HousePhoto => ({ key, src: `/media/wim/${key}.jpg`, hex: `/media/wim/${key}-hex.jpg`, focus });
export const wimShots: HousePhoto[] = [
  wimShot("summit", "65% 50%"), // up the mountain, bare-chested, frost in the beard
  wimShot("lotus", "50% 90%"), // sitting on the ice
  wimShot("block", "50% 30%"), // in a block of ice, the print behind cracked glass
  wimShot("pose", "50% 20%"), // in the snow, black and white
  wimShot("frost", "50% 35%"), // the face up close, frost on the beard
];

const wimPicture: Translated = {
  en: "A picture of Wim Hof",
  de: "Ein Bild von Wim Hof",
  es: "Una foto de Wim Hof",
  fr: "Une photo de Wim Hof",
  nl: "Een foto van Wim Hof",
  pl: "Zdjęcie Wima Hofa",
  ar: "صورة ويم هوف",
  ru: "Фотография Вима Хофа",
};

/** A picture hex by its name, from the house or of Wim; none if there is no such picture. */
export function picture(key: string, locale: Locale): Cell[] {
  const house = housePhotos.find((p) => p.key === key);
  const wim = house ? null : wimShots.find((p) => p.key === key);
  const p = house ?? wim;
  if (!p) return [];
  return [{ key: `photo-${p.key}`, image: p.hex, full: p.src, focus: p.focus, label: (house ? houseWords.picture : wimPicture)[locale] }];
}
