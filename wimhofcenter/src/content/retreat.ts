import type { Translated } from "@/i18n/locales";

/**
 * What every weekend retreat holds, and for whom (Paul, 15 Dec 2026): food is in the price, with
 * homemade kefir made with his QEFYR method and pure homemade sourdough bread; the climb up Śnieżka;
 * the magic waterfall. Retreats for men only and mixed ones; women only, with a yoga teacher, is the
 * aim, so it reads as coming. {qefyr} is the word QEFYR, linked to qefyr.com.
 */
export const QEFYR_URL = "https://qefyr.com/";

export type RetreatRow = { key: string; title: Translated; text: Translated; href?: string };

export const retreatIncluded = {
  title: {
    en: "In every retreat",
    de: "In jedem Retreat",
    es: "En cada retiro",
    fr: "Dans chaque retraite",
    nl: "In elke retreat",
    pl: "Na każdym retreacie",
    ar: "في كل خلوة",
    ru: "В каждом ретрите",
  } as Translated,
  rows: [
    {
      key: "food",
      title: {
        en: "Food included",
        de: "Essen inklusive",
        es: "Comida incluida",
        fr: "Repas compris",
        nl: "Eten inbegrepen",
        pl: "Jedzenie w cenie",
        ar: "الطعام مشمول",
        ru: "Питание включено",
      },
      text: {
        en: "Homemade kefir, made with the {qefyr} method, and pure homemade sourdough bread.",
        de: "Selbstgemachter Kefir nach der {qefyr}-Methode und reines, selbstgebackenes Sauerteigbrot.",
        es: "Kéfir casero, hecho con el método {qefyr}, y pan de masa madre puro, hecho en casa.",
        fr: "Du kéfir maison, fait selon la méthode {qefyr}, et du pain au levain pur, fait maison.",
        nl: "Zelfgemaakte kefir volgens de {qefyr}-methode en puur, zelfgebakken zuurdesembrood.",
        pl: "Domowy kefir według metody {qefyr} i czysty, domowy chleb na zakwasie.",
        ar: "كفير منزلي الصنع بطريقة {qefyr}، وخبز العجين المخمّر النقي المخبوز في البيت.",
        ru: "Домашний кефир по методу {qefyr} и чистый домашний хлеб на закваске.",
      },
    },
    {
      key: "summit",
      title: {
        en: "The climb",
        de: "Der Aufstieg",
        es: "La subida",
        fr: "L'ascension",
        nl: "De klim",
        pl: "Wejście",
        ar: "الصعود",
        ru: "Восхождение",
      },
      text: {
        en: "Up Śnieżka, 1,603 metres: the highest mountain of the Karkonosze.",
        de: "Auf die Schneekoppe, 1.603 Meter: der höchste Berg des Riesengebirges.",
        es: "Al Śnieżka, 1.603 metros: la montaña más alta de los Karkonosze.",
        fr: "Sur le Śnieżka, 1 603 mètres : la plus haute montagne des Karkonosze.",
        nl: "De Śnieżka op, 1.603 meter: de hoogste berg van het Reuzengebergte.",
        pl: "Na Śnieżkę, 1603 metry: najwyższą górę Karkonoszy.",
        ar: "إلى قمة سنيجكا، 1603 أمتار: أعلى جبال كاركونوشه.",
        ru: "На Снежку, 1603 метра: самую высокую гору Карконоше.",
      },
    },
    {
      key: "waterfall",
      href: "/waterfall",
      title: {
        en: "The magic waterfall",
        de: "Der magische Wasserfall",
        es: "La cascada mágica",
        fr: "La cascade magique",
        nl: "De magische waterval",
        pl: "Magiczny wodospad",
        ar: "الشلال السحري",
        ru: "Волшебный водопад",
      },
      text: {
        en: "Into its ice-cold water, step by step, with the instructors of the house.",
        de: "Hinein ins eiskalte Wasser, Schritt für Schritt, mit den Instruktoren des Hauses.",
        es: "A su agua helada, paso a paso, con los instructores de la casa.",
        fr: "Dans son eau glacée, pas à pas, avec les instructeurs de la maison.",
        nl: "Het ijskoude water in, stap voor stap, met de instructeurs van het huis.",
        pl: "Do lodowatej wody, krok po kroku, z instruktorami domu.",
        ar: "إلى مائه البارد كالجليد، خطوة بخطوة، مع مدرّبي البيت.",
        ru: "В ледяную воду, шаг за шагом, с инструкторами дома.",
      },
    },
  ] as RetreatRow[],
  whoTitle: {
    en: "Who it is for",
    de: "Für wen",
    es: "Para quién",
    fr: "Pour qui",
    nl: "Voor wie",
    pl: "Dla kogo",
    ar: "لمن",
    ru: "Для кого",
  } as Translated,
  who: [
    {
      key: "men",
      href: "/men",
      title: {
        en: "Men only",
        de: "Nur für Männer",
        es: "Solo hombres",
        fr: "Entre hommes",
        nl: "Alleen mannen",
        pl: "Tylko dla mężczyzn",
        ar: "للرجال فقط",
        ru: "Только для мужчин",
      },
      text: {
        en: "From boy to man.",
        de: "Vom Jungen zum Mann.",
        es: "De niño a hombre.",
        fr: "De garçon à homme.",
        nl: "Van jongen tot man.",
        pl: "Z chłopca w mężczyznę.",
        ar: "من صبي إلى رجل.",
        ru: "Из мальчика в мужчину.",
      },
    },
    {
      key: "mixed",
      title: {
        en: "Mixed",
        de: "Gemischt",
        es: "Mixtos",
        fr: "Mixtes",
        nl: "Gemengd",
        pl: "Mieszane",
        ar: "مختلطة",
        ru: "Смешанные",
      },
      text: {
        en: "Men and women together.",
        de: "Männer und Frauen zusammen.",
        es: "Hombres y mujeres juntos.",
        fr: "Hommes et femmes ensemble.",
        nl: "Mannen en vrouwen samen.",
        pl: "Mężczyźni i kobiety razem.",
        ar: "رجال ونساء معًا.",
        ru: "Мужчины и женщины вместе.",
      },
    },
    {
      key: "women",
      title: {
        en: "Women only",
        de: "Nur für Frauen",
        es: "Solo mujeres",
        fr: "Entre femmes",
        nl: "Alleen vrouwen",
        pl: "Tylko dla kobiet",
        ar: "للنساء فقط",
        ru: "Только для женщин",
      },
      text: {
        en: "Coming soon, with a yoga teacher.",
        de: "Bald, mit einer Yoga-Lehrerin.",
        es: "Muy pronto, con una profesora de yoga.",
        fr: "Bientôt, avec une professeure de yoga.",
        nl: "Binnenkort, met een yogadocente.",
        pl: "Wkrótce, z nauczycielką jogi.",
        ar: "قريبًا، مع معلّمة يوغا.",
        ru: "Скоро, с преподавательницей йоги.",
      },
    },
  ] as RetreatRow[],
};
