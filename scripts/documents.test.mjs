import assert from "node:assert/strict";
import test from "node:test";
import { documents } from "../src/story/documents.ts";
import { sceneChapters } from "../src/story/scenes/index.ts";

// Пройденная игра в истории сцены оставляет документ, если это документ мира истории или текст,
// который игрок собрал из вариантов (src/story/documents.ts); остальные игры, а с ними формуляры и
// письма, сворачиваются в «✓».
const KEPT = ["spot", "gaps", "chat", "groupchat", "contra", "ads", "torn", "radio", "proofread", "cipher", "planner", "tree", "portrait", "room", "grid", "plan", "craft", "lift", "comic", "retell", "protocol"];

/** Все игры курса, включая ветки развилок и варианты по состоянию мира. */
function games() {
  const out = [];
  const walk = (nodes, scene) => {
    for (const n of nodes) {
      if (n.t === "game") out.push({ scene, node: n });
      if (n.t === "go") n.branches.forEach((b) => walk(b.nodes, scene));
      if (n.t === "when") [n.then, n.else ?? []].forEach((list) => walk(list, scene));
    }
  };
  for (const beat of sceneChapters.flatMap((c) => c.beats)) {
    if (beat.challenge.kind === "play") walk(beat.challenge.nodes, beat.id);
  }
  return out;
}

const text = (doc) => doc.lines.map((l) => l.parts.map((p) => p.text).join("")).join("\n");
const marks = (docs) => docs.flatMap((d) => d.lines.flatMap((l) => l.parts.filter((p) => p.mark).map((p) => p.text)));

test("documents and player texts stay readable, other games collapse", () => {
  const kinds = new Set();
  for (const { scene, node } of games()) {
    const docs = documents(node.c);
    kinds.add(node.c.kind);
    if (!KEPT.includes(node.c.kind)) {
      assert.deepEqual(docs, [], `${scene}: ${node.c.kind} сворачивается`);
      continue;
    }
    assert.ok(docs.length > 0, `${scene}: у ${node.c.kind} нет документа`);
    for (const doc of docs) {
      assert.ok(doc.lines.length > 0, `${scene}: пустой документ ${node.c.kind}`);
      for (const l of doc.lines) {
        for (const p of l.parts) assert.ok(typeof p.text === "string" && p.text.length > 0, `${scene}: пустая часть в ${node.c.kind}`);
      }
      assert.doesNotMatch(text(doc), /___|undefined/, `${scene}: незаполненное место в ${node.c.kind}`);
      assert.doesNotMatch(text(doc), / [!?.,]/, `${scene}: пробел перед знаком в ${node.c.kind}`);
    }
  }
  // Каждый вид из списка действительно встречается в курсе: иначе проверка выше его не видела.
  for (const kind of KEPT) assert.ok(kinds.has(kind), `${kind} не встречается в сценах`);
});

test("the document marks what the player found, filled in or corrected", () => {
  const all = games();
  const first = (kind, scene) => all.find((g) => g.node.c.kind === kind && (!scene || g.scene === scene)).node.c;

  const tag = documents(first("spot", "02-s1"));
  assert.deepEqual(marks(tag), ["Gästezimmer 1…", "Telefon: siehe Büro"]);
  assert.match(text(tag[0]), /Nils H\. Hamburg/);

  const note = first("gaps", "02-s4");
  const [noteDoc] = documents(note);
  assert.deepEqual(marks([noteDoc]), note.answer);
  assert.match(text(noteDoc), /^Hallo!!! Ich habe zwei Handys!!!/);

  const draft = first("proofread");
  const fixed = draft.segments.filter((s) => typeof s !== "string" && s.answer !== s.draft).map((s) => s.answer);
  assert.deepEqual(marks(documents(draft)), fixed);
});
