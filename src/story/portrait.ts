// Скелет фоторобота: точки крепления частей тела. Рисунок (src/story/drawings.tsx) вешает на них голову,
// одежду, руки и обувь, поэтому голова не отрывается от шеи, а рост меняется растяжкой от пола.

export type Point = { x: number; y: number };
export type Pair = [Point, Point];

/** От макушки до шеи в единицах рисунка высокого человека. */
const CROWN_TO_NECK = 26;

/**
 * Скелет для роста: groß — макушка на отметке 1,90, klein — на 1,50; без выбора — высокий.
 * Отметки стоят в масштабе от пола: 1,90 м — 186 единиц.
 */
export function portraitRig(size = "") {
  const x = 81;
  const floor = 202;
  const marks = { "1,90": 16, "1,70": 36, "1,50": 56 };
  const crown = size === "klein" ? marks["1,50"] : marks["1,90"];
  const scale = (floor - crown) / (floor - marks["1,90"]);
  const at = (dx = 0, dy = 0) => ({ x: x + dx * scale, y: floor + dy * scale });
  return {
    floor, crown, marks, scale,
    neck: { x, y: crown + CROWN_TO_NECK * scale },
    shoulders: [at(-22, -152), at(22, -152)] as Pair,
    hips: [at(-18, -99), at(18, -99)] as Pair,
    feet: [at(-8.1), at(8.1)] as Pair,
    hands: [at(-22.7, -93), at(22.7, -93)] as Pair,
    // Эта площадка лежит внутри линии челюсти, в месте нахлёста головы на шею.
    headBase: { left: at(-.6).x, right: at(.6).x, top: crown + 24.7 * scale, bottom: crown + 26.2 * scale },
  };
}
