import { test } from "node:test";
import assert from "node:assert/strict";
import { emailSuggestion } from "../src/lib/email-typo.ts";

test("e-mail typos: the likely address is offered", () => {
  const cases: [string, string][] = [
    ["anna@gmial.com", "anna@gmail.com"],
    ["anna@gmail.con", "anna@gmail.com"],
    ["anna@gmial.con", "anna@gmail.com"],
    ["anna@gmai.com", "anna@gmail.com"],
    ["anna@gmailcom", "anna@gmail.com"],
    ["Anna.Berg@GMAIL.CMO", "Anna.Berg@gmail.com"],
    ["lena@hotmial.com", "lena@hotmail.com"],
    ["lena@outlok.com", "lena@outlook.com"],
    ["lena@icoud.com", "lena@icloud.com"],
    ["lena@iclod.com", "lena@icloud.com"],
    ["lena@yaho.com", "lena@yahoo.com"],
    ["lena@googlemial.com", "lena@googlemail.com"],
    ["lena@t-onlin.de", "lena@t-online.de"],
    ["lena@interia.lp", "lena@interia.pl"],
    ["lena@protonmail.con", "lena@protonmail.com"],
    ["max@gmx.de.", "max@gmx.de"],
  ];
  for (const [typed, meant] of cases) assert.equal(emailSuggestion(typed), meant, typed);
});

test("e-mail typos: a right address, or one of its own, is left alone", () => {
  for (const ok of [
    "anna@gmail.com", "anna@icloud.com", "anna@me.com", "anna@gmx.at", "anna@web.de", "anna@wp.pl", "anna@email.com",
    "anna@ymail.com", "paul@brinkmannpaul.com", "orders@wimhofcenter.com", "anna@uni-wroclaw.pl", "a@b.co", "anna", "anna@",
    "@gmail.com", "anna@mail.com", "anna@outlook.de", "anna@proton.me",
  ]) {
    assert.equal(emailSuggestion(ok), null, ok);
  }
});
