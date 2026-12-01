import { useEffect, useRef, useState } from "react";
import type { Episode } from "./types";

/**
 * Главы курса деревом: раскрыта текущая глава с местом, днём и сценами, остальные свёрнуты и раскрываются
 * по нажатию. Первая сцена главы открыта всегда, остальные — когда пройдена предыдущая.
 */
export function ChapterTree({
  chapters, current, at, firstOf, solved, added, onGo,
}: {
  chapters: Episode[];
  /** Глава, где сейчас игрок. */
  current: number;
  /** Текущая сцена в общем списке. */
  at: number;
  firstOf: (chapter: number) => number;
  solved: (scene: number) => boolean;
  /** В пройденную сцену добавили новое действие. */
  added: (scene: number) => boolean;
  onGo: (scene: number) => void;
}) {
  const [open, setOpen] = useState<number | null>(current);
  // Меню открывается на текущей главе: в конце курса она внизу списка, и её сцены не видны без прокрутки.
  const here = useRef<HTMLLIElement>(null);
  useEffect(() => {
    here.current?.scrollIntoView({ block: "nearest" });
  }, []);
  return (
    <ol className="moin-menu-list moin-menu-tree" aria-label="Главы">
      {chapters.map((c, ci) => {
        const from = firstOf(ci);
        const done = c.beats.every((_, k) => solved(from + k));
        const expanded = open === ci;
        return (
          <li key={c.id} ref={ci === current ? here : undefined}>
            {/* У главы номер, тема урока и название — видно, какой урок нужен для главы. */}
            <button
              type="button"
              aria-label={`Глава ${ci + 1}: ${c.topic} · ${c.title}${done ? ", пройдена" : ""}`}
              aria-expanded={expanded}
              aria-current={ci === current ? "page" : undefined}
              onClick={() => setOpen(expanded ? null : ci)}
            >
              <span className="moin-menu-num">{ci + 1}</span>
              <span>
                {c.topic}
                <small>{c.title}</small>
              </span>
              {done && <span className="moin-menu-done">✓</span>}
              <span className="moin-menu-fold" aria-hidden="true" />
            </button>
            {expanded && (
              <div className="moin-menu-scenes">
                <p>
                  {c.place}
                  {c.day && (
                    <>
                      {" "}· <b lang="de">{c.day.de}</b> · {c.day.ru}
                    </>
                  )}
                </p>
                {/* Точка — в пройденной сцене появилось новое. */}
                <ol className="moin-menu-list" aria-label={`Сцены главы ${ci + 1}`}>
                  {c.beats.map((s, k) => {
                    const i = from + k;
                    return (
                      <li key={s.id}>
                        <button
                          type="button"
                          aria-label={`Сцена ${k + 1}: ${s.title}${solved(i) ? ", пройдена" : ""}${added(i) ? ", в ней появилось новое" : ""}`}
                          aria-current={i === at ? "step" : undefined}
                          disabled={k > 0 && !solved(i - 1) && i !== at}
                          onClick={() => onGo(i)}
                        >
                          <span className="moin-menu-num">{k + 1}</span>
                          <span>{s.title}</span>
                          {solved(i) && <span className="moin-menu-done">✓</span>}
                          {added(i) && (
                            <span className="moin-menu-new" title="В пройденной сцене появилось новое">
                              ●
                            </span>
                          )}
                        </button>
                      </li>
                    );
                  })}
                </ol>
              </div>
            )}
          </li>
        );
      })}
    </ol>
  );
}
