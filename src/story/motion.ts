// Движение на странице курса. Где игрок просит меньше движения или браузер не умеет, правка просто
// применяется: анимация не должна ни задерживать, ни терять нажатие.
import { flushSync } from "react-dom";

const still = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

let turning: ViewTransition | undefined;

/**
 * Перелистывает страницу блокнота: старая страница уходит вверх, под ней — новая, пружина стоит на месте.
 * Это переход вида: браузер снимает старую страницу картинкой. Он может оборвать переход до правки
 * (например, если вкладку скрыли), и тогда правка применяется здесь.
 */
export function turnPage(update: () => void) {
  if (still() || !("startViewTransition" in document) || document.visibilityState !== "visible") return update();
  let done = false;
  const apply = () => {
    if (done) return;
    done = true;
    flushSync(update);
  };
  // Имена странице и пружине дают стили только на время листания: в остальное время страница — обычная.
  document.documentElement.dataset.move = "page";
  const turn = document.startViewTransition(apply);
  turning = turn;
  turn.ready.catch(apply);
  // Второе листание обрывает первое: конец первого не должен снять имена второго.
  turn.finished.finally(() => {
    if (turning === turn) delete document.documentElement.dataset.move;
  });
}


/**
 * Ведёт полоску из запаса в ячейку и обратно (приём FLIP): помнит, где стояли элементы с `data-fly`,
 * синхронно применяет правку и плавно доводит каждый ключ, переехавший в другой элемент, из старого места
 * в новое. Правка применяется сразу, поэтому быстрые нажатия подряд не теряются.
 */
export function fly(update: () => void) {
  if (still() || typeof Element.prototype.animate !== "function") return update();
  const before = places();
  flushSync(update);
  for (const [key, { el, rect }] of places()) {
    const from = before.get(key);
    if (!from || from.el === el) continue;
    const dx = from.rect.left - rect.left;
    const dy = from.rect.top - rect.top;
    if (!dx && !dy) continue;
    el.animate([{ transform: `translate(${dx}px, ${dy}px)` }, { transform: "none" }], {
      duration: 280,
      easing: "cubic-bezier(0.2, 0.8, 0.2, 1)",
    });
  }
}

/** Где стоит каждый ключ: первый элемент с ключом, остальные с тем же ключом не движутся. */
function places() {
  const map = new Map<string, { el: HTMLElement; rect: DOMRect }>();
  for (const el of document.querySelectorAll<HTMLElement>("[data-fly]")) {
    const key = el.dataset.fly!;
    if (!map.has(key)) map.set(key, { el, rect: el.getBoundingClientRect() });
  }
  return map;
}
