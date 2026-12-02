import { useId, useRef } from "react";
import type { Scene } from "../content";
import { De, PlayButton } from "../markup";

/** Стрелка поворачивается по кратчайшему пути, не откатываясь через весь циферблат. */
function useTurn(target: number) {
  const last = useRef<number | null>(null);
  let angle = target;
  if (last.current !== null) {
    let delta = (((target - last.current) % 360) + 360) % 360;
    if (delta > 180) delta -= 360;
    angle = last.current + delta;
  }
  last.current = angle;
  return angle;
}

export function ClockView({ clock, showReading = true }: { clock: NonNullable<Scene["clock"]>; showReading?: boolean }) {
  const minute = useTurn(clock.minutes * 6);
  const hour = useTurn(((clock.hours % 12) + clock.minutes / 60) * 30);
  const evening = clock.hours >= 12;
  const shadow = useId();
  const hands = (
    <>
      <g className="hand" style={{ transform: `rotate(${hour}deg)` }}>
        <path d="M98.1 113 L98.4 71 C94.5 68 94.6 60.5 100 48 C105.4 60.5 105.5 68 101.6 71 L101.9 113 Z" className="hand-hour" />
      </g>
      <g className="hand" style={{ transform: `rotate(${minute}deg)` }}>
        <path d="M98.3 120 L99.1 32 L100 17.5 L100.9 32 L101.7 120 Z" className="hand-minute" />
      </g>
      <circle cx="100" cy="100" r="5" className="clock-pin" />
    </>
  );
  return (
    <div className="clock">
      <svg className="clock-face" viewBox="0 0 200 200" role="img" aria-label={clock.time}>
        <defs>
          {/* Тень в общей системе координат: свет падает с одной стороны, как бы ни повернулась стрелка. */}
          <filter id={shadow} filterUnits="userSpaceOnUse" x="0" y="0" width="200" height="200" colorInterpolationFilters="sRGB">
            <feDropShadow dx="1.2" dy="1.8" stdDeviation="1.1" floodColor="#2b2620" floodOpacity="0.35" />
          </filter>
        </defs>
        {/* Светлая подложка держит тёмные стрелки видными, пока циферблат грузится. */}
        <circle cx="100" cy="100" r="99" className="clock-dial" />
        <image href={`${import.meta.env.BASE_URL}story-img/clock.webp`} width="200" height="200" />
        {/* Тень даёт отдельная копия стрелок: WebKit растрирует фильтр без учёта плотности экрана,
            и стрелки под фильтром расплылись бы на Retina. */}
        <g filter={`url(#${shadow})`}>{hands}</g>
        {hands}
        <circle cx="100" cy="100" r="1.6" className="clock-pin-dot" />
      </svg>
      <div className="clock-text">
        <div className="clock-digital">
          {clock.time}
          <small>{evening ? "после полудня" : "до полудня"}</small>
        </div>
        {showReading && <div className="clock-say">
          <span className="clock-label">официально</span>
          <span>
            <De text={`Es ist ${clock.formal}.`} />
            <PlayButton src={clock.audio[0]} />
          </span>
        </div>}
        {showReading && <div className="clock-say">
          <span className="clock-label">в разговоре</span>
          <span>
            <De text={`Es ist ${clock.informal}.`} />
            <PlayButton src={clock.audio[1]} />
          </span>
        </div>}
      </div>
    </div>
  );
}
