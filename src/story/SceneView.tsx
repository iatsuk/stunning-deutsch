import { Fragment, useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { playAll, say } from "../hooks";
import { PlayButton } from "../markup";
import { nearMisses } from "../trainer/logic";
import { nounAudio, storyAudio, wordInfo } from "./audio";
import { AUTOMATIC, ChallengeView } from "./ChallengeView";
import { documents, type Doc } from "./documents";
import { Gendered, Note, textInput, UmlautKeys, type GameProps } from "./games";
import { phrases } from "./data";
import { initialAnswer, isCorrect, mistake, phraseIds, solution } from "./logic";
import {
  answerSlots,
  arrange,
  flow,
  anweisung,
  isPassive,
  keyOf,
  lookOrder,
  nodeAt,
  picsBefore,
  requiredKeys,
  shownWords,
  spot,
  typedOf,
  typedRight,
  worldAfter,
} from "./scene";
import type { Answer, Challenge, Pick, SceneNode } from "./types";
import { mnemonic } from "./mnemonics";
import { RuleCard } from "./RuleCard";
import { sound, VOICE_KEY, voiceOn } from "./sfx";
import { face } from "./faces";
import { speakerOf } from "./speakers";
import { effectText, holds, TRACKS, type World } from "./world";

// Сцена: разговор и осмотр места, в который вплетены действия. Сцена помещается на экран:
// видны картинка момента, ответ на прошлое действие, новый поток реплик и текущее действие.
// Рассказ и реплики между действиями появляются сами, одна за другой: останавливает сцену
// только действие игрока. Ячейки действий над сценой открывают прошлые моменты, как шаги
// в основной игре. Реплики героев звучат сами, если озвучка включена.

/** Действия игрока: они останавливают поток сцены и отмечаются ячейками. */
const ACTIONS: SceneNode["t"][] = ["reply", "type", "gap", "hear", "pick", "look", "game"];

type Play = Extract<Challenge, { kind: "play" }>;
/** Текст с немецкими единицами; known — что игрок уже видел: такие единицы без перевода. */
type Rich = (s: string, known?: Set<string>) => ReactNode;


export function SceneView({
  c,
  value,
  seed,
  disabled,
  change,
  win,
  miss,
  rich,
  quiet,
  world = {},
  known = [],
  rules = [],
  place,
}: GameProps & {
  c: Play;
  rich: Rich;
  world?: World;
  /** Где сцена в курсе — «Глава 2, сцена 1»: начало адреса момента. */
  place?: string;
  /** Слова, которые игрок уже видел в прошлых сценах главы: в рассказе они без перевода. */
  known?: string[];
  /** Правила, которые прошлые сцены главы уже показали: у задания они свёрнуты. */
  rules?: string[];
}) {
  const entries = Array.isArray(value) ? value : [];
  // Мир к этому моменту: что было до сцены и последствия уже пройденных узлов.
  const state = worldAfter(c.nodes, entries, world);
  const [open, setOpen] = useState<string>();
  const [voice, setVoice] = useState(voiceOn);
  // Прошлое действие, которое игрок открыл ячейкой; без него виден текущий момент.
  const [view, setView] = useState<number>();
  const [notesOpen, setNotesOpen] = useState(false);
  // Какой адрес момента уже в буфере обмена: у другого момента кнопка снова «Скопировать».
  const [copied, setCopied] = useState<string>();
  const addressText = useRef<HTMLSpanElement>(null);
  // Действие, на котором игрок ошибся: его знакомые правила раскрываются под заданием.
  const [missAt, setMissAt] = useState<string>();
  const here = spot(c.nodes, entries, open, state);
  const current = useRef<HTMLDivElement>(null);
  const first = useRef<HTMLDivElement>(null);
  // Реплики последнего потока: они появляются по очереди, а свёрнутый разговор показывает их все.
  const [batch, setBatch] = useState<string[]>([]);
  // Запись следующего действия уже стоит в очереди за репликами потока: не прерывать её.
  const queued = useRef<string | undefined>(undefined);
  const position = here.at === "end" ? "end" : here.key;

  function advance(...added: string[]) {
    const next = [...entries, ...added];
    change(next);
    setOpen(undefined);
    setView(undefined);
    if (isCorrect(c, next)) win();
    return next;
  }
  // Рассказ, реплики, предметы и улики идут потоком до следующего действия. Условие решается,
  // как только сцена до него дошла, и решение запоминается: последствия, которые случатся
  // позже, уже не перевернут то, что игрок видел.
  useEffect(() => {
    if (disabled) return;
    if (here.at !== "auto" && !(here.at === "node" && isPassive(here.node)))
      return;
    const added = flow(c.nodes, entries, open, state);
    const next = advance(...added);
    setBatch(added.map(keyOf));
    if (!voice) return;
    if (added.some((e) => ["clue", "item"].includes(nodeAt(c.nodes, keyOf(e))?.t ?? ""))) sound("rustle");
    const after = spot(c.nodes, next, undefined, worldAfter(c.nodes, next, world));
    const lines = added.flatMap((e) => {
      const n = nodeAt(c.nodes, keyOf(e));
      return n?.t === "say" ? [storyAudio(n.de, n.voice)] : [];
    });
    // «Послушайте» не повторяет реплику, которая только что прозвучала в этом потоке.
    if (after.at === "node" && after.node.t === "hear" && lines.length) {
      const again = storyAudio(after.node.de, after.node.voice);
      if (!lines.includes(again)) lines.push(again);
      queued.current = after.key;
    }
    playAll(lines);
  }, [position]);
  // Новое действие держится в поле зрения; новый поток читается с начала. Запись для «послушайте»
  // звучит сама, если она не стоит в очереди за репликами.
  useEffect(() => {
    if (disabled || here.at === "auto") return;
    if (here.at === "node" && isPassive(here.node)) return;
    if (
      voice &&
      here.at === "node" &&
      here.node.t === "hear" &&
      queued.current !== here.key
    )
      say(storyAudio(here.node.de, here.node.voice));
    queued.current = undefined;
    const target = batch.length ? first.current : current.current;
    target?.scrollIntoView({
      block: batch.length ? "start" : "nearest",
      behavior: "smooth",
    });
  }, [position]);

  // Перевод реплики открывается по нажатию: сначала игрок слушает и читает немецкий.
  // Немецкая единица рассказа знакома, если уже встречалась: в прошлых сценах, в рассказе
  // выше или среди новых слов.
  const met = new Set(known);
  // Последствие показывается так, как сдвинуло мир: часы у нуля назад не идут, и строки нет.
  let before = world;
  const items = (disabled ? (solution(c) as string[]) : entries).flatMap(
    (entry) => {
      const key = keyOf(entry);
      const node = nodeAt(c.nodes, key);
      const after = worldAfter(c.nodes, [entry], before);
      const effects = Object.fromEntries(
        Object.keys(after)
          .filter((q) => after[q] !== (before[q] ?? 0))
          .map((q) => [q, after[q] - (before[q] ?? 0)]),
      );
      before = after;
      if (!node || node.t === "when") return [];
      const seen = new Set(met);
      if (node.t === "narr")
        for (const id of phraseIds(node.text)) {
          met.add(id);
          if (phrases[id]) met.add(phrases[id].de);
        }
      shownWords([node]).forEach((w) => met.add(w));
      const pics = picsBefore(c.nodes, key);
      const order = batch.indexOf(key);
      return [
        {
          key,
          node,
          action: ACTIONS.includes(node.t),
          pics,
          branch: branchOf(c.nodes, key),
          element: (
            <div
              key={key}
              ref={order === 0 ? first : undefined}
              className={order >= 0 ? "moin-rise" : undefined}
              style={order >= 0 ? ({ "--i": order } as CSSProperties) : undefined}
            >
              {pics.map((p) => (
                <Pic key={p.src} node={p} />
              ))}
              <DoneNode
                node={node}
                typed={typedOf(entry)}
                rich={(s) => rich(s, seen)}
              />
              {Object.keys(effects).length > 0 && (
                <p className="moin-play-effect">{effectText(effects)}</p>
              )}
            </div>
          ),
        },
      ];
    },
  );
  // Пройденные действия в порядке прохождения: каждое — ячейка, которая открывает свой момент,
  // от прошлого действия до этого. Без открытой ячейки виден ответ на последнее действие и всё,
  // что случилось после него. Момент последнего действия тоже доходит до конца: рассказ после него
  // ни к какой другой ячейке не относится и иначе пропадал бы.
  const played = items.flatMap((item, i) => (item.action ? [i] : []));
  const from = view === undefined ? (played.at(-1) ?? 0) : view > 0 ? played[view - 1] + 1 : 0;
  const to = view === undefined || view === played.length - 1 ? items.length : played[view] + 1;
  const shown = items.slice(from, to);
  // Картинка момента — последняя до конца показанного. Она остаётся на экране, даже когда реплика,
  // к которой она относится, осталась в прошлом моменте.
  const currentPics =
    view === undefined && here.at === "node" ? picsBefore(c.nodes, here.key) : [];
  const moment = currentPics.length
    ? undefined
    : items
        .slice(0, to)
        .flatMap((i) => i.pics)
        .at(-1);
  const slots = answerSlots(c.nodes, seed);
  const keys = requiredKeys(c.nodes, entries);
  const playedKeys = played.map((i) => items[i].key);
  const cells = [
    ...playedKeys,
    ...keys.filter((k) => {
      const n = nodeAt(c.nodes, k);
      return n && ACTIONS.includes(n.t) && !playedKeys.includes(k);
    }),
  ];
  // Правила, которые игрок уже видел: в прошлых сценах главы и у пройденных действий этой сцены.
  const seenRules = [
    ...new Set([
      ...rules,
      ...entries.flatMap((e) => nodeAt(c.nodes, keyOf(e))?.rule ?? []),
    ]),
  ];
  const taskRules = here.at === "node" ? (here.node.rule ?? []) : [];
  // Как в основной игре: перед заданием открыто одно правило — первое новое; остальные под заданием.
  const firstNew = taskRules.find((id) => !seenRules.includes(id));
  // Часы и отношения, которые уже сдвинулись: их показывает блокнот сцены.
  const tracks = Object.entries(state).filter(([q, v]) => v > 0 && TRACKS[q]);
  // Блокнот сцены: улики и предметы под рукой, чтобы не искать их в разговоре.
  const notes = items.flatMap((i) =>
    i.node.t === "clue" || i.node.t === "item" ? [i.node] : [],
  );
  const currentBranch =
    here.at === "node" && here.branch ? branchOf(c.nodes, here.key) : undefined;
  // Адрес момента одной строкой: открытый прошлый момент или текущее действие, в конце сцены —
  // последнее. По нему игрок сообщает, о каком месте курса речь, одним копированием.
  const momentNumber = view === undefined ? Math.min(played.length + 1, cells.length) : view + 1;
  const address = [place, `момент действия ${momentNumber}`].filter(Boolean).join(", ");

  return (
    <div className="moin-play">
      <div className="moin-play-bar">
        <ol
          className="moin-play-cells"
          aria-label={`Действий в сцене: ${played.length} из ${cells.length}`}
        >
          {cells.map((k, i) => (
            <li key={k}>
              <button
                type="button"
                aria-label={
                  i < played.length
                    ? `Действие ${i + 1}: открыть этот момент`
                    : i === played.length
                      ? `Действие ${i + 1}: текущее`
                      : `Действие ${i + 1}: впереди`
                }
                aria-current={
                  (view === undefined ? i === played.length : i === view)
                    ? "step"
                    : undefined
                }
                data-done={i < played.length || undefined}
                disabled={i > played.length}
                onClick={() => setView(i < played.length ? i : undefined)}
              />
            </li>
          ))}
        </ol>
        <label className="moin-play-voice">
          <input
            type="checkbox"
            checked={voice}
            onChange={(e) => {
              setVoice(e.target.checked);
              try {
                localStorage.setItem(
                  VOICE_KEY,
                  e.target.checked ? "on" : "off",
                );
              } catch {
                // Без хранилища настройка живёт до перезагрузки.
              }
            }}
          />{" "}
          Озвучивать реплики
        </label>
        {notes.length + tracks.length + seenRules.length > 0 && (
          <button
            type="button"
            className="moin-play-notes-button"
            aria-expanded={notesOpen}
            onClick={() => setNotesOpen(!notesOpen)}
          >
            📓 {notes.length + tracks.length + seenRules.length}
          </button>
        )}
      </div>
      {notesOpen && (
        <aside className="moin-play-notes" aria-label="Блокнот сцены">
          <div className="kicker">Блокнот сцены</div>
          {tracks.length > 0 && (
            <ul className="moin-play-tracks">
              {tracks.map(([q, v]) => (
                <li key={q}>
                  {TRACKS[q].icon} {TRACKS[q].label}{" "}
                  <span aria-label={`${v} из ${TRACKS[q].size ?? v}`}>
                    {TRACKS[q].size
                      ? "●".repeat(v) + "○".repeat(TRACKS[q].size! - v)
                      : "●".repeat(v)}
                  </span>
                </li>
              ))}
            </ul>
          )}
          <ul>
            {notes.map((n, i) => (
              <li key={i}>
                {n.t === "clue" ? (
                  <>
                    <b>{n.title}.</b> {n.text}
                  </>
                ) : (
                  <>
                    {n.icon} <span lang="de">{n.de}</span> — {n.ru}
                  </>
                )}
              </li>
            ))}
          </ul>
          {seenRules.length > 0 && (
            <>
              <div className="kicker">Правила главы</div>
              {seenRules.map((id) => (
                <RuleCard key={id} id={id} open={false} />
              ))}
            </>
          )}
        </aside>
      )}
      <p className="moin-play-past">
        <span ref={addressText}>{address}</span> из {cells.length}.{" "}
        <button
          type="button"
          className="link-button"
          onClick={() => {
            // Браузер может не дать доступа к буферу: тогда адрес выделяется, и его копирует ⌘C / Ctrl+C.
            const select = () => {
              if (addressText.current) window.getSelection()?.selectAllChildren(addressText.current);
            };
            if (!navigator.clipboard) return select();
            navigator.clipboard.writeText(address).then(() => setCopied(address), select);
          }}
        >
          {copied === address ? "Скопировано ✓" : "Скопировать"}
        </button>
        {view !== undefined && (
          <>
            {" "}
            <button
              type="button"
              className="link-button"
              onClick={() => setView(undefined)}
            >
              Вернуться к текущему ▸
            </button>
          </>
        )}
      </p>
      {moment && !shown.some((i) => i.pics.includes(moment)) && (
        <Pic node={moment} />
      )}
      <div className="moin-play-log" aria-live="polite">
        {groups(shown).map((g, n) =>
          !g.branch ? (
            g.items.map((i) => i.element)
          ) : (
            <div key={n} className="moin-play-group is-open">
              <p className="moin-play-group-title">
                <span aria-hidden="true">{g.branch.icon}</span> {g.branch.label}
              </p>
              {g.items.map((i) => i.element)}
            </div>
          ),
        )}
      </div>
      {!disabled && view === undefined && here.at === "menu" && (
        <div className="moin-play-current" ref={current}>
          <Menu
            node={here.node}
            goKey={here.key}
            entries={entries}
            ready={here.ready}
            world={state}
            choose={(branch) => setOpen(branch)}
            leave={() => advance(here.key)}
          />
        </div>
      )}
      {!disabled && view === undefined && here.at === "node" && (
        <div
          className={`moin-play-current${batch.length ? " moin-rise" : ""}`}
          ref={current}
          style={{ "--i": batch.length } as CSSProperties}
        >
          {currentBranch &&
            !shown.some((i) => i.branch?.key === currentBranch.key) && (
              <p className="moin-play-group-title">
                <span aria-hidden="true">{currentBranch.icon}</span>{" "}
                {currentBranch.label}
              </p>
            )}
          {picsBefore(c.nodes, here.key).map((p) => (
            <Pic key={p.src} node={p} />
          ))}
          {here.node.t === "say" ||
          here.node.t === "narr" ||
          here.node.t === "item" ||
          here.node.t === "clue" ? (
            <>
              <DoneNode
                node={here.node}
                rich={(s) => rich(s, met)}
              />
              <NextButton onClick={() => advance(here.key)} />
            </>
          ) : (
            <>
              {/* Новое правило открыто перед заданием; остальные лежат под ним свёрнутыми и
                  раскрываются после ошибки, не сдвигая задание. */}
              {firstNew && <RuleCard key={firstNew} id={firstNew} open />}
              {anweisung(here.node, Number(seed.slice(0, 2))) && (
                <p className="moin-anweisung" lang="de">
                  {anweisung(here.node, Number(seed.slice(0, 2)))}
                </p>
              )}
              <Task
                key={here.key}
                node={here.node}
                nodeKey={here.key}
                seed={`${seed}-${here.key}`}
                slot={slots.get(here.key)}
                miss={(word) => {
                  setMissAt(here.key);
                  // Наружу идут только ошибки игр возвращения: ошибка на новом слове — часть знакомства с ним.
                  if (here.node.t === "game" && here.node.back) miss(word);
                }}
                rich={rich}
                quiet={quiet}
                done={(entry) => {
                  setBatch([]);
                  advance(entry);
                }}
              />
              {taskRules
                .filter((id) => id !== firstNew)
                .map((id) => (
                  <RuleCard
                    key={`${here.key}-${id}`}
                    id={id}
                    open={missAt === here.key}
                  />
                ))}
            </>
          )}
        </div>
      )}
    </div>
  );
}

type Branch = { key: string; label: string; icon: string };

/** Ветка развилки, к которой относится узел: в развёрнутом разговоре она — отдельный блок. */
function branchOf(nodes: SceneNode[], key: string): Branch | undefined {
  const [i, j] = key.split(".");
  const go = nodes[Number(i)];
  if (j === undefined || go?.t !== "go") return undefined;
  const b = go.branches[Number(j)];
  return { key: `${i}.${j}`, label: b.label, icon: b.icon };
}

/** Подряд идущие узлы одной ветки собираются в группу. */
function groups<T extends { branch?: Branch }>(items: T[]) {
  const out: { branch?: Branch; items: T[] }[] = [];
  for (const item of items) {
    const last = out.at(-1);
    if (last && last.branch?.key === item.branch?.key) last.items.push(item);
    else out.push({ branch: item.branch, items: [item] });
  }
  return out;
}

function NextButton({
  onClick,
  label = "Дальше",
}: {
  onClick: () => void;
  label?: string;
}) {
  const button = useRef<HTMLButtonElement>(null);
  useEffect(() => button.current?.focus({ preventScroll: true }), []);
  return (
    <button
      type="button"
      className="primary moin-play-next"
      ref={button}
      onClick={onClick}
    >
      {label} ▸
    </button>
  );
}

/** Узел, как он выглядит в переписке. */
function DoneNode({
  node,
  typed = "",
  rich,
}: {
  node: SceneNode;
  typed?: string;
  rich: Rich;
}) {
  switch (node.t) {
    case "narr":
      return <p className="moin-play-narr">{rich(node.text)}</p>;
    case "say":
      return <SayLine node={node} />;
    case "reply":
    case "type":
      return (
        <p className="moin-bubble is-you" lang="de">
          {typed ||
            (node.t === "type"
              ? node.answers[0].replace("*", "…")
              : node.options.find((o) => o.ok)?.text)}
        </p>
      );
    case "gap":
      return (
        <p className="moin-play-note" lang="de">
          ✓ {node.text.replace("___", node.answer)}
        </p>
      );
    case "hear":
      return (
        <Said who={speakerOf(node.voice, node.de)} de={node.de}>
          <p className="moin-play-note">
            ✓ <span lang="de">{node.de}</span>
          </p>
        </Said>
      );
    case "pick":
      return (
        <p className="moin-play-note">
          ✓ {typed || node.options.find((o) => o.ok)?.text}
        </p>
      );
    case "look":
      return <Looked node={node} />;
    case "item":
      return (
        <p className="moin-play-gain">
          + В инвентарь: {node.icon} <span lang="de">{node.de}</span> —{" "}
          {node.ru}
        </p>
      );
    case "clue":
      return (
        <p className="moin-play-gain">
          + В блокнот: <b>{node.title}</b>. {node.text}
        </p>
      );
    case "game": {
      const docs = documents(node.c);
      const done = <p className="moin-play-note">✓ {node.task}</p>;
      return docs.length ? (
        <div className="moin-play-doc">
          {done}
          {docs.map((doc, i) => (
            <Paper key={i} doc={doc} />
          ))}
        </div>
      ) : (
        done
      );
    }
    case "go":
    case "when":
    case "pic":
      return null;
  }
}

/** Иллюстрация сцены; файлы — public/story-img. */
function Pic({ node }: { node: Extract<SceneNode, { t: "pic" }> }) {
  return (
    <figure className="moin-play-pic">
      <img
        src={`${import.meta.env.BASE_URL}story-img/${node.src}`}
        alt={node.alt}
        loading="lazy"
        width={1280}
        height={720}
      />
    </figure>
  );
}

/** Реплика героя: немецкий текст и запись, перевод — по нажатию, новые слова — чипами. */
function SayLine({ node }: { node: Extract<SceneNode, { t: "say" }> }) {
  const [open, setOpen] = useState(false);
  const [word, setWord] = useState<string>();
  return (
    <Said who={node.who} de={node.de}>
    <div className="moin-bubble moin-play-say">
      <small>{node.who}</small>
      <p lang="de">
        {node.de} <PlayButton src={storyAudio(node.de, node.voice)} />
      </p>
      {open ? (
        <small>{node.ru}</small>
      ) : (
        <button
          type="button"
          className="link-button"
          onClick={() => setOpen(true)}
        >
          Перевод
        </button>
      )}
      {node.learn && (
        <div className="moin-chips" aria-label="Новые слова">
          {node.learn.map((w) => (
            <button
              type="button"
              key={w}
              lang="de"
              aria-expanded={word === w}
              onClick={() => setWord(word === w ? undefined : w)}
            >
              <Gendered text={w} />
            </button>
          ))}
        </div>
      )}
      {word && (
        <small className="moin-chip-info">
          <span lang="de">{word}</span> — {wordInfo(word)?.ru ?? "—"}{" "}
          <PlayButton src={wordInfo(word)?.audio} />
          {mnemonic(word) && (
            <span className="moin-hook">💡 {mnemonic(word)}</span>
          )}
        </small>
      )}
    </div>
    </Said>
  );
}

/** Фраза героя с его портретом слева; у говорящего без портрета — просто фраза. */
function Said({ who, de, children }: { who?: string; de: string; children: ReactNode }) {
  const portrait = who && face(who, de);
  if (!portrait) return children;
  return (
    <div className="moin-said">
      <img className="moin-said-face" src={`${import.meta.env.BASE_URL}${portrait}`} alt="" width={48} height={48} loading="lazy" />
      {children}
    </div>
  );
}

/** Меню развилки: обязательные ветки, побочные задания «по желанию» и выход дальше по делу. */
function Menu({
  node,
  goKey,
  entries,
  ready,
  world,
  choose,
  leave,
}: {
  node: Extract<SceneNode, { t: "go" }>;
  goKey: string;
  entries: string[];
  ready: boolean;
  world: World;
  choose: (branch: string) => void;
  leave: () => void;
}) {
  const done = new Set(entries.map(keyOf));
  return (
    <div className="moin-play-task">
      <p className="moin-play-ask">{node.task}</p>
      <div className="moin-play-menu">
        {node.branches.map((b, j) => {
          if (b.if && !holds(b.if, world)) return null;
          const finished = requiredKeys(
            b.nodes,
            entries,
            `${goKey}.${j}.`,
          ).every((k) => done.has(k));
          return (
            <button
              type="button"
              key={j}
              disabled={finished}
              data-optional={b.optional || undefined}
              onClick={() => choose(`${goKey}.${j}`)}
            >
              <span aria-hidden="true">{finished ? "✓" : b.icon}</span>{" "}
              {b.label}
              {b.optional && <small> · по желанию</small>}
            </button>
          );
        })}
      </div>
      {ready && (
        <NextButton onClick={leave} label={node.next ?? "Дальше по делу"} />
      )}
    </div>
  );
}

/** Действие, которое ждёт игрока. Ошибка ничего не стоит: даёт реакцию и новую попытку. */
function Task({
  node,
  nodeKey,
  seed,
  miss,
  rich,
  quiet,
  slot,
  done,
}: {
  node: SceneNode;
  nodeKey: string;
  seed: string;
  /** Место верного варианта в выборе из кнопок (answerSlots). */
  slot?: number;
  miss: (word?: string) => void;
  rich: Rich;
  /** Отвечать письменно там, где нужно говорить: например, в офисе. */
  quiet?: boolean;
  done: (entry: string) => void;
}) {
  switch (node.t) {
    case "reply":
    case "pick":
      return (
        <Options
          task={node.task ?? "Ответьте:"}
          options={node.options}
          german={node.t === "reply"}
          seed={seed}
          slot={slot}
          miss={miss}
          done={(text) => done(`${nodeKey}|${text}`)}
        />
      );
    case "gap":
      return (
        <Options
          task={node.task}
          before={node.text}
          options={node.options.map((o) =>
            o === node.answer ? { text: o, ok: true } : { text: o, react: "" },
          )}
          german
          seed={seed}
          slot={slot}
          miss={() => miss(node.answer)}
          ru={node.ru}
          done={() => done(nodeKey)}
        />
      );
    case "hear":
      return (
        <Options
          task={node.task}
          audio={storyAudio(node.de, node.voice)}
          options={node.options.map((o) =>
            o === node.answer ? { text: o, ok: true } : { text: o, react: "" },
          )}
          german={!/[а-яё]/i.test(node.answer)}
          seed={seed}
          slot={slot}
          miss={miss}
          done={() => done(nodeKey)}
        />
      );
    case "type":
      return (
        <Typed
          node={node}
          miss={miss}
          done={(text) => done(`${nodeKey}|${text}`)}
        />
      );
    case "look":
      return (
        <Look node={node} seed={seed} done={() => done(nodeKey)} />
      );
    case "game":
      return (
        <Embedded
          node={node}
          seed={seed}
          miss={miss}
          rich={rich}
          quiet={quiet}
          done={(misses) =>
            done(node.outcome ? `${nodeKey}|${misses}` : nodeKey)
          }
        />
      );
    default:
      return null;
  }
}

function Options({
  task,
  before,
  audio,
  ru,
  options,
  german,
  seed,
  slot,
  miss,
  done,
}: {
  task: string;
  before?: string;
  audio?: string;
  ru?: string;
  options: Pick[];
  german: boolean;
  seed: string;
  slot?: number;
  miss: () => void;
  done: (text: string) => void;
}) {
  const [missed, setMissed] = useState<string[]>([]);
  const [reaction, setReaction] = useState<string>();
  const order = arrange(options, seed, slot);
  return (
    <div className="moin-play-task">
      <p className="moin-play-ask">{task}</p>
      {audio && (
        <div className="moin-call">
          <PlayButton src={audio} size="md" label="Послушать ещё раз" />{" "}
          <span>Послушать ещё раз</span>
        </div>
      )}
      {before && (
        <p className="moin-play-gap" lang="de">
          {before.split("___")[0]}
          <span className="moin-play-blank">___</span>
          {before.split("___")[1]}
        </p>
      )}
      {ru && <small className="moin-play-ru">{ru}</small>}
      <div className="moin-chat-replies">
        {order.map((o) => (
          <button
            type="button"
            key={o.text}
            lang={german ? "de" : undefined}
            disabled={missed.includes(o.text)}
            onClick={() => {
              if (o.ok) return done(o.text);
              setMissed([...missed, o.text]);
              setReaction(o.react || "Не подходит. Попробуйте другой вариант.");
              miss();
            }}
          >
            {o.text}
          </button>
        ))}
      </div>
      {reaction && <p className="moin-chat-reaction">{reaction}</p>}
    </div>
  );
}

function Typed({
  node,
  miss,
  done,
}: {
  node: Extract<SceneNode, { t: "type" }>;
  miss: () => void;
  done: (text: string) => void;
}) {
  const [text, setText] = useState("");
  const [tries, setTries] = useState(0);
  const [verdict, setVerdict] = useState<string>();
  const field = useRef<HTMLInputElement | null>(null);
  const model =
    node.sample ?? node.answers.find((a) => !a.includes("*")) ?? node.answers[0];
  function check() {
    const result = typedRight(text, node.answers);
    if (result === "right") return done(text.trim());
    setTries(tries + 1);
    miss();
    const near = nearMisses(
      text,
      node.answers.filter((a) => !a.includes("*")),
    ).join(", ");
    setVerdict(
      result === "case"
        ? `Почти: проверьте заглавные буквы — ${near}.`
        : result === "umlaut"
          ? `Почти: нужна буква с умлаутом или ß — ${near}.`
          : tries >= 1
            ? `Например: ${model}`
            : "Пока не то. Посмотрите на реплики выше и попробуйте ещё раз.",
    );
  }
  return (
    <form
      className="moin-play-task"
      onSubmit={(event) => {
        event.preventDefault();
        check();
      }}
    >
      <p className="moin-play-ask">{node.task}</p>
      {node.ru && <small className="moin-play-ru">{node.ru}</small>}
      <div className="moin-play-type">
        <input
          {...textInput}
          ref={field}
          aria-label={node.task}
          value={text}
          onChange={(event) => {
            setText(event.target.value);
            setVerdict(undefined);
          }}
        />
        <button type="submit" disabled={!text.trim()}>
          Сказать
        </button>
      </div>
      <UmlautKeys field={field} apply={(_, v) => setText(v)} />
      {verdict && <Note tone="bad">{verdict}</Note>}
    </form>
  );
}

function Look({
  node,
  seed,
  done,
}: {
  node: Extract<SceneNode, { t: "look" }>;
  seed: string;
  done: () => void;
}) {
  const [seen, setSeen] = useState<number[]>([]);
  const [focus, setFocus] = useState<number>();
  const keys = node.items.flatMap((item, i) => (item.key ? [i] : []));
  const ready = keys.every((i) => seen.includes(i));
  const item = focus === undefined ? undefined : node.items[focus];
  return (
    <div className="moin-play-task">
      <p className="moin-play-ask">{node.task}</p>
      <div className="moin-look">
        {lookOrder(node.items, seed).map((i) => (
          <button
            type="button"
            key={i}
            aria-pressed={focus === i}
            data-seen={seen.includes(i) || undefined}
            aria-label={seen.includes(i) ? node.items[i].de : "Осмотреть"}
            onClick={() => {
              setFocus(i);
              if (!seen.includes(i)) setSeen([...seen, i]);
              say(nounAudio(node.items[i].de));
            }}
          >
            <span aria-hidden="true">{node.items[i].icon}</span>
            <small lang="de">{seen.includes(i) ? node.items[i].de : "?"}</small>
          </button>
        ))}
      </div>
      {item && <ItemNote item={item} />}
      <Note>
        Важное найдено: {keys.filter((i) => seen.includes(i)).length} из{" "}
        {keys.length}
      </Note>
      {ready && <NextButton onClick={done} />}
    </div>
  );
}

type LookItem = Extract<SceneNode, { t: "look" }>["items"][number];

/** Что сказано о предмете осмотра: слово с родом, перевод, заметка и запоминалка. */
function ItemNote({ item }: { item: LookItem }) {
  return (
    <p className="moin-play-note">
      <b lang="de">
        <Gendered text={item.de} />
      </b>{" "}
      — {item.ru}.{" "}
      {item.note}
      {mnemonic(item.de) && <span className="moin-hook">💡 {mnemonic(item.de)}</span>}
    </p>
  );
}

/**
 * Осмотренное место в переписке. Предметы можно открыть снова: следующие задания спрашивают о том, что на них
 * написано, а вернуться к осмотру нельзя.
 */
function Looked({ node }: { node: Extract<SceneNode, { t: "look" }> }) {
  const [open, setOpen] = useState<number>();
  return (
    <div className="moin-play-looked">
      <p className="moin-play-note">Осмотрено — нажмите на предмет, чтобы перечитать:</p>
      <div className="moin-chips" aria-label="Осмотренные предметы">
        {node.items.map((item, i) => (
          <button
            type="button"
            key={i}
            lang="de"
            aria-expanded={open === i}
            onClick={() => {
              if (open !== i) say(nounAudio(item.de));
              setOpen(open === i ? undefined : i);
            }}
          >
            {item.icon} {item.de}
          </button>
        ))}
      </div>
      {open !== undefined && <ItemNote item={node.items[open]} />}
    </div>
  );
}

/** Документ пройденной игры в истории: только чтение, найденное и вставленное игроком отмечено. */
function Paper({ doc }: { doc: Doc }) {
  return (
    <div className="moin-source">
      {doc.title && <div className="kicker">{doc.title}</div>}
      {doc.lines.map((l, i) => (
        <p key={i}>
          {l.who && <b>{l.who}: </b>}
          <span lang="de">
            {l.parts.map((p, j) => (p.mark ? <mark key={j}>{p.text}</mark> : <Fragment key={j}>{p.text}</Fragment>))}
          </span>
        </p>
      ))}
    </div>
  );
}

/** Прежняя игра внутри сцены: своё состояние; «Дальше» проверяет ответ и при успехе ведёт дальше. */
export function Embedded({
  node,
  seed,
  miss,
  rich,
  quiet,
  done,
}: {
  node: Extract<SceneNode, { t: "game" }>;
  seed: string;
  miss: (word?: string) => void;
  rich: Rich;
  quiet?: boolean;
  done: (misses: number) => void;
}) {
  const c = node.c;
  const [value, setValue] = useState<Answer>(() => initialAnswer(c));
  const [checked, setChecked] = useState(false);
  const [attempts, setAttempts] = useState(0);
  const [won, setWon] = useState(false);
  const [sent, setSent] = useState(false);
  // Ошибки за игру: от них зависят последствия outcome (в гонке — упущенные слова).
  const misses = useRef(0);
  const slip = (word?: string) => {
    misses.current += 1;
    miss(word);
  };
  const finish = () => {
    setSent(true);
    done(misses.current);
  };
  const game: GameProps = {
    value,
    seed,
    disabled: won,
    checked,
    attempts,
    change(v) {
      setChecked(false);
      setValue(v);
    },
    // Победа нажатием внутри игры сразу ведёт дальше: две кнопки подряд игроку не нужны.
    win: (advance) => {
      setWon(true);
      if (advance) finish();
    },
    miss: slip,
    quiet,
  };
  const { clean, sloppy } = node.outcome ?? {};
  return (
    <div className="moin-play-task moin-play-game">
      <p className="moin-play-ask">{node.task}</p>
      {(clean || sloppy) && (
        <p className="moin-play-stakes">
          {clean && <>Без ошибок: {effectText(clean)}. </>}
          {sloppy && <>Две ошибки и больше: {effectText(sloppy)}.</>}
        </p>
      )}
      <ChallengeView c={c} game={game} rich={rich} />
      {/* Одна кнопка: проверяет ответ и при верном сразу ведёт дальше, при ошибке остаётся. */}
      {!won && !AUTOMATIC.includes(c.kind) && (
        <button
          type="button"
          className="primary moin-play-next"
          onClick={() => {
            setChecked(true);
            setAttempts(attempts + 1);
            if (isCorrect(c, value)) {
              setWon(true);
              finish();
            } else slip();
          }}
        >
          Дальше ▸
        </button>
      )}
      {checked && !won && (
        <Note tone="bad">
          {mistake(
            c,
            value,
            node.hint ?? "Посмотрите внимательнее и попробуйте ещё раз.",
          )}
        </Note>
      )}
      {won && !sent && <NextButton onClick={finish} />}
    </div>
  );
}
