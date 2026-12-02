import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import test from "node:test";
import { restAfter, restSpeech } from "../src/story/rest.ts";
import { flatNodes } from "../src/story/scene.ts";
import { sceneChapters } from "../src/story/scenes/index.ts";
import { RESTS } from "../src/story/scenes/rests.ts";

// Передышки между сценами: стоят посреди главы, герои говорят своими голосами, всё звучит и переведено.
const words = JSON.parse(readFileSync(new URL("../src/generated/a1-words.json", import.meta.url), "utf8"));
const audio = JSON.parse(readFileSync(new URL("../src/generated/story-audio.json", import.meta.url), "utf8"));
const picture = (file) => existsSync(new URL(`../public/story-img/${file}`, import.meta.url));
const voices = new Map();
for (const chapter of sceneChapters)
  for (const beat of chapter.beats)
    if (beat.challenge.kind === "play")
      for (const n of flatNodes(beat.challenge.nodes)) if (n.t === "say" && !voices.has(n.who)) voices.set(n.who, n.voice);

test("a rest stands inside a chapter, after a scene that is neither first nor last, one per gap", () => {
  for (const chapter of sceneChapters)
    assert.ok(RESTS.some((r) => chapter.beats.some((b) => b.id === r.after)), `${chapter.id}: нет передышки`);
  assert.equal(new Set(RESTS.map((r) => r.after)).size, RESTS.length);
  for (const rest of RESTS) {
    const chapter = sceneChapters.find((c) => c.beats.some((b) => b.id === rest.after));
    assert.ok(chapter, `${rest.after}: нет такой сцены`);
    const i = chapter.beats.findIndex((b) => b.id === rest.after);
    assert.ok(i > 0 && i < chapter.beats.length - 1, `${rest.after}: не посередине главы`);
    assert.equal(restAfter(rest.after), rest);
    assert.ok(rest.title && rest.intro.length <= 140, `${rest.after}: заголовок или вступление`);
  }
});

test("speakers keep their scene voices, and every line has a translation and a recording", () => {
  // Без голоса — только записка героя, который в это время молчит: её не озвучивают.
  for (const rest of RESTS)
    for (const line of restSpeech(rest)) {
      assert.ok(line.ru, `${rest.after}: нет перевода у «${line.de}»`);
      if (!line.voice) continue;
      if (voices.has(line.who)) assert.equal(line.voice, voices.get(line.who), `${rest.after} ${line.who}: голос не как в сценах`);
      assert.ok(audio[`${line.voice}|${line.de}`], `${rest.after}: нет записи «${line.de}»`);
    }
});

test("pictures exist, and walk tags are dictionary words with recordings inside the picture", () => {
  for (const rest of RESTS) {
    const files = rest.kind === "comic" ? rest.panels.map((p) => p.picture) : [rest.picture];
    for (const file of files) assert.ok(picture(file), `${rest.after}: нет картинки ${file}`);
    if (rest.kind !== "walk") continue;
    for (const spot of rest.spots) {
      assert.ok(words[spot.de]?.audio, `${rest.after}: ${spot.de} не из словаря`);
      assert.ok(spot.x > 0 && spot.x < 100 && spot.y > 0 && spot.y < 100, `${rest.after}: ${spot.de} вне картинки`);
    }
  }
});
