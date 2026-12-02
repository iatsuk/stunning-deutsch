import type { Challenge } from "./types";

// Пройденная игра в истории сцены сворачивается в строку «✓ задание». Документы мира истории
// (записки, переписка, показания, объявления) и тексты, которые игрок собрал из вариантов (ответы в
// чате, пересказ, протокол), остаются читаемыми, чтобы к ним можно было вернуться. Ответ игры в
// сохранении не хранится, поэтому документ собирается из данных игры и её верного ответа. Формуляры и
// письма игрок пишет сам, и верных ответов у них несколько: история показала бы не его текст, поэтому
// они сворачиваются.

/** Часть строки; mark — то, что игрок нашёл, вставил или исправил. */
export type DocPart = { text: string; mark?: true };
export type DocLine = { who?: string; parts: DocPart[] };
export type Doc = { title?: string; lines: DocLine[] };

const plain = (text: string): DocPart => ({ text });
const marked = (text: string): DocPart => ({ text, mark: true });
const line = (parts: DocPart[], who?: string): DocLine => (who ? { who, parts } : { parts });

/** Документы, которые пройденная игра оставляет в истории; пустой список — игра сворачивается. */
export function documents(c: Challenge): Doc[] {
  switch (c.kind) {
    case "spot":
      return [
        {
          title: c.title,
          lines: c.lines.map((tokens, l) =>
            line(
              tokens.flatMap((token, i) => [
                ...(i > 0 ? [plain(" ")] : []),
                c.answer.includes(`${l}:${i}`) ? marked(token) : plain(token),
              ]),
            ),
          ),
        },
      ];
    case "gaps": {
      let gap = 0;
      return [{ lines: [line(c.parts.map((p) => (p === null ? marked(c.answer[gap++]) : plain(p))))] }];
    }
    case "chat":
      return [
        {
          lines: c.turns.flatMap((t) => [
            line([plain(t.say)], c.who),
            line([marked(t.options.find((o) => o.id === t.answer)!.text)], "Вы"),
          ]),
        },
      ];
    case "groupchat":
      return [
        {
          title: c.title,
          lines: [
            ...c.messages.map((m) => line([plain(m.de)], m.who)),
            ...c.steps.map((s) =>
              line(
                [marked(s.options.find((o) => o.id === s.answer)!.text)],
                `Вы → ${c.messages.find((m) => m.id === s.replyTo)!.who}`,
              ),
            ),
          ],
        },
      ];
    case "contra":
      return c.texts.map((text, t) => ({
        title: text.who,
        lines: text.lines.map((words, l) =>
          line(
            words.flatMap((word, w) => [
              ...(w > 0 ? [plain(" ")] : []),
              c.answer.includes(`${t}:${l}:${w}`) ? marked(word) : plain(word),
            ]),
          ),
        ),
      }));
    case "ads":
      return [
        { lines: c.ads.map((ad) => line([plain(ad.text)], ad.title)) },
        {
          lines: c.people.map((p) => {
            const ad = c.ads.find((a) => a.id === c.answer[p.id]);
            return line([plain(`${p.text} → `), marked(ad ? ad.title : "—")]);
          }),
        },
      ];
    case "torn":
      // Полоски в данных стоят в основном верном порядке; если игрок собрал другой верный (also),
      // история всё равно покажет основной.
      return [{ title: c.title, lines: c.strips.map((s) => line([plain(s.de)])) }];
    case "radio":
      // Как radioLine в logic.ts: пустые части пропускаются, перед знаком препинания пробела нет.
      return [
        {
          lines: c.rounds.map((r) =>
            line(
              [plain(r.before), marked(r.hidden), plain(r.after)]
                .filter((p) => p.text)
                .flatMap((p, i) => (i > 0 && !/^[!?.,]/.test(p.text) ? [plain(" "), p] : [p])),
              r.who,
            ),
          ),
        },
      ];
    case "proofread":
      return [
        {
          title: c.author,
          lines: [
            line(
              c.segments.map((s) =>
                typeof s === "string" ? plain(s) : s.answer === s.draft ? plain(s.answer) : marked(s.answer),
              ),
            ),
          ],
        },
      ];
    case "cipher":
      return [{ lines: [line([plain(`${c.code} → `), marked(c.answer)])] }];
    // В головоломках остаются тексты героев — сообщения, плакат, показания, приметы, заметки, — а не
    // решённая сетка или схема.
    case "planner":
      return [{ lines: c.notes.map((n) => line([plain(n.de)], n.who)) }];
    case "tree":
      return [{ lines: c.text.map((t) => line([plain(t.de)])) }];
    case "portrait":
    case "room":
      return [{ lines: c.notes.map((n) => line([plain(n.de)])) }];
    case "grid":
    case "plan":
      return [{ lines: c.clues.map((clue) => line([plain(clue.de)])) }];
    case "craft":
      return [{ title: c.who, lines: c.steps.map((s) => line([plain(s.de)])) }];
    case "lift":
      return [{ lines: c.rounds.map((r) => line([plain(r.de)], r.who)) }];
    case "comic":
      return [{ lines: c.panels.map((p) => line([plain(p.answer)], p.who)) }];
    case "retell":
      // Пересказ — запись игрока о герое, а не реплика героя: говорящего у строки нет.
      return [{ lines: [line(c.tokens.map((t) => (typeof t === "string" ? plain(t) : marked(t.answer))))] }];
    case "protocol":
      return [
        { lines: c.clues.map((clue) => line([plain(clue.de)], clue.who)) },
        {
          title: c.title,
          lines: [line(c.parts.map((p) => (typeof p === "string" ? plain(p) : marked(c.answer[p.slot]))))],
        },
      ];
    default:
      return [];
  }
}
