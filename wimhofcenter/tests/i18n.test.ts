import { test } from "node:test";
import assert from "node:assert/strict";
import { fill, MESSAGES } from "../src/i18n/index.ts";
import { LOCALES, PLURAL_FORMS } from "../src/i18n/locales.ts";

test("a count takes the plural form of its language", () => {
  const places = (locale: (typeof LOCALES)[number], n: number) => fill(MESSAGES[locale].weekends.places, { n }, locale);
  assert.equal(places("en", 17), "17 places");
  assert.equal(places("pl", 1), "1 miejsce");
  assert.equal(places("pl", 3), "3 miejsca");
  assert.equal(places("pl", 17), "17 miejsc");
  assert.equal(places("pl", 22), "22 miejsca");
  assert.equal(places("ru", 1), "1 место");
  assert.equal(places("ru", 3), "3 места");
  assert.equal(places("ru", 17), "17 мест");
  assert.equal(places("ru", 21), "21 место");
  assert.equal(places("ar", 1), "مكان واحد");
  assert.equal(places("ar", 2), "مكانان");
  assert.equal(places("ar", 5), "5 أماكن");
  assert.equal(places("ar", 17), "17 مكانًا");
  assert.equal(places("ar", 100), "100 مكان");
  assert.equal(fill(MESSAGES.pl.weekends.eyebrow, { places: 17 }, "pl"), "Tylko 17 miejsc na weekend");
  assert.equal(fill(MESSAGES.ru.home.science, { n: 23 }, "ru"), "23 исследования");
  assert.equal(fill(MESSAGES.ar.home.science, { n: 23 }, "ar"), "23 دراسة");
});

test("the places a weekend follow the beds in every language, in the right grammatical form", () => {
  const group = (locale: (typeof LOCALES)[number], places: number) => fill(MESSAGES[locale].home.group, { places }, locale);
  assert.equal(group("en", 12), "12 places");
  assert.equal(group("pl", 12), "12 miejsc");
  assert.equal(group("pl", 22), "22 miejsca");
  assert.equal(group("ru", 21), "21 место");
  assert.equal(group("ru", 12), "12 мест");
  assert.equal(group("ar", 12), "12 مكانًا");
  assert.equal(group("ar", 9), "9 أماكن");
  assert.ok(fill(MESSAGES.pl.description, { places: 12 }, "pl").endsWith("niedzieli, 12 miejsc."));
  assert.ok(fill(MESSAGES.ru.apply.step3Text, { places: 21 }, "ru").startsWith("Когда на выходные записался 21 участник,"));
  assert.ok(fill(MESSAGES.ar.weekends.metaDescription, { places: 12 }, "ar").includes("12 مكانًا فقط"));
  for (const locale of LOCALES) {
    for (const text of [MESSAGES[locale].description, MESSAGES[locale].home.group, MESSAGES[locale].weekends.metaDescription, MESSAGES[locale].apply.step3Text]) {
      const out = fill(text, { places: 12 }, locale);
      assert.ok(out.includes("12") && !out.includes("|") && !out.includes("{"), `${locale}: ${out}`);
    }
  }
});

test("every message with plural forms has one form for each of its language's forms, and keeps its placeholders", () => {
  for (const locale of LOCALES) {
    const walk = (value: unknown, path: string, en: unknown) => {
      if (typeof value === "string") {
        if (value.includes("|")) assert.equal(value.split("|").length, PLURAL_FORMS[locale].length, `${locale} ${path}`);
        const names = (s: string) => [...new Set(s.match(/\{\w+\}/g) ?? [])].sort().join();
        if (typeof en === "string" && !value.includes("|")) assert.equal(names(value), names(en), `${locale} ${path}: placeholders`);
        return;
      }
      if (value && typeof value === "object")
        for (const [k, v] of Object.entries(value)) walk(v, `${path}.${k}`, (en as Record<string, unknown> | undefined)?.[k]);
    };
    walk(MESSAGES[locale], locale, MESSAGES.en);
  }
});

test("every open language has its own words for every English message", async () => {
  const { en } = await import("../src/i18n/messages/en.ts");
  const own: Record<string, unknown> = {
    de: (await import("../src/i18n/messages/de.ts")).de,
    es: (await import("../src/i18n/messages/es.ts")).es,
    fr: (await import("../src/i18n/messages/fr.ts")).fr,
    nl: (await import("../src/i18n/messages/nl.ts")).nl,
    pl: (await import("../src/i18n/messages/pl.ts")).pl,
    ar: (await import("../src/i18n/messages/ar.ts")).ar,
    ru: (await import("../src/i18n/messages/ru.ts")).ru,
  };
  const { LIVE_LOCALES } = await import("../src/i18n/locales.ts");
  for (const locale of LIVE_LOCALES.filter((l) => l !== "en")) {
    const missing: string[] = [];
    const walk = (base: unknown, mine: unknown, path: string) => {
      if (typeof base === "string") {
        if (typeof mine !== "string" || !mine.trim()) missing.push(path);
        return;
      }
      if (base && typeof base === "object") for (const k of Object.keys(base)) walk((base as Record<string, unknown>)[k], (mine as Record<string, unknown> | undefined)?.[k], `${path}.${k}`);
    };
    walk(en, own[locale], locale);
    assert.deepEqual(missing, [], `${locale} misses ${missing.length}`);
  }
});

test("a message from the server reads in the visitor's language, numbers and all", async () => {
  const { say } = await import("../src/i18n/say.ts");
  assert.equal(say("Please accept the liability waiver.", MESSAGES.de.said), "Bitte akzeptiere den Haftungsverzicht.");
  assert.equal(say("Your message can be 2000 characters at most.", MESSAGES.de.said), "Deine Nachricht darf höchstens 2000 Zeichen lang sein.");
  assert.equal(say("A sentence the dictionary does not know.", MESSAGES.de.said), "A sentence the dictionary does not know.");
  assert.equal(say("Please accept the liability waiver.", undefined), "Please accept the liability waiver.");
});

test("no dash in any text, in any language, but for the days of a weekend and a journal's own name", async () => {
  const { readdir, readFile } = await import("node:fs/promises");
  const found: string[] = [];
  for (const dir of ["src/content", "src/i18n", "src/i18n/messages"]) {
    for (const file of (await readdir(dir)).filter((f) => f.endsWith(".ts"))) {
      (await readFile(`${dir}/${file}`, "utf8")).split("\n").forEach((line, i) => {
        if (!/[\u2013\u2014]/.test(line) || /^\s*(\/\/|\*|\/\*)/.test(line)) return;
        if (!/^\s*days: "|Immunity \u2013 Integrative/.test(line)) found.push(`${dir}/${file}:${i + 1} ${line.trim().slice(0, 90)}`);
      });
    }
  }
  assert.deepEqual(found, []);
});
