import type { ReactNode } from "react";
import {
  Bingo,
  Calendar,
  Chat,
  ClockGame,
  Coins,
  Docks,
  Gaps,
  Gull,
  Letter,
  Letters,
  Lock,
  Memory,
  Odd,
  Oral,
  Pairs,
  Scene,
  Sort,
  Speak,
  Spot,
  Verdict,
  Write,
  type GameProps,
} from "./games";
import {
  Ads,
  Algo,
  Budget,
  Cipher,
  Comic,
  Compound,
  Contra,
  Contrast,
  Craft,
  Grid,
  GroupChat,
  GullWord,
  Lift,
  Plan,
  Planner,
  Portrait,
  Proofread,
  Protocol,
  Radio,
  Retell,
  Room,
  Sounds,
  Spring,
  Spy,
  Tail,
  Torn,
  Tree,
  Twenty,
  Weather,
} from "./minigames";
import { fly } from "./motion";
import { SceneView } from "./SceneView";
import { sound } from "./sfx";
import type { Answer, Challenge } from "./types";
import type { World } from "./world";
/** Эти игры завершаются сами: кнопка проверки там не нужна. */
export const AUTOMATIC: Challenge["kind"][] = [
  "play",
  "chat",
  "memory",
  "bingo",
  "scene",
  "odd",
  "letters",
  "speak",
  "docks",
  "gull",
  "lock",
  "letter",
  "oral",
  "sounds",
  "compound",
  "lift",
  "spy",
  "twenty",
  "weather",
  "spring",
  "contrast",
  "tail",
  "groupchat",
  "radio",
  "craft",
  "gullword",
];

export function ChallengeView({
  c,
  game,
  rich,
  world,
  known,
  rules,
  heading,
  voice,
}: {
  c: Challenge;
  game: GameProps;
  rich: (s: string, known?: Set<string>) => ReactNode;
  /** Состояние мира до сцены: часы и отношения из прошлых сцен. */
  world?: World;
  /** Слова, которые прошлые сцены главы уже показали. */
  known?: string[];
  /** Правила, которые прошлые сцены главы уже показали. */
  rules?: string[];
  /** Шапка сцены с номером действия. */
  heading?: (action: number) => ReactNode;
  /** Реплики героев звучат сами. */
  voice?: boolean;
}) {
  const shown: Answer = game.value;
  const list = Array.isArray(shown) ? shown : [];
  // Какая плитка запаса стоит в строке на месте k: одинаковые фрагменты занимают плитки по порядку.
  const tileOf = (k: number) => {
    const nth = list.slice(0, k).filter((x) => x === list[k]).length;
    return c.kind === "order" ? c.tiles.findIndex((x, i) => x === list[k] && c.tiles.slice(0, i).filter((y) => y === x).length === nth) : -1;
  };
  const record =
    typeof shown === "object" && !Array.isArray(shown) ? shown : {};
  const { disabled, change } = game;
  return (
    <>
      {c.kind === "play" && <SceneView c={c} {...game} rich={rich} world={world} known={known} rules={rules} heading={heading} voice={voice} />}
      {c.kind === "match" && <Pairs c={c} {...game} />}
      {c.kind === "write" && <Write c={c} {...game} />}
      {c.kind === "bingo" && <Bingo c={c} {...game} />}
      {c.kind === "scene" && <Scene c={c} {...game} />}
      {c.kind === "odd" && <Odd c={c} {...game} />}
      {c.kind === "letters" && <Letters c={c} {...game} />}
      {c.kind === "speak" && <Speak c={c} {...game} />}
      {c.kind === "docks" && <Docks c={c} {...game} />}
      {c.kind === "gull" && <Gull c={c} {...game} />}
      {c.kind === "lock" && <Lock c={c} {...game} />}
      {c.kind === "letter" && <Letter c={c} {...game} />}
      {c.kind === "oral" && <Oral c={c} {...game} />}
      {c.kind === "chat" && <Chat c={c} {...game} />}
      {c.kind === "verdict" && <Verdict c={c} {...game} />}
      {c.kind === "gaps" && <Gaps c={c} {...game} />}
      {c.kind === "sort" && <Sort c={c} {...game} />}
      {c.kind === "spot" && <Spot c={c} {...game} />}
      {c.kind === "memory" && <Memory c={c} {...game} />}
      {c.kind === "clock" && <ClockGame c={c} {...game} />}
      {c.kind === "coins" && <Coins c={c} {...game} />}
      {c.kind === "calendar" && <Calendar c={c} {...game} />}
      {c.kind === "sounds" && <Sounds c={c} {...game} />}
      {c.kind === "compound" && <Compound c={c} {...game} />}
      {c.kind === "lift" && <Lift c={c} {...game} />}
      {c.kind === "grid" && <Grid c={c} {...game} />}
      {c.kind === "contra" && <Contra c={c} {...game} />}
      {c.kind === "planner" && <Planner c={c} {...game} />}
      {c.kind === "ads" && <Ads c={c} {...game} />}
      {c.kind === "cipher" && <Cipher c={c} {...game} />}
      {c.kind === "tree" && <Tree c={c} {...game} />}
      {c.kind === "portrait" && <Portrait c={c} {...game} />}
      {c.kind === "spy" && <Spy c={c} {...game} />}
      {c.kind === "twenty" && <Twenty c={c} {...game} />}
      {c.kind === "weather" && <Weather c={c} {...game} />}
      {c.kind === "algo" && <Algo c={c} {...game} />}
      {c.kind === "spring" && <Spring c={c} {...game} />}
      {c.kind === "room" && <Room c={c} {...game} />}
      {c.kind === "plan" && <Plan c={c} {...game} />}
      {c.kind === "torn" && <Torn c={c} {...game} />}
      {c.kind === "contrast" && <Contrast c={c} {...game} />}
      {c.kind === "tail" && <Tail c={c} {...game} />}
      {c.kind === "protocol" && <Protocol c={c} {...game} />}
      {c.kind === "budget" && <Budget c={c} {...game} />}
      {c.kind === "groupchat" && <GroupChat c={c} {...game} />}
      {c.kind === "comic" && <Comic c={c} {...game} />}
      {c.kind === "retell" && <Retell c={c} {...game} />}
      {c.kind === "radio" && <Radio c={c} {...game} />}
      {c.kind === "craft" && <Craft c={c} {...game} />}
      {c.kind === "gullword" && <GullWord c={c} {...game} />}
      {c.kind === "proofread" && <Proofread c={c} {...game} />}
      {c.kind === "order" && (
        <div className="moin-order">
          <div
            className="moin-sentence moin-zone"
            aria-label="Собранная фраза"
            aria-live="polite"
          >
            {list.length ? (
              list.map((t, i) => (
                <button
                  type="button"
                  className="moin-slip"
                  disabled={disabled}
                  key={i}
                  data-fly={`tile-${tileOf(i)}`}
                  onClick={() => fly(() => change(list.filter((_, j) => j !== i)))}
                  aria-label={`Убрать ${t}`}
                >
                  {t} <span>×</span>
                </button>
              ))
            ) : (
              <span>Нажимайте на фрагменты ниже</span>
            )}
          </div>
          <div className="moin-tiles">
            {c.tiles.map((t, i) => {
              const used =
                list.filter((x) => x === t).length >=
                c.tiles.slice(0, i + 1).filter((x) => x === t).length;
              return (
                <button
                  type="button"
                  className="moin-slip"
                  key={i}
                  disabled={disabled || used}
                  data-fly={used ? undefined : `tile-${i}`}
                  onClick={() => fly(() => change([...list, t]))}
                >
                  {t}
                </button>
              );
            })}
          </div>
          <button
            type="button"
            className="link-button"
            disabled={disabled || !list.length}
            onClick={() => fly(() => change([]))}
          >
            Очистить фразу
          </button>
        </div>
      )}
      {c.kind === "quantity" && (
        <div className="moin-quantities">
          {c.items.map((i) => (
            <div key={i.id}>
              <span lang="de">{i.text}</span>
              <div>
                <button
                  type="button"
                  className="moin-key"
                  aria-label={`Уменьшить ${i.text}`}
                  disabled={disabled || Number(record[i.id] ?? 0) <= 0}
                  onClick={() =>
                    change({ ...record, [i.id]: Number(record[i.id] ?? 0) - 1 })
                  }
                >
                  −
                </button>
                <output aria-label={`Количество ${i.text}`}>
                  {record[i.id] ?? 0}
                </output>
                <button
                  type="button"
                  className="moin-key"
                  aria-label={`Добавить ${i.text}`}
                  disabled={disabled || Number(record[i.id] ?? 0) >= i.max}
                  onClick={() =>
                    change({ ...record, [i.id]: Number(record[i.id] ?? 0) + 1 })
                  }
                >
                  +
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
      {c.kind === "code" && (
        <div className="moin-dial">
          <label>
            {c.label ?? (c.length > 2 ? "Номер телефона" : "Номер ячейки")}
            <input
              type="text"
              className="moin-field"
              inputMode="numeric"
              autoComplete="off"
              disabled={disabled}
              value={typeof shown === "string" ? shown : ""}
              onChange={(e) => {
                const digits = e.target.value.replace(/\D/g, "").slice(0, c.length);
                if (digits.length > (typeof shown === "string" ? shown.length : 0)) sound("key");
                change(digits);
              }}
              maxLength={c.length}
            />
          </label>
          <div className="moin-keypad">
            {["1", "2", "3", "4", "5", "6", "7", "8", "9", "0"].map((n) => (
              <button
                type="button"
                className="moin-key"
                key={n}
                disabled={disabled || String(shown).length >= c.length}
                onClick={() => {
                  sound("key");
                  change(String(shown) + n);
                }}
              >
                {n}
              </button>
            ))}
            <button
              type="button"
              className="moin-key"
              disabled={disabled}
              aria-label="Удалить последнюю цифру"
              onClick={() => change(String(shown).slice(0, -1))}
            >
              ⌫
            </button>
          </div>
        </div>
      )}
    </>
  );
}
