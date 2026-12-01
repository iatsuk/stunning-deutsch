import { useId } from "react";
import type { Row, Table } from "../content";
import rules from "../generated/story-rules.json";
import { Text } from "../markup";
import { SentenceView } from "../stage/Sentence";
import { TableView } from "../stage/Table";
import "./rule-card.css";

type Rule = {
  point: string;
  read: string;
  table?: Table;
  rows?: Row[];
  focus?: number[];
};
const all = rules as unknown as Record<string, Rule>;

/**
 * Фрагмент разбора урока: тезис виден всегда, объяснение и схема — внутри.
 * В уроке внимание ведёт разбор, а здесь это справочник: нужная строка выделена,
 * но остальные не затемняются (`fresh` со всеми строками отключает затемнение).
 */
export function RuleCard({ id, open }: { id: string; open: boolean }) {
  const rule = all[id];
  // Скрепка видна только в курсе: там карточка — лист из картотеки (src/story/story.css).
  const clip = useId();
  return (
    <div className="moin-rule">
      <svg className="moin-clip moin-clip-back" viewBox="0 0 24 45" fill="none" strokeLinecap="round" aria-hidden="true">
        <defs>
          <linearGradient id={`${clip}-steel`} x1="0" x2="24" y1="0" y2="17" gradientUnits="userSpaceOnUse">
            <stop style={{ stopColor: "var(--clip-edge)" }} />
            <stop offset=".27" style={{ stopColor: "var(--clip-bright)" }} />
            <stop offset=".59" style={{ stopColor: "var(--clip-mid)" }} />
            <stop offset=".8" style={{ stopColor: "var(--clip-bright)" }} />
            <stop offset="1" style={{ stopColor: "var(--clip-mid)" }} />
          </linearGradient>
          <path id={`${clip}-back`} d="M7.1 16.8V8.1a5.4 5.4 0 0 1 10.8 0v9.7" />
          <path id={`${clip}-front`} d="M17.9 9.8v22.4a7.2 7.2 0 0 1-14.4 0V15.8a3.6 3.6 0 0 1 7.2 0v15.3" />
        </defs>
        <use href={`#${clip}-back`} className="moin-wire-outline" />
        <use href={`#${clip}-back`} stroke={`url(#${clip}-steel)`} strokeWidth="1.85" />
        <use href={`#${clip}-back`} className="moin-wire-glint" transform="translate(-.38 -.28)" />
      </svg>
      <details className="moin-rule-card" open={open}>
        <summary>
          <span className="kicker">Правило</span>
          <span className="moin-rule-point">
            <Text text={rule.point} />
          </span>
        </summary>
        <p>
          <Text text={rule.read} />
        </p>
        {rule.table && (
          <TableView
            table={rule.table}
            focus={rule.focus}
            fresh={rule.table.rows.map((_, i) => i)}
          />
        )}
        {rule.rows && (
          <SentenceView
            rows={rule.rows}
            focus={rule.focus}
            fresh={rule.rows.map((_, i) => i)}
          />
        )}
      </details>
      <svg className="moin-clip moin-clip-front" viewBox="0 0 24 45" fill="none" strokeLinecap="round" aria-hidden="true">
        <use href={`#${clip}-front`} className="moin-wire-shadow" transform="translate(.7 1.05)" />
        <use href={`#${clip}-front`} className="moin-wire-outline" />
        <use href={`#${clip}-front`} stroke={`url(#${clip}-steel)`} strokeWidth="1.8" />
        <use href={`#${clip}-front`} className="moin-wire-glint" transform="translate(-.4 -.22)" />
      </svg>
    </div>
  );
}
