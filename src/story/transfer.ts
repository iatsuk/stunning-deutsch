import { hash } from "../lib/shuffle.ts";
import type { Cards } from "./memory.ts";
import { nodeIds } from "./progress.ts";
import { SCENE_INTERVALS, sceneUnits, type Lookup } from "./review.ts";
import { challengeWords } from "./logic.ts";
import { childrenOf, flatNodes, keyOf, nodeAt, typedOf } from "./scene.ts";
import { sceneChapters } from "./scenes/index.ts";
import { WARMUPS } from "./scenes/warmups.ts";
import type { Mark, SceneNode } from "./types.ts";

// Перенос прогресса курса в другой браузер ссылкой. Сервера у сайта нет, поэтому прогресс едет в
// самой ссылке, после «#»: эта часть адреса не уходит ни на сервер, ни в статистику. Сохранение
// весит десятки килобайт из-за полных текстов в ключах, а переносить нужно немного: пройденные
// сцены и узлы — битами по раскладке курса, выборы — номерами, карточки — коробкой и давностью.
// Биты имеют смысл только для той же версии курса, поэтому в коде есть её отпечаток. Тексты, которые
// игрок набрал сам, не переносятся: история показывает вместо них принятый ответ.

/** Что переносится: прогресс курса в том виде, в каком его держит страница (ответы по номерам узлов). */
export type Progress = {
  at: number;
  drafts: Record<string, string[]>;
  passed: string[];
  cards: Cards;
  last: Mark;
  chapters: string[];
};

export type Unpacked = { progress: Progress } | { error: "broken" | "version" | "browser" };

const FORMAT = 1;

/** Сжатие встроено в браузеры с 2023 года; в более старом перенос недоступен. */
export const canTransfer = () =>
  typeof CompressionStream === "function" && typeof DecompressionStream === "function";

/**
 * Раскладка курса, по которой читаются биты: сцены, их узлы и все единицы повторения по порядку.
 * Карточку может получить любая единица курса, а не только пройденной сцены: «Начать главу заново»
 * снимает прохождение, но оставляет карточки, раунд перед главой оценивает свои слова, а тренировка
 * заводит карточку на любое слово игры, в котором ошиблись.
 */
function course(lookup: Lookup) {
  const beats = sceneChapters.flatMap((c) => c.beats);
  const layouts = beats.map((b) => [...(b.challenge.kind === "play" ? nodeIds(b.challenge.nodes) : new Map<string, string>())]);
  const warmupWords = Object.values(WARMUPS).flatMap((round) => round.flatMap((w) => w.words));
  const gameWords = beats.flatMap((b) =>
    b.challenge.kind === "play" ? flatNodes(b.challenge.nodes).flatMap((n) => (n.t === "game" ? challengeWords(n.c) : [])) : [],
  );
  const units = [...new Set([...beats.flatMap((b) => sceneUnits(b, lookup)), ...warmupWords, ...gameWords])];
  const stamp = hash(
    [...beats.map((b, i) => `${b.id}:${layouts[i].map(([, id]) => id).join(",")}`), ...units].join("\n"),
  );
  return { beats, layouts, units, stamp };
}

/** Ветки развилки, которые игрок начал, в порядке, в каком он их проходил. */
function visits(key: string, branches: number, entries: string[]) {
  const first = (j: number) => entries.findIndex((e) => keyOf(e).startsWith(`${key}.${j}.`));
  return [...Array(branches).keys()].filter((j) => first(j) >= 0).sort((a, b) => first(a) - first(b));
}

/**
 * Ответы сцены в порядке прохождения: по узлам, но ветки развилки — в том порядке, в каком их
 * проходил игрок, а сама развилка — после них, когда игрок из неё ушёл. По этому порядку история
 * сцены показывает ответы, а мир складывается и упирается в края часов: от порядка веток может
 * зависеть концовка.
 */
function walk(nodes: SceneNode[], done: Map<string, string>, order: Map<string, number[]>, prefix = ""): string[] {
  return nodes.flatMap((node, i) => {
    const key = `${prefix}${i}`;
    const own = done.has(key) ? [done.get(key)!] : [];
    if (node.t === "go") {
      const first = order.get(key) ?? [];
      const branches = [...first, ...node.branches.keys()].filter((j, n, all) => all.indexOf(j) === n);
      return [...branches.flatMap((j) => walk(node.branches[j].nodes, done, order, `${key}.${j}.`)), ...own];
    }
    if (node.t === "when") return [...own, ...[0, 1].flatMap((j) => walk(childrenOf(node, j) ?? [], done, order, `${key}.${j}.`))];
    return own;
  });
}

/** Срок коробки: давность больше двух сроков ничего не меняет, кроме порядка самых просроченных. */
const cap = (box: number) => SCENE_INTERVALS[Math.min(box, SCENE_INTERVALS.length - 1)];

function writer() {
  const bytes: number[] = [];
  return {
    bytes,
    byte: (n: number) => bytes.push(n & 255),
    varint(n: number) {
      let v = Math.max(0, Math.floor(n));
      while (v > 127) {
        bytes.push((v & 127) | 128);
        v = Math.floor(v / 128);
      }
      bytes.push(v);
    },
    bits(flags: boolean[]) {
      for (let i = 0; i < flags.length; i += 8) {
        let b = 0;
        for (let j = 0; j < 8 && i + j < flags.length; j++) if (flags[i + j]) b |= 1 << j;
        bytes.push(b);
      }
    },
  };
}

function reader(bytes: Uint8Array) {
  let at = 0;
  const byte = () => {
    if (at >= bytes.length) throw new Error("short");
    return bytes[at++];
  };
  return {
    byte,
    varint() {
      let n = 0;
      for (let shift = 1; ; shift *= 128) {
        const b = byte();
        n += (b & 127) * shift;
        if (b < 128) return n;
        if (shift > 2 ** 28) throw new Error("long");
      }
    },
    bits(count: number) {
      const flags: boolean[] = [];
      for (let i = 0; i < count; i += 8) {
        const b = byte();
        for (let j = 0; j < 8 && i + j < count; j++) flags.push(Boolean(b & (1 << j)));
      }
      return flags;
    },
    done: () => at === bytes.length,
  };
}

/** Прогресс в байты. now — сколько сцен пройдено и какой сегодня день: от них считается давность. */
export function toBytes(p: Progress, now: Mark, lookup: Lookup): Uint8Array {
  const { beats, layouts, units, stamp } = course(lookup);
  const w = writer();
  w.byte(FORMAT);
  for (let i = 0; i < 4; i++) w.byte(stamp >>> (8 * i));
  w.varint(now.day);
  w.varint(now.step);
  w.varint(p.at);
  w.varint(now.step - p.last.step);
  // День 0 — раундов ещё не было: разминка дня ждёт первого раунда.
  w.varint(p.last.day ? Math.max(0, now.day - p.last.day) + 1 : 0);
  w.bits(sceneChapters.map((c) => p.chapters.includes(c.id)));
  w.bits(beats.map((b) => p.passed.includes(b.id)));
  const started = beats.map((b) => (p.drafts[b.id] ?? []).length > 0);
  w.bits(started);
  beats.forEach((beat, i) => {
    if (!started[i] || beat.challenge.kind !== "play") return;
    const nodes = beat.challenge.nodes;
    const entries = new Map(p.drafts[beat.id].map((e) => [keyOf(e), e]));
    const keys = layouts[i].map(([key]) => key);
    w.bits(keys.map((k) => entries.has(k)));
    for (const key of keys) {
      const entry = entries.get(key);
      if (entry === undefined) continue;
      const node = nodeAt(nodes, key)!;
      const value = typedOf(entry);
      // 0 — значения нет: выбор не нашёлся, игра без итога. Иначе номер, сдвинутый на единицу.
      if (node.t === "reply" || node.t === "pick") w.varint(node.options.findIndex((o) => o.text === value) + 1);
      else if (node.t === "when") w.varint(Number(value) || 0);
      else if (node.t === "game") w.varint(/^\d+$/.test(value) ? Number(value) + 1 : 0);
    }
    for (const key of keys) {
      const node = nodeAt(nodes, key)!;
      if (node.t !== "go") continue;
      const order = visits(key, node.branches.length, p.drafts[beat.id]);
      if (order.length > 1) order.forEach((j) => w.varint(j));
    }
  });
  const cards = units.map((u) => p.cards[u]);
  for (const c of cards) w.byte(c ? (Math.min(c.box, 5) + 1) | (Math.min(c.miss ?? 0, 7) << 3) : 0);
  // Долгая коробка ждёт только дни: давность в сценах ей не нужна.
  for (const c of cards) if (c) w.byte(cap(c.box).steps === Infinity ? 0 : Math.min(2 * cap(c.box).steps, Math.max(0, now.step - c.step)));
  for (const c of cards) if (c) w.byte(Math.min(2 * cap(c.box).days, Math.max(0, now.day - c.day)));
  return new Uint8Array(w.bytes);
}

/** Байты в прогресс; ошибка — если байты испорчены или сделаны по другой версии курса. */
export function fromBytes(bytes: Uint8Array, lookup: Lookup): Unpacked {
  const { beats, layouts, units, stamp } = course(lookup);
  try {
    const r = reader(bytes);
    if (r.byte() !== FORMAT) return { error: "broken" };
    let got = 0;
    for (let i = 0; i < 4; i++) got += r.byte() * 2 ** (8 * i);
    if (got !== stamp) return { error: "version" };
    const day = r.varint();
    const step = r.varint();
    const at = r.varint();
    const lastStep = r.varint();
    const lastDay = r.varint();
    const chapters = r.bits(sceneChapters.length).flatMap((on, i) => (on ? [sceneChapters[i].id] : []));
    const passed = r.bits(beats.length).flatMap((on, i) => (on ? [beats[i].id] : []));
    const started = r.bits(beats.length);
    const drafts: Record<string, string[]> = {};
    beats.forEach((beat, i) => {
      if (!started[i] || beat.challenge.kind !== "play") return;
      const nodes = beat.challenge.nodes;
      const keys = layouts[i].map(([key]) => key);
      const flags = r.bits(keys.length);
      const done = new Map<string, string>();
      keys.forEach((key, k) => {
        if (!flags[k]) return;
        const node = nodeAt(nodes, key)!;
        if (node.t === "reply" || node.t === "pick") {
          const option = r.varint();
          if (option > node.options.length) throw new Error("option");
          done.set(key, option ? `${key}|${node.options[option - 1].text}` : key);
        } else if (node.t === "when") {
          const side = r.varint();
          if (side > 1) throw new Error("side");
          done.set(key, `${key}|${side}`);
        } else if (node.t === "game") {
          const misses = r.varint();
          done.set(key, misses ? `${key}|${misses - 1}` : key);
        } else done.set(key, key);
      });
      const order = new Map<string, number[]>();
      for (const key of keys) {
        const node = nodeAt(nodes, key)!;
        if (node.t !== "go") continue;
        const started = visits(key, node.branches.length, [...done.keys()]);
        if (started.length < 2) continue;
        const read = started.map(() => r.varint());
        if ([...read].sort().join() !== [...started].sort().join()) throw new Error("order");
        order.set(key, read);
      }
      drafts[beat.id] = walk(nodes, done, order);
    });
    const heads = units.map(() => r.byte());
    const steps = heads.map((h) => (h ? r.byte() : 0));
    const days = heads.map((h) => (h ? r.byte() : 0));
    const cards: Cards = {};
    heads.forEach((h, i) => {
      if (!h) return;
      const box = (h & 7) - 1;
      if (box < 0 || box > 5) throw new Error("box");
      const miss = h >> 3;
      cards[units[i]] = { box, step: Math.max(0, step - steps[i]), day: day - days[i], ...(miss ? { miss } : {}) };
    });
    if (!r.done() || at >= beats.length) return { error: "broken" };
    return {
      progress: {
        at,
        drafts,
        passed,
        cards,
        last: { step: Math.max(0, step - lastStep), day: lastDay ? day - (lastDay - 1) : 0 },
        chapters,
      },
    };
  } catch {
    return { error: "broken" };
  }
}

async function through(bytes: Uint8Array, stream: CompressionStream | DecompressionStream) {
  return new Uint8Array(await new Response(new Blob([bytes as BlobPart]).stream().pipeThrough(stream)).arrayBuffer());
}

/** Код для ссылки: байты прогресса, сжатые и записанные буквами, цифрами, «-» и «_». */
export async function packProgress(p: Progress, now: Mark, lookup: Lookup): Promise<string> {
  const zipped = await through(toBytes(p, now, lookup), new CompressionStream("deflate-raw"));
  let text = "";
  for (const b of zipped) text += String.fromCharCode(b);
  return btoa(text).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

export async function unpackProgress(code: string, lookup: Lookup): Promise<Unpacked> {
  if (!canTransfer()) return { error: "browser" };
  try {
    const zipped = Uint8Array.from(atob(code.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0));
    return fromBytes(await through(zipped, new DecompressionStream("deflate-raw")), lookup);
  } catch {
    return { error: "broken" };
  }
}
