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
  wimShot("stance", "50% 72%"), // at the house in falling snow, by the carved figure
  wimShot("paper", "62% 30%"), // the newspaper page of 2011 (the run in the Namib), framed on the wall of the house
];

/**
 * Paul's short film of Wim in the snow by the carved figure at the house: in its hex it plays slowed
 * down, forwards and back, without end and without sound; the first frame stands in until it plays,
 * and for those who ask for less motion. Opened large, the film plays large. Without its metadata.
 */
const films: (HousePhoto & { video: string })[] = [
  { key: "splits", src: "/media/video/splits.jpg", hex: "/media/video/splits.jpg", video: "/media/video/splits.mp4", focus: "50% 50%" },
];

const wimFilm: Translated = {
  en: "A film of Wim Hof in the snow",
  de: "Ein Film von Wim Hof im Schnee",
  es: "Un vídeo de Wim Hof en la nieve",
  fr: "Une vidéo de Wim Hof dans la neige",
  nl: "Een filmpje van Wim Hof in de sneeuw",
  pl: "Film z Wimem Hofem na śniegu",
  ar: "مقطع لويم هوف في الثلج",
  ru: "Видео: Вим Хоф на снегу",
};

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

/** A film hex by its name; none if there is no such film. */
export function film(key: string, locale: Locale): Cell[] {
  const f = films.find((x) => x.key === key);
  return f ? [{ key: `film-${f.key}`, image: f.hex, video: f.video, full: f.video, focus: f.focus, label: wimFilm[locale] }] : [];
}

/** A picture hex by its name, from the house or of Wim; none if there is no such picture. */
export function picture(key: string, locale: Locale): Cell[] {
  const house = housePhotos.find((p) => p.key === key);
  const wim = house ? null : wimShots.find((p) => p.key === key);
  const p = house ?? wim;
  if (!p) return [];
  return [{ key: `photo-${p.key}`, image: p.hex, full: p.src, focus: p.focus, label: (house ? houseWords.picture : wimPicture)[locale] }];
}
