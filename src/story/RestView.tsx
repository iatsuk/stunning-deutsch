// Страница передышки между сценами: ничего не оценивается, «Дальше» доступно сразу. Что и где — src/story/rest.ts.
import { useState } from "react";
import { playAll, say } from "../hooks";
import { PlayButton } from "../markup";
import { nounAudio, storyAudio, wordInfo } from "./audio";
import { Gendered } from "./games";
import { NextButton, Pic, SayLine } from "./SceneView";
import type { Rest, RestLine } from "./types";

/** Передышка: заголовок, одна фраза о том, что здесь, сама страница и выход к следующей сцене. */
export function RestView({ rest, onDone }: { rest: Rest; onDone: () => void }) {
  return (
    <div className="moin-rest">
      <div className="moin-scene-intro">
        <h2>{rest.title}</h2>
        <p className="moin-pov">Передышка · ничего не нужно решать</p>
        <p className="moin-preview-lede">{rest.intro}</p>
      </div>
      {rest.kind === "walk" ? (
        <Walk rest={rest} />
      ) : rest.kind === "comic" ? (
        <div className="moin-rest-comic">
          {rest.panels.map((panel) => (
            <div key={panel.picture}>
              <Pic node={{ t: "pic", src: panel.picture, alt: panel.alt }} />
              <Line line={panel} />
            </div>
          ))}
        </div>
      ) : rest.kind === "radio" ? (
        <Radio rest={rest} />
      ) : (
        <>
          <Pic node={{ t: "pic", src: rest.picture, alt: rest.alt }} />
          {rest.notes.map((note) => (
            <Line key={note.de} line={note} />
          ))}
        </>
      )}
      <NextButton onClick={onDone} label="Дальше по делу" />
    </div>
  );
}

// У немой записки нет записи, поэтому нет и кнопки «Послушать».
const Line = ({ line }: { line: RestLine }) => <SayLine node={{ t: "say", ...line, voice: line.voice ?? "" }} />;

/** Прогулка по картинке: бирка на предмете открывает немецкое слово, его запись и заметку. */
function Walk({ rest }: { rest: Extract<Rest, { kind: "walk" }> }) {
  const [seen, setSeen] = useState<number[]>([]);
  const [focus, setFocus] = useState<number>();
  const spot = focus === undefined ? undefined : rest.spots[focus];
  return (
    <>
      <figure className="moin-walk">
        <img src={`${import.meta.env.BASE_URL}story-img/${rest.picture}`} alt={rest.alt} width={1280} height={720} />
        {rest.spots.map((s, i) => (
          <button
            type="button"
            className="moin-walk-spot"
            key={s.de}
            lang="de"
            style={{ left: `${s.x}%`, top: `${s.y}%` }}
            aria-pressed={focus === i}
            aria-label={seen.includes(i) ? s.de : "Что это?"}
            onClick={() => {
              setFocus(i);
              setSeen((s) => (s.includes(i) ? s : [...s, i]));
              say(nounAudio(s.de));
            }}
          >
            {seen.includes(i) ? <Gendered text={s.de} /> : "?"}
          </button>
        ))}
      </figure>
      <p className="moin-play-note" role="status">
        {spot ? (
          <>
            <b lang="de">
              <Gendered text={spot.de} />
            </b>{" "}
            <PlayButton src={nounAudio(spot.de)} /> — {wordInfo(spot.de)?.ru}. {spot.note}
          </>
        ) : (
          `Нажмите на бирку с вопросом: найдено ${seen.length} из ${rest.spots.length}.`
        )}
      </p>
    </>
  );
}

/** Радио: передачу слушают целиком, текст с переводом открывается по желанию. */
function Radio({ rest }: { rest: Extract<Rest, { kind: "radio" }> }) {
  const [text, setText] = useState(false);
  return (
    <>
      <Pic node={{ t: "pic", src: rest.picture, alt: rest.alt }} />
      <div className="moin-rest-radio">
        <button type="button" className="primary" onClick={() => playAll(rest.lines.map((l) => storyAudio(l.de, l.voice)))}>
          ▶ Слушать передачу
        </button>{" "}
        {!text && (
          <button type="button" className="link-button" onClick={() => setText(true)}>
            Текст передачи
          </button>
        )}
      </div>
      {text && rest.lines.map((line) => <Line key={line.de} line={line} />)}
    </>
  );
}
