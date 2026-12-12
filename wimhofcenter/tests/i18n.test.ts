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
