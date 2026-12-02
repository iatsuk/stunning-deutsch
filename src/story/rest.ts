// Передышки между сценами: посреди главы страница без заданий, где можно посмотреть, послушать и почитать, ничего
// не оценивается. Передышка не входит в сцены главы, поэтому не трогает ни
// сохранение, ни прохождение главы, ни перенос прогресса: её показывает кнопка «Следующая сцена» той сцены, за
// которой она стоит.
import { RESTS } from "./scenes/rests.ts";
import type { Rest, RestLine } from "./types.ts";

/** Передышка после сцены, если она есть. */
export const restAfter = (sceneId: string): Rest | undefined => RESTS.find((rest) => rest.after === sceneId);

/** Реплики передышки: их озвучивает сборка; у прогулки звучат слова словаря со своими записями. */
export function restSpeech(rest: Rest): RestLine[] {
  switch (rest.kind) {
    case "walk":
      return [];
    case "comic":
      return rest.panels;
    case "radio":
      return rest.lines;
    case "board":
      return rest.notes;
  }
}

/** Все реплики передышек с голосом: по ним сборка связывает тексты с записями. */
export const restLines = () =>
  RESTS.flatMap(restSpeech).flatMap((line) => (line.voice ? [{ text: line.de, voice: line.voice }] : []));
