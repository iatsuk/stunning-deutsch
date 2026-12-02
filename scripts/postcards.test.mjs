import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import test from "node:test";
import { phrases } from "../src/story/data.ts";
import { audioKey, spoken } from "../src/story/logic.ts";
import { cardHeight, wrapLines } from "../src/story/postcardImage.ts";
import { deskCards, openPostcards, POSTCARDS, postcardPictures } from "../src/story/postcards.ts";
import { sceneChapters } from "../src/story/scenes/index.ts";

// Открытки о Германии: награда за главу, их немецкое слово можно послушать, а полученные лежат на столе.
const words = JSON.parse(readFileSync(new URL("../src/generated/a1-words.json", import.meta.url), "utf8"));
const recordings = JSON.parse(readFileSync(new URL("../src/generated/story-audio.json", import.meta.url), "utf8"));
const recorded = (de) => {
  if (words[de]) return Boolean(words[de].audio);
  const p = Object.values(phrases).find((x) => x.de === de);
  return Boolean(p && recordings[audioKey(spoken(p))]);
};

test("every postcard has its own id, a recorded word and a chapter that mentions it", () => {
  assert.equal(new Set(POSTCARDS.map((c) => c.id)).size, POSTCARDS.length);
  for (const card of POSTCARDS) {
    assert.ok(recorded(card.de), `${card.id}: у слова ${card.de} нет записи`);
    const chapter = sceneChapters[card.chapter - 1];
    assert.ok(chapter, `${card.id}: нет главы ${card.chapter}`);
    const word = card.de.replace(/^(der|die|das) /, "").replace(/[!?.]$/, "");
    const text = JSON.stringify(chapter);
    assert.ok(text.includes(word) || text.includes(card.title), `${card.id}: глава ${card.chapter} не упоминает ${word}`);
  }
});

test("every chapter brings a postcard, all of them once the chapter is finished, in story order", () => {
  assert.deepEqual(openPostcards([]), []);
  for (let n = 1; n <= sceneChapters.length; n++) assert.ok(openPostcards([n]).length > 0, `глава ${n} без открытки`);
  const opened = openPostcards([6, 1]).map((c) => c.id);
  assert.deepEqual(opened, ["moin", "kieler-woche", "fischbroetchen", "halb", "feierabend", "sonntag"]);
});

test("every postcard keeps its own place on the desk, and the last finished chapter lies in colour", () => {
  const all = deskCards(sceneChapters.map((_, i) => i + 1));
  assert.equal(all.length, POSTCARDS.length);
  for (const { card, place } of all) {
    assert.ok(place, `${card.id}: нет места на столе`);
    assert.ok(place.x >= 0 && place.x <= 1 && place.y >= -0.1 && place.y <= 1.1 && Math.abs(place.turn) <= 10, card.id);
  }
  const placeOf = (finished, id) => deskCards(finished).find((c) => c.card.id === id).place;
  assert.deepEqual(placeOf([5], "pfand"), placeOf([3, 5], "pfand"));
  const fresh = deskCards([1, 2]).filter((c) => c.fresh).map((c) => c.card.id);
  assert.deepEqual(fresh, ["sie", "handy"]);
});

test("every postcard has its picture, a thumbnail and a description", () => {
  for (const card of POSTCARDS) {
    const { full, thumb } = postcardPictures(card.id);
    for (const file of [full, thumb]) assert.ok(existsSync(new URL(`../public/${file}`, import.meta.url)), file);
    assert.ok(card.alt.length > 20, `${card.id}: нет описания картинки`);
  }
});

test("the saved card wraps its note by width, keeps words whole and grows with the text", () => {
  const measure = (s) => s.length;
  const lines = wrapLines("eins zwei drei vier fünf", 10, measure);
  assert.deepEqual(lines, ["eins zwei", "drei vier", "fünf"]);
  assert.ok(lines.every((l) => measure(l) <= 10));
  assert.deepEqual(wrapLines("Donaudampfschiff ab", 5, measure), ["Donaudampfschiff", "ab"]);
  assert.ok(cardHeight(6) > cardHeight(3));
});

