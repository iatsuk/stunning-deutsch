import assert from "node:assert/strict";
import test from "node:test";
import { parseChoice, resolveTheme } from "../src/story/theme.ts";

// Тема страницы курса (src/story/theme.ts): выбор игрока, а при «как в системе» — тема системы.

test("the player's choice wins, and the system decides only when asked to", () => {
  assert.equal(resolveTheme("light", true), "light");
  assert.equal(resolveTheme("dark", false), "dark");
  assert.equal(resolveTheme("system", true), "dark");
  assert.equal(resolveTheme("system", false), "light");
});

test("an empty or unknown stored choice falls back to the dark theme", () => {
  assert.equal(parseChoice(null), "dark");
  assert.equal(parseChoice("sepia"), "dark");
  assert.equal(parseChoice("light"), "light");
  assert.equal(parseChoice("system"), "system");
});
