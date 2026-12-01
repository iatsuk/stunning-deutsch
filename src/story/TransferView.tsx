import { useEffect, useRef, useState } from "react";
import { wordInfo } from "./audio";
import { sceneChapters } from "./scenes";
import { canTransfer, packProgress, unpackProgress, type Progress, type Unpacked } from "./transfer";
import type { Mark } from "./types";

// Перенос прогресса ссылкой (src/story/transfer.ts): ссылка для другого браузера и её открытие.

const TOTAL = sceneChapters.reduce((n, c) => n + c.beats.length, 0);

/** «пройдено сцен: 12 из 91, место — глава 3, сцена 2». */
function describe(p: Progress) {
  let ci = 0;
  let scene = p.at;
  while (ci < sceneChapters.length - 1 && scene >= sceneChapters[ci].beats.length) scene -= sceneChapters[ci++].beats.length;
  return `пройдено сцен: ${p.passed.length} из ${TOTAL}, место — глава ${ci + 1}, сцена ${scene + 1}`;
}

/** Ссылка, по которой этот прогресс откроется в другом браузере. */
export function TransferLink({ progress, now }: { progress: Progress; now: Mark }) {
  const [link, setLink] = useState("");
  const [copied, setCopied] = useState(false);
  const field = useRef<HTMLTextAreaElement>(null);
  const able = canTransfer();
  useEffect(() => {
    if (!able) return;
    let live = true;
    packProgress(progress, now, wordInfo).then((code) => {
      if (!live) return;
      setLink(`${location.origin}${location.pathname}#/a1/moin/transfer/${code}`);
      setCopied(false);
    });
    return () => {
      live = false;
    };
  }, [able, progress, now.step, now.day]);
  if (!able)
    return <p className="moin-transfer">Этот браузер не умеет сжимать прогресс для ссылки. Обновите его, чтобы перенести прогресс.</p>;
  const select = () => field.current?.select();
  return (
    <div className="moin-transfer">
      <p>
        Откройте эту ссылку в другом браузере или на другом устройстве: там появятся пройденные сцены,
        ваши выборы и слова к повторению. Ссылка — снимок на сейчас: дальше браузеры живут отдельно.
      </p>
      <textarea className="moin-field" ref={field} readOnly rows={3} value={link} aria-label="Ссылка для переноса прогресса" onFocus={select} />
      <button
        type="button"
        className="link-button"
        disabled={!link}
        onClick={() => {
          if (!navigator.clipboard) return select();
          navigator.clipboard.writeText(link).then(() => setCopied(true), select);
        }}
      >
        {copied ? "Скопировано ✓" : "Скопировать ссылку"}
      </button>
      <p className="moin-route-note">
        Не переносятся тексты, которые вы набирали сами (история покажет вместо них принятый ответ),
        настройки звука и темы, а также пробник. Ссылка работает, пока сайт не обновился.
      </p>
    </div>
  );
}

const ERRORS: Record<Extract<Unpacked, { error: unknown }>["error"], string> = {
  broken: "Ссылка повреждена: похоже, она скопировалась не целиком. Скопируйте её ещё раз.",
  version:
    "Ссылка сделана для другой версии курса: сайт успел обновиться. Откройте курс в первом браузере, обновите страницу и сделайте ссылку заново.",
  browser: "Этот браузер не умеет распаковывать ссылку. Обновите его и откройте ссылку снова.",
};

/** Открытая ссылка переноса: что в ней и что в этом браузере сейчас; заменить или оставить. */
export function TransferImport({
  code,
  here,
  onAccept,
  onCancel,
}: {
  code: string;
  here: Progress;
  /** false — прогресс не записался: хранилище браузера недоступно или переполнено. */
  onAccept: (progress: Progress) => boolean;
  onCancel: () => void;
}) {
  const [result, setResult] = useState<Unpacked>();
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    let live = true;
    unpackProgress(code, wordInfo).then((r) => live && setResult(r));
    return () => {
      live = false;
    };
  }, [code]);
  // Первая сцена сама записывает рассказ до первого действия, поэтому пустым считается браузер, где
  // ни одна сцена не пройдена и игрок стоит в начале курса.
  const empty = here.passed.length === 0 && here.at === 0;
  return (
    <section className="moin-transfer moin-transfer-import" aria-live="polite">
      <div className="kicker">Перенос прогресса</div>
      {!result ? (
        <p>Читаем ссылку…</p>
      ) : "error" in result ? (
        <>
          <p>{ERRORS[result.error]}</p>
          <button type="button" className="primary" onClick={onCancel}>
            К курсу
          </button>
        </>
      ) : (
        <>
          <h2>Открыть прогресс из ссылки?</h2>
          <ul>
            <li>В ссылке: {describe(result.progress)}.</li>
            <li>{empty ? "В этом браузере прогресса ещё нет." : `В этом браузере сейчас: ${describe(here)}.`}</li>
          </ul>
          {!empty && <p>Прогресс этого браузера заменится прогрессом из ссылки.</p>}
          {failed && (
            <p role="alert">Не удалось записать прогресс: хранилище этого браузера недоступно или переполнено.</p>
          )}
          <div className="moin-drill-actions">
            <button type="button" className="primary" onClick={() => setFailed(!onAccept(result.progress))}>
              {empty ? "Открыть прогресс" : "Заменить прогресс"}
            </button>
            <button type="button" className="link-button" onClick={onCancel}>
              Оставить как есть
            </button>
          </div>
        </>
      )}
    </section>
  );
}
