import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { phrases } from "../src/story/data.ts";
import { challengeWords } from "../src/story/logic.ts";
import { dueWords } from "../src/story/memory.ts";
import { SCENE_INTERVALS, sceneUnits } from "../src/story/review.ts";
import { nodeIds } from "../src/story/progress.ts";
import { flatNodes, keyOf, nodeAt, solutionEntries, worldAfter } from "../src/story/scene.ts";
import { sceneChapters } from "../src/story/scenes/index.ts";
import { fromBytes, packProgress, toBytes, unpackProgress } from "../src/story/transfer.ts";

// Перенос прогресса ссылкой (src/story/transfer.ts): всё, из чего игра выводит место, мир истории и
// повторение, возвращается тем же; набранные игроком тексты не переносятся.
const dictionary = JSON.parse(readFileSync(new URL("../src/generated/a1-words.json", import.meta.url), "utf8"));
const byDe = new Map(Object.values(phrases).map((p) => [p.de, p]));
const lookup = (de) => dictionary[de] ?? (byDe.has(de) ? { ru: byDe.get(de).ru, pl: byDe.get(de).pl } : undefined);
const scenes = sceneChapters.flatMap((c) => c.beats);
const now = { step: 40, day: 20500 };

/** Ответы сцены, как их пишет страница: выбор — текстом, игра с итогом — числом ошибок, условие — стороной. */
function played(beat, misses = 0) {
  const nodes = beat.challenge.nodes;
  return solutionEntries(nodes).map((entry, i) => {
    const key = keyOf(entry);
    const node = nodeAt(nodes, key);
    if (node.t === "reply" || node.t === "pick") return `${key}|${node.options.find((o) => o.ok).text}`;
    if (node.t === "type") return `${key}|${(node.sample ?? node.answers[0]).replace("*", "Anna")}`;
    if (node.t === "game" && node.outcome) return `${key}|${(misses + i) % 4}`;
    return entry;
  });
}

function progress(count) {
  const drafts = Object.fromEntries(scenes.slice(0, count).map((b, i) => [b.id, played(b, i)]));
  const half = scenes[count];
  if (half) drafts[half.id] = played(half).slice(0, 6);
  const units = [...new Set(scenes.slice(0, count).flatMap((b) => sceneUnits(b, lookup)))];
  const cards = Object.fromEntries(
    units.map((u, i) => [u, { box: i % 6, step: now.step - (i % 30), day: now.day - (i % 40), ...(i % 5 ? {} : { miss: i % 9 }) }]),
  );
  return { at: count, drafts, passed: scenes.slice(0, count).map((b) => b.id), cards, last: { step: now.step - 3, day: now.day - 1 }, chapters: [sceneChapters[1].id] };
}

/** Ответ на ввод возвращается без набранного текста: история покажет вместо него принятый ответ. */
const expected = (beat, entries) =>
  entries.map((e) => (nodeAt(beat.challenge.nodes, keyOf(e)).t === "type" ? keyOf(e) : e)).sort();

test("progress survives the link, except the texts the player typed", async () => {
  const p = progress(20);
  /** Первый узел пройденных сцен, который подходит под условие. */
  const find = (test) => {
    for (const beat of scenes.slice(0, 20))
      for (const entry of p.drafts[beat.id]) {
        const node = nodeAt(beat.challenge.nodes, keyOf(entry));
        if (test(node)) return { beat, key: keyOf(entry), node };
      }
  };
  const answer = (spot, value) => (p.drafts[spot.beat.id] = p.drafts[spot.beat.id].map((e) => (keyOf(e) === spot.key ? `${spot.key}|${value}` : e)));
  // Из нескольких верных вариантов выбран не первый, а условие решилось второй стороной.
  const choice = find((n) => (n.t === "pick" || n.t === "reply") && n.options.filter((o) => o.ok).length > 1);
  assert.ok(choice, "нет выбора из нескольких верных вариантов");
  answer(choice, choice.node.options.filter((o) => o.ok)[1].text);
  const side = find((n) => n.t === "when");
  assert.ok(side, "нет условия");
  answer(side, 1);
  p.cards[Object.keys(p.cards)[0]].step = now.step + 5; // после «Начать главу заново» карточка новее счёта сцен
  // Тренировка заводит карточку на любое слово игры, в котором ошиблись.
  for (const word of scenes.flatMap((b) => flatNodes(b.challenge.nodes).flatMap((n) => (n.t === "game" ? challengeWords(n.c) : []))))
    p.cards[word] ??= { box: 0, step: now.step, day: now.day, miss: 1 };
  const back = fromBytes(toBytes(p, now, lookup), lookup);
  assert.ok("progress" in back, JSON.stringify(back));
  const q = back.progress;
  assert.equal(q.at, p.at);
  assert.deepEqual(q.passed, p.passed);
  assert.deepEqual(q.chapters, p.chapters);
  assert.deepEqual(q.last, p.last);
  assert.deepEqual(Object.keys(q.drafts).sort(), Object.keys(p.drafts).sort());
  for (const beat of scenes)
    if (p.drafts[beat.id]) assert.deepEqual([...q.drafts[beat.id]].sort(), expected(beat, p.drafts[beat.id]), beat.id);
  const world = (drafts) => scenes.reduce((w, b) => worldAfter(b.challenge.nodes, drafts[b.id] ?? [], w), {});
  assert.deepEqual(world(q.drafts), world(p.drafts));
  assert.deepEqual(Object.keys(q.cards).sort(), Object.keys(p.cards).sort());
  for (const [unit, card] of Object.entries(p.cards)) {
    assert.equal(q.cards[unit].box, card.box, unit);
    assert.equal(q.cards[unit].miss, card.miss ? Math.min(card.miss, 7) : undefined, unit);
    assert.ok(q.cards[unit].step <= now.step && q.cards[unit].step >= 0, unit);
  }
  // Сроки повторения те же: и сейчас, и через неделю.
  for (const later of [0, 3, 7])
    assert.deepEqual(
      new Set(dueWords(q.cards, now.step + later, now.day + later, SCENE_INTERVALS)),
      new Set(dueWords(p.cards, now.step + later, now.day + later, SCENE_INTERVALS)),
      `через ${later} дн.`,
    );
  const code = await packProgress(p, now, lookup);
  assert.match(code, /^[A-Za-z0-9_-]+$/);
  assert.deepEqual(await unpackProgress(code, lookup), back);
});

test("a link from another course version or a damaged link is refused", async () => {
  const bytes = toBytes(progress(5), now, lookup);
  const other = bytes.slice();
  other[1] ^= 1;
  assert.deepEqual(fromBytes(other, lookup), { error: "version" });
  assert.deepEqual(fromBytes(bytes.slice(0, -3), lookup), { error: "broken" });
  assert.deepEqual(fromBytes(new Uint8Array([...bytes, 0]), lookup), { error: "broken" });
  assert.deepEqual(await unpackProgress("not-a-real-code", lookup), { error: "broken" });
});

test("the whole course fits in a short link", async () => {
  const code = await packProgress(progress(scenes.length), { ...now, step: scenes.length }, lookup);
  assert.ok(code.length < 2000, `${code.length} символов`);
});

// Ветки развилки возвращаются в том порядке, в каком их проходил игрок: по нему история сцены
// показывает ответы, а мир складывается по порядку и упирается в края часов. В главе 7 ветка
// «Слух Фрауке» сначала раздувает слух, потом сдувает: если слухи тронет и другая ветка, итог
// будет зависеть от порядка.
test("the order in which the player took the branches of a fork survives the link", () => {
  const beat = scenes.find((b) => b.id === "07-s3");
  const nodes = beat.challenge.nodes;
  const fork = [...nodeIds(nodes).keys()].find((k) => nodeAt(nodes, k).t === "go" && nodeAt(nodes, k).branches.some((b) => b.label === "Слух Фрауке"));
  const inFork = (e) => keyOf(e).startsWith(`${fork}.`);
  const branchOf = (e) => Number(keyOf(e).slice(fork.length + 1).split(".")[0]);
  const order = (entries) => [...new Set(entries.filter(inFork).map(branchOf))];
  const all = played(beat);
  const reversed = order(all).reverse();
  assert.ok(reversed.length > 1, "в развилке меньше двух веток");
  const first = all.findIndex(inFork);
  const entries = [
    ...all.slice(0, first).filter((e) => !inFork(e)),
    ...reversed.flatMap((j) => all.filter((e) => inFork(e) && branchOf(e) === j)),
    ...all.slice(first).filter((e) => !inFork(e)),
  ];
  const p = { ...progress(0), at: scenes.indexOf(beat), drafts: { [beat.id]: entries } };
  const back = fromBytes(toBytes(p, now, lookup), lookup).progress.drafts[beat.id];
  assert.deepEqual(order(back), reversed);
  for (const start of [{}, { rumours: 6 }, { rumours: 0, frauke: 2 }])
    assert.deepEqual(worldAfter(nodes, back, start), worldAfter(nodes, entries, start), JSON.stringify(start));
});
