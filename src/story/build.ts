import type { Challenge, ChatTurn, OralRound, Outcome, Pick, SceneNode } from "./types.ts";

// Сборка заданий и реплик для сцен и повторения.

export const order = (answer: string[], tiles: string[], also?: string[][]): Challenge => ({
  kind: "order",
  answer,
  tiles,
  ...(also ? { also } : {}),
});
export const verdict = (labels: [string, string], items: [string, boolean, string][]): Challenge => ({
  kind: "verdict",
  labels,
  items: items.map(([text, answer, why], i) => ({ id: String(i), text, answer, why })),
});
export const turn = (say: string, ru: string, answer: string, options: [string, string, string][]): ChatTurn => ({
  say,
  ru,
  answer,
  options: options.map(([id, text, why]) => ({ id, text, why })),
});
export const chat = (who: string, voice: string, turns: ChatTurn[]): Challenge => ({ kind: "chat", who, voice, turns });

/** Пары: левая колонка и правая по порядку соответствуют друг другу, при показе перемешиваются. */
export const pairs = (rows: [string, string][]): Challenge => ({
  kind: "match",
  left: rows.map(([l], i) => ({ id: `l${i}`, text: l })),
  right: rows.map(([, r], i) => ({ id: `r${i}`, text: r })),
  answer: Object.fromEntries(rows.map((_, i) => [`l${i}`, `r${i}`])),
});
export const bingo = (words: string[]): Challenge => ({ kind: "bingo", words });
export const scene = (items: [string, string][]): Challenge => ({
  kind: "scene",
  items: items.map(([word, icon]) => ({ word, icon })),
});
export const odd = (rounds: [string[], string, string][]): Challenge => ({
  kind: "odd",
  rounds: rounds.map(([words, answer, why]) => ({ words, odd: answer, why })),
});
export const letters = (words: string[]): Challenge => ({ kind: "letters", words });
export const speak = (lines: string[]): Challenge => ({ kind: "speak", lines });
export const docks = (words: string[]): Challenge => ({ kind: "docks", words });
export const gull = (words: string[]): Challenge => ({ kind: "gull", words });
/** Первый вариант на каждом диске — верный; при показе диски перемешиваются. */
export const lock = (rounds: [string, string[][]][]): Challenge => ({
  kind: "lock",
  rounds: rounds.map(([ru, reels]) => ({ ru, reels, answer: reels.map((r) => r[0]) })),
});
export const letter = (to: string, model: string[], fields: string[][]): Challenge => ({
  kind: "letter",
  to,
  model,
  fields: fields.map(([label, ...answers], i) => ({ id: `f${i}`, label, answers })),
});
/** Обращение и подпись: образец показывает один вариант, но верны и другие обычные формы. */
export const an = (greeting: string, name: string) => [
  `Anrede: an ${name.replace(/^Herr /, "Herrn ")}`,
  `${greeting} ${name}`,
  `Hallo ${name}`,
  ...(/^(Frau|Herr) /.test(name) ? [`Sehr ${name.startsWith("Frau") ? "geehrte" : "geehrter"} ${name}`] : []),
];
export const gruss = (name: string) => [
  `Gruß und Name: ${name}`,
  ...["Viele Grüße", "Liebe Grüße", "Herzliche Grüße"].flatMap((g) => [`${g}, ${name}`, `${g} ${name}`]),
];
export const oral = (rounds: OralRound[]): Challenge => ({ kind: "oral", rounds });
export const say = (part: OralRound["part"], task: string, card: string, model: string, ru: string, hint?: string): OralRound => ({ part, task, card, model, ru, hint });
export const reply = (part: OralRound["part"], task: string, hear: string, model: string, ru: string): OralRound => ({ part, task, hear, model, ru });
/** Формуляр: поле — подпись и верные ответы. */
export const write = (title: string, fields: string[][]): Challenge => ({
  kind: "write",
  title,
  fields: fields.map(([label, ...answers], i) => ({ id: `f${i}`, label, answers })),
});

/** Строки документа делятся на нажимаемые части знаком |; ответ — текст нужных частей (первое вхождение). */
export const spot = (title: string, text: string[], answer: string[]): Challenge => {
  const lines = text.map((l) => l.split("|"));
  const id = (token: string) => {
    const line = lines.findIndex((l) => l.includes(token));
    return `${line}:${lines[line].indexOf(token)}`;
  };
  return { kind: "spot", title, lines, answer: answer.map(id) };
};
/** Раскладка карточек: корзины [id, текст, род?], карточки [id, текст, корзина, значок?]. */
export const sort = (bins: [string, string, ("m" | "f" | "n")?][], cards: [string, string, string, string?][]): Challenge => ({
  kind: "sort",
  bins: bins.map(([id, text, gender]) => ({ id, text, ...(gender ? { gender } : {}) })),
  cards: cards.map(([id, text, , icon]) => ({ id, text, ...(icon ? { icon } : {}) })),
  answer: Object.fromEntries(cards.map(([id, , bin]) => [id, bin])),
});
/** Пропуски в тексте записки обозначаются ___; слова банка используются по одному разу. */
export const gaps = (text: string, bank: string[], answer: string[]): Challenge => ({
  kind: "gaps",
  parts: text.split("___").flatMap((part, i) => (i ? [null, part] : [part])),
  bank,
  answer,
});
export const RACE = "Прочитайте перевод и нажмите немецкое слово, пока чайка не долетела.";
export const ASK = "Задайте партнёру вопрос по карточке.";
export const ANSWER = "Партнёр спрашивает вас. Ответьте вслух.";
export const REQUEST = "Попросите о том, что на картинке.";
export const HEAR = "Нажмите кнопку, послушайте слово и закройте его на карточке.";
export const HINT_DOCK = "Артикль запоминают вместе со словом. После ошибки слово вернётся в конце очереди.";
/** Гонка, в которой чайка унесла два слова и больше, прибавляет ей наглости: часы двигает игра. */
export const RACE_STAKES: Outcome = { sloppy: { gull: 1 } };
/**
 * Дилемма слуха в главах 6–9: оба ответа по-немецки верны. Сверка гасит слух, пересказ разносит
 * его и идёт в счёт «Пущено слухов», по которому глава 12 выбирает концовку.
 */
export const rumourChoice = (check: string, spread: string, wrong: Pick): SceneNode => ({
  t: "reply",
  task: "Слух или факт? Оба ответа верны, но мир запомнит, что вы выбрали.",
  options: [
    { text: check, ok: true, set: { rumours: -1 } },
    { text: spread, ok: true, set: { rumours: 1, spread: 1 } },
    wrong,
  ],
});
export const HINT_RACE = "Верный ответ ускоряет чайку, а урвав слово, она довольна и летит медленнее. Унесённое слово вернётся, проиграть здесь нельзя.";
export const HINT_LOCK = "Замок считает верные диски, но не называет их. Проверьте форму глагола и порядок слов.";
export const HINT_LETTER = "Берите предложения образца и меняйте данные. После второй неудачной проверки откроется правильный вариант.";
export const HINT_ORAL = "Здесь проверяете вы сами. Запись остаётся на этой странице и никуда не отправляется.";
export const HINT_HEAR = "Переслушивать можно сколько угодно. Ошибка ничего не стоит.";
export const HINT_PICTURE = "Неверное нажатие подскажет, как называется картинка.";
export const HINT_ODD = "Ищите общую тему трёх слов. Перевод открывается после нажатия.";
export const HINT_SPELL = "Лишние буквы тоже лежат в наборе. Кнопка рядом с переводом озвучивает слово.";
export const HINT_SAY = "Запись остаётся только на этой странице и никуда не отправляется.";
