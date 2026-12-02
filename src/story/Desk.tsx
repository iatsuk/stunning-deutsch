// Стол за листом блокнота: открытки пройденных глав копятся на нём приглушённой кучей и к концу курса
// заваливают его. Места и выбор открыток — deskCards в src/story/postcards.ts, вид — .moin-desk в story.css.
import type { CSSProperties } from "react";
import { postcardPictures, type DeskCard } from "./postcards";

/**
 * Открытки на столе: украшение фона, нажимать на них нечего — сами открытки лежат в блокноте. Куча приглушается
 * целиком, а не каждая открытка: так открытки просвечивают на стол, но не друг сквозь друга. Открытки последней
 * главы лежат поверх кучи в цвете.
 */
export function Desk({ cards }: { cards: DeskCard[] }) {
  // Куче хватает малой картинки, а цветная открытка на виду: ей большая, та же, что в блокноте.
  const picture = ({ card, place, fresh }: DeskCard) => (
    <img
      key={card.id}
      className={`is-${place.side}`}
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
      <div className="moin-desk-pile">{cards.filter((c) => !c.fresh).map(picture)}</div>
      {cards.filter((c) => c.fresh).map(picture)}
    </div>
  );
}
