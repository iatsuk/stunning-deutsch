// Стол за листом блокнота: открытки пройденных глав копятся на нём кучей, а поверх старых открыток со временем
// ложатся вещи из истории. Здесь — где что лежит и что уже на столе; вид — src/story/DeskView.tsx.
import { POSTCARDS, type Postcard } from "./postcards.ts";

/** Место открытки на столе: сторона, доля поля сбоку листа, доля высоты экрана и поворот в градусах. */
export type DeskPlace = { side: "left" | "right"; x: number; y: number; turn: number };

/**
 * Места на столе — по одному на открытку, в порядке POSTCARDS. Подобраны вручную: первые открытки разнесены по
 * обеим сторонам вверх, к середине и вниз, поздние закрывают просветы и ложатся внахлёст, так что к главе 13 стол
 * завален. Место привязано к открытке, а не к очереди получения: главу можно пройти раньше прошлой или начать заново,
 * и куча от этого не перетасовывается.
 */
const PLACES: DeskPlace[] = [
  { side: "left", x: 0.3, y: 0.08, turn: -6 },
  { side: "right", x: 0.35, y: 0.12, turn: 5 },
  { side: "left", x: 0.85, y: 0.28, turn: 4 },
  { side: "right", x: 0.8, y: 0.33, turn: -4 },
  { side: "left", x: 0.08, y: 0.47, turn: 7 },
  { side: "right", x: 0.12, y: 0.53, turn: -7 },
  { side: "left", x: 0.8, y: 0.64, turn: -3 },
  { side: "right", x: 0.75, y: 0.72, turn: 6 },
  { side: "left", x: 0.22, y: 0.86, turn: -5 },
  { side: "right", x: 0.28, y: 0.93, turn: 3 },
  { side: "left", x: 0.9, y: 1, turn: 5 },
  { side: "right", x: 0.85, y: -0.02, turn: -3 },
  { side: "left", x: 0.82, y: -0.04, turn: 2 },
  { side: "right", x: 0.05, y: 0.27, turn: -4 },
  { side: "left", x: 0.45, y: 0.37, turn: -2 },
  { side: "right", x: 0.48, y: 0.55, turn: 5 },
  { side: "left", x: 0.02, y: 0.7, turn: 6 },
  { side: "right", x: 0.04, y: 0.82, turn: -5 },
  { side: "left", x: 0.5, y: 0.98, turn: -6 },
];

/** Открытка на столе: где лежит и лежит ли в цвете. */
export type DeskCard = { card: Postcard; place: DeskPlace; fresh: boolean };

/** Открытки пройденных глав, каждая на своём месте. Открытки главы fresh лежат в цвете, остальные — кучей. */
export function deskCards(finished: number[], fresh?: number): DeskCard[] {
  return POSTCARDS.flatMap((card, i) =>
    finished.includes(card.chapter) ? [{ card, place: PLACES[i], fresh: card.chapter === fresh }] : [],
  );
}

/**
 * Вещь на столе: лежит на открытке on со сдвигом dx к листу и dy вниз и шириной width — всё в долях ширины
 * открытки, поэтому вещь остаётся на своей открытке на любом экране.
 */
type DeskThing = { id: string; chapter: number; on: string; dx: number; dy: number; width: number; turn: number };

/**
 * Вещи из истории поверх старых открыток, по одной на несколько глав: след кружки Йенсена из папки «1976»
 * (глава 3), чек лавки фрау Крузе за красные брюки Даны (глава 5) и серое перо чайки — первая улика дела (глава 9).
 */
const THINGS: DeskThing[] = [
  { id: "ring", chapter: 3, on: "fischbroetchen", dx: 0.55, dy: 0.08, width: 0.5, turn: 0 },
  { id: "kassenbon", chapter: 5, on: "sie", dx: 0.45, dy: -0.22, width: 0.4, turn: 9 },
  { id: "feder", chapter: 9, on: "doener", dx: 0.38, dy: 0.34, width: 0.45, turn: -14 },
];

export type DeskItem = DeskThing & { place: DeskPlace };

/** Вещи на столе: их глава пройдена и открытка, на которой они лежат, уже на столе. */
export function deskItems(finished: number[]): DeskItem[] {
  return THINGS.flatMap((thing) => {
    const i = POSTCARDS.findIndex((card) => card.id === thing.on);
    return finished.includes(thing.chapter) && finished.includes(POSTCARDS[i].chapter) ? [{ ...thing, place: PLACES[i] }] : [];
  });
}

/** Глава, которая стала пройденной от последнего действия; если таких сразу несколько (перенос прогресса) — ни одной. */
export function justFinished(before: number[], after: number[]): number | undefined {
  const added = after.filter((n) => !before.includes(n));
  return added.length === 1 ? added[0] : undefined;
}
