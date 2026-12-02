// Стол за листом блокнота: открытки пройденных глав копятся на нём приглушённой кучей и к концу курса
// заваливают его, поверх старых открыток ложатся вещи из истории. Что где лежит — src/story/desk.ts, вид —
// .moin-desk в story.css.
import type { CSSProperties } from "react";
import type { DeskCard, DeskItem } from "./desk";
import { postcardPictures } from "./postcards";

/**
 * Стол: украшение фона, нажимать на нём нечего — сами открытки лежат в блокноте. Куча приглушается целиком, а не
 * каждая открытка: так открытки просвечивают на стол, но не друг сквозь друга. Открытки главы, пройденной только
 * что, лежат поверх кучи в цвете.
 */
export function DeskView({ cards, items }: { cards: DeskCard[]; items: DeskItem[] }) {
  // Куче хватает малой картинки, а цветная открытка на виду: ей большая, та же, что в блокноте.
  const card = ({ card, place, fresh }: DeskCard) => (
    <img
      key={card.id}
      className={`moin-desk-card is-${place.side}`}
      src={`${import.meta.env.BASE_URL}${postcardPictures(card.id)[fresh ? "full" : "thumb"]}`}
      alt=""
      width={300}
      height={200}
      loading="lazy"
      style={{ "--x": place.x, "--y": place.y, "--turn": `${place.turn}deg` } as CSSProperties}
    />
  );
  return (
    <div className="moin-desk" aria-hidden="true">
      <div className="moin-desk-pile">
        {cards.filter((c) => !c.fresh).map(card)}
        {items.map((item) => (
          <img
            key={item.id}
            className={`moin-desk-thing is-${item.place.side}`}
            src={`${import.meta.env.BASE_URL}story-img/desk/${item.id}.webp`}
            alt=""
            loading="lazy"
            style={
              {
                "--x": item.place.x,
                "--y": item.place.y,
                "--dx": item.dx,
                "--dy": item.dy,
                "--w": item.width,
                "--turn": `${item.turn}deg`,
              } as CSSProperties
            }
          />
        ))}
      </div>
      {cards.filter((c) => c.fresh).map(card)}
    </div>
  );
}
