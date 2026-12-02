import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import test from "node:test";
import { deskCards, deskItems, justFinished } from "../src/story/desk.ts";
import { POSTCARDS } from "../src/story/postcards.ts";

// Стол за блокнотом: открытки пройденных глав на своих местах, вещи из истории поверх старых открыток.
const all = POSTCARDS.map((c) => c.chapter).filter((n, i, a) => a.indexOf(n) === i);

test("every postcard keeps its own place, and only the chapter just finished lies in colour", () => {
  const cards = deskCards(all);
  assert.equal(cards.length, POSTCARDS.length);
  for (const { card, place } of cards) {
    assert.ok(place, `${card.id}: нет места на столе`);
    assert.ok(place.x >= 0 && place.x <= 1 && place.y >= -0.1 && place.y <= 1.1 && Math.abs(place.turn) <= 10, card.id);
  }
  const placeOf = (finished, id) => deskCards(finished).find((c) => c.card.id === id).place;
  assert.deepEqual(placeOf([5], "tuete"), placeOf([3, 5], "tuete"));
  assert.deepEqual(deskCards([1, 2]).filter((c) => c.fresh), []);
  assert.deepEqual(deskCards([1, 2, 5], 2).filter((c) => c.fresh).map((c) => c.card.id), ["sie", "handy"]);
});

test("a chapter lights up only when one action finished it alone", () => {
  assert.equal(justFinished([1, 2], [1, 2, 3]), 3);
  assert.equal(justFinished([1, 2], [1, 2, 5]), 5);
  assert.equal(justFinished([1, 2], [1, 2]), undefined);
  assert.equal(justFinished([1, 2, 3], [1, 2]), undefined);
  assert.equal(justFinished([], [1, 2, 3]), undefined);
});

test("things come after their chapter and only onto a postcard already on the desk", () => {
  const items = deskItems(all);
  assert.ok(items.length >= 1 && items.length <= 3, `${items.length}`);
  for (const item of items) {
    assert.ok(existsSync(new URL(`../public/story-img/desk/${item.id}.webp`, import.meta.url)), item.id);
    const card = POSTCARDS.find((c) => c.id === item.on);
    assert.ok(card, `${item.id}: нет открытки ${item.on}`);
    assert.equal(deskItems(all.filter((n) => n !== item.chapter)).some((i) => i.id === item.id), false);
    assert.equal(deskItems(all.filter((n) => n !== card.chapter)).some((i) => i.id === item.id), false);
  }
  assert.deepEqual(deskItems([]), []);
});
