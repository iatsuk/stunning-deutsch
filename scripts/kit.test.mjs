import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import ts from "typescript";

// Правило набора блокнота (NOTEBOOK-PLAN.md, «Сокращение классов»): кнопка или поле игры — деталь набора, кнопка
// страницы или особый предмет из списка «Не трогаю». Своего вида игра не заводит: новый вид идёт в список осознанно.

const FILES = ["games.tsx", "minigames.tsx", "ChallengeView.tsx", "SceneView.tsx", "drawings.tsx", "ReviewView.tsx", "RestView.tsx"];
const CONTROLS = new Set(["button", "input", "select", "textarea"]);

/** Детали набора, кнопки страницы и особые предметы со своим классом. */
const KIT = new Set([
  "moin-slip", "moin-zone", "moin-key", "moin-box", "moin-field", "primary", "link-button",
  "moin-gap", "moin-token", "moin-coin", "moin-stamp", "moin-card", "moin-room-spot", "moin-plan-cell", "moin-walk-spot",
]);

/** Особые предметы без своего класса: вид кнопке задаёт контейнер. */
const CONTAINERS = new Set([
  "moin-chat-replies", // варианты ответа
  "moin-bin", // шапки корзин
  "moin-reels", // диски замка
  "moin-lift", // панель лифта
  "moin-spy", // картинки «Я шпион»
  "moin-play-cells", // ячейки действий сцены
  "moin-play-menu", // развилки сцены
  "moin-play-type", // кнопки письменного ответа в сцене
  "moin-chips", // чипы
  "moin-cross-cell", // клетки кроссворда
]);

/** Классы из атрибута className: строка, шаблон или выражение — берутся все слова, похожие на класс. */
function classesOf(node) {
  const attrs = ts.isJsxElement(node) ? node.openingElement.attributes : node.attributes;
  const attr = attrs.properties.find((p) => ts.isJsxAttribute(p) && p.name.getText() === "className");
  if (!attr?.initializer) return undefined;
  return attr.initializer.getText().match(/[a-z][\w-]*/g)?.filter((c) => c.startsWith("moin") || c === "primary" || c === "link-button");
}

function controls(file) {
  const path = new URL(`../src/story/${file}`, import.meta.url);
  const source = ts.createSourceFile(file, readFileSync(path, "utf8"), ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
  const found = [];
  const visit = (node) => {
    const tag = ts.isJsxSelfClosingElement(node) ? node.tagName : ts.isJsxOpeningElement(node) ? node.tagName : undefined;
    if (tag && CONTROLS.has(tag.getText())) {
      const element = ts.isJsxOpeningElement(node) ? node.parent : node;
      let parent = element.parent;
      let around;
      while (parent && !around) {
        if (ts.isJsxElement(parent) || ts.isJsxSelfClosingElement(parent)) around = classesOf(parent);
        parent = parent.parent;
      }
      const line = source.getLineAndCharacterOfPosition(node.getStart()).line + 1;
      found.push({ tag: tag.getText(), line, own: classesOf(element), around });
    }
    ts.forEachChild(node, visit);
  };
  visit(source);
  return found;
}

test("game buttons and fields are kit parts or special items from the list", () => {
  const strays = [];
  let count = 0;
  for (const file of FILES) {
    for (const c of controls(file)) {
      count++;
      const fits = c.own?.length ? c.own.some((x) => KIT.has(x)) : (c.around ?? []).some((x) => CONTAINERS.has(x));
      if (!fits) strays.push(`${file}:${c.line} <${c.tag}> ${c.own?.join(" ") || `без класса внутри ${c.around?.join(" ") ?? "—"}`}`);
    }
  }
  assert.ok(count > 100, `${count}`);
  assert.deepEqual(strays, []);
});
