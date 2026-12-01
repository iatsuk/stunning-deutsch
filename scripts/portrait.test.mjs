import assert from "node:assert/strict";
import test from "node:test";
import { portraitRig } from "../src/story/portrait.ts";

// Скелет фоторобота (src/story/portrait.ts): рост по отметкам, ступни на полу, голова на шее.

const tall = portraitRig("groß");
const short = portraitRig("klein");

test("groß reaches 1,90 and klein 1,50 with both pairs of feet on the same floor", () => {
  assert.equal(tall.crown, tall.marks["1,90"]);
  assert.equal(short.crown, short.marks["1,50"]);
  assert.equal(tall.floor, short.floor);
  for (const { feet, floor } of [tall, short]) for (const foot of feet) assert.equal(foot.y, floor);
  assert.deepEqual(portraitRig(), tall);
});

test("the neck sits inside the head base at both heights", () => {
  for (const { neck, headBase } of [tall, short]) {
    assert.ok(headBase.left < neck.x && neck.x < headBase.right);
    assert.ok(headBase.top < neck.y && neck.y < headBase.bottom);
  }
});
