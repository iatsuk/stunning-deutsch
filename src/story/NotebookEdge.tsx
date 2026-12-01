// Край страницы блокнота: пружина вдоль верхнего края и атласная закладка в левом углу. Рисунок один
// для обеих тем; его цвета — токены --nb-* в src/story/story.css.

/**
 * Витки пружины с шагом 15 px на самую широкую страницу; полоса пружины обрезает лишние по целому
 * витку (.moin-binding в story.css), поэтому витки не растягиваются на широком экране.
 */
const LOOPS = Array.from({ length: 48 }, (_, k) => 8.5 + 15 * k);

/** Пружина и закладка: украшение страницы, нажимать на них нечего. */
export function NotebookEdge() {
  return (
    <>
      <div className="moin-binding" aria-hidden="true">
        <svg focusable="false" width="720" height="39" viewBox="0 -15 720 39">
          <defs>
            <linearGradient id="nb-cut-edge" x2="0" y2="1">
              <stop stopOpacity=".38" style={{ stopColor: "var(--nb-1)" }} />
              <stop offset=".48" stopOpacity=".28" style={{ stopColor: "var(--nb-2)" }} />
              <stop offset=".81" stopOpacity=".62" style={{ stopColor: "var(--nb-3)" }} />
              <stop offset="1" stopOpacity=".9" style={{ stopColor: "var(--nb-3)" }} />
            </linearGradient>
            <radialGradient id="nb-punch" cx=".62" cy=".03" r="1">
              <stop style={{ stopColor: "var(--nb-4)" }} />
              <stop offset=".44" style={{ stopColor: "var(--nb-5)" }} />
              <stop offset=".88" style={{ stopColor: "var(--nb-6)" }} />
              <stop offset="1" style={{ stopColor: "var(--nb-7)" }} />
            </radialGradient>
            <linearGradient id="nb-rear-wire" gradientUnits="userSpaceOnUse" x1="1" x2="4.4" y1="-10.3" y2="0">
              <stop style={{ stopColor: "var(--nb-8)" }} />
              <stop offset=".42" style={{ stopColor: "var(--nb-9)" }} />
              <stop offset="1" style={{ stopColor: "var(--nb-10)" }} />
            </linearGradient>
            <linearGradient id="nb-wire" gradientUnits="userSpaceOnUse" x1="0" x2="0" y1="-11" y2="16.5">
              <stop style={{ stopColor: "var(--nb-11)" }} />
              <stop offset=".2" style={{ stopColor: "var(--nb-12)" }} />
              <stop offset=".54" style={{ stopColor: "var(--nb-13)" }} />
              <stop offset=".82" style={{ stopColor: "var(--nb-14)" }} />
              <stop offset="1" style={{ stopColor: "var(--nb-15)" }} />
            </linearGradient>
            <linearGradient id="nb-wire-light" gradientUnits="userSpaceOnUse" x1="0" x2="0" y1="-11" y2="15.3">
              <stop stopOpacity=".06" style={{ stopColor: "var(--nb-16)" }} />
              <stop offset=".18" stopOpacity=".64" style={{ stopColor: "var(--nb-16)" }} />
              <stop offset=".55" stopOpacity=".45" style={{ stopColor: "var(--nb-16)" }} />
              <stop offset=".82" stopOpacity=".28" style={{ stopColor: "var(--nb-16)" }} />
              <stop offset="1" stopOpacity="0" style={{ stopColor: "var(--nb-16)" }} />
            </linearGradient>
            <clipPath id="nb-behind-edge">
              <rect x="-5" y="-15" width="13" height="15" />
            </clipPath>
            <clipPath id="nb-on-paper">
              <rect x="-5" y="0" width="15" height="23" />
            </clipPath>
            <filter id="nb-wire-shadow" filterUnits="userSpaceOnUse" x="-4" y="-4" width="15" height="27" colorInterpolationFilters="sRGB">
              <feGaussianBlur stdDeviation=".9" />
            </filter>
            <path id="nb-front-curve" d="M1.99 -10.16C.65 -10.68 -.26 -6.03 -.68 -.12C-1 4.44 -1.34 11.55 -.63 15.92" />
            <g id="nb-loop">
              <g clipPath="url(#nb-on-paper)" fill="none" strokeLinecap="round" filter="url(#nb-wire-shadow)" style={{ stroke: "var(--nb-17)" }}>
                <path d="M.95 -.7C1.37 4.02 1.14 9.17 .88 14.33" strokeWidth="2.8" style={{ opacity: "var(--nb-o1)" }} />
                <path d="M1.8 .3L4.75 1.1" strokeWidth="1.8" style={{ opacity: "var(--nb-o2)" }} />
              </g>
              <ellipse cy="14.48" rx="3.6" ry="3.67" fill="url(#nb-cut-edge)" />
              <ellipse cx="-.07" cy="14.23" rx="2.97" ry="3.08" fill="url(#nb-punch)" />
              <path d="M-1.88 16.38Q-.11 18.07 1.91 16.69" fill="none" strokeOpacity=".44" strokeWidth=".34" strokeLinecap="round" style={{ stroke: "var(--nb-3)" }} />
              <g fill="none" strokeLinecap="round" clipPath="url(#nb-behind-edge)">
                <path d="M1.42 -10.14C2.95 -11.42 3.98 -7.76 4.24 .76" strokeWidth="2.45" style={{ stroke: "var(--nb-18)" }} />
                <path d="M1.44 -10.18C2.85 -11.33 3.76 -7.63 3.99 .76" stroke="url(#nb-rear-wire)" strokeWidth="1.55" />
              </g>
              <g fill="none" strokeLinecap="round">
                <use href="#nb-front-curve" strokeWidth="2.62" style={{ stroke: "var(--nb-19)" }} />
                <use href="#nb-front-curve" stroke="url(#nb-wire)" strokeWidth="1.94" transform="translate(-.14 -.11)" />
                <path d="M1.75 -10.5C.2 -10.76 -.67 -5.84 -1.06 -.22C-1.39 4.66 -1.7 11.27 -1.06 15.77" stroke="url(#nb-wire-light)" strokeWidth=".71" />
              </g>
            </g>
          </defs>
          {LOOPS.map((x) => (
            <use key={x} href="#nb-loop" x={x} />
          ))}
        </svg>
      </div>

      <svg aria-hidden="true" focusable="false" width="26" height="82" viewBox="0 -6 26 82" className="moin-ribbon">
        <defs>
          <path id="nb-ribbon-face" d="M6.12 69.58C6.45 55.77 5.78 35.53 6.05 16.23
                   C6.16 8.72 5.87 2.67 7.01 -.36C7.62 -2.08 8.55 -2.6 10.37 -2.74
                   C13.43 -2.94 18.12 -2.91 20.04 -2.51C19.42 -1.52 19.68 .71 19.46 3.47
                   C18.97 10.1 19.2 20.31 19.09 30.82C18.93 46.5 18.73 57.93 19.25 69.96
                   L12.64 63.42Z" />
          <linearGradient id="nb-ribbon-turn" gradientUnits="userSpaceOnUse" x1="0" x2="0" y1="-2.7" y2=".6">
            <stop style={{ stopColor: "var(--nb-20)" }} />
            <stop offset=".56" style={{ stopColor: "var(--nb-21)" }} />
            <stop offset="1" style={{ stopColor: "var(--nb-22)" }} />
          </linearGradient>
          <linearGradient id="nb-satin" gradientUnits="userSpaceOnUse" x1="5.8" x2="19.65">
            <stop style={{ stopColor: "var(--nb-23)" }} />
            <stop offset=".13" style={{ stopColor: "var(--nb-24)" }} />
            <stop offset=".34" style={{ stopColor: "var(--nb-25)" }} />
            <stop offset=".56" style={{ stopColor: "var(--nb-26)" }} />
            <stop offset=".79" style={{ stopColor: "var(--nb-27)" }} />
            <stop offset=".92" style={{ stopColor: "var(--nb-28)" }} />
            <stop offset="1" style={{ stopColor: "var(--nb-23)" }} />
          </linearGradient>
          <linearGradient id="nb-satin-sheen" gradientUnits="userSpaceOnUse" x1="11.5" y1="-3" x2="18" y2="71">
            <stop stopOpacity=".2" style={{ stopColor: "var(--nb-29)" }} />
            <stop offset=".038" stopOpacity=".1" style={{ stopColor: "var(--nb-29)" }} />
            <stop offset=".082" stopOpacity=".22" style={{ stopColor: "var(--nb-30)" }} />
            <stop offset=".16" stopOpacity=".02" style={{ stopColor: "var(--nb-30)" }} />
            <stop offset=".34" stopOpacity=".14" style={{ stopColor: "var(--nb-30)" }} />
            <stop offset=".55" stopOpacity=".12" style={{ stopColor: "var(--nb-29)" }} />
            <stop offset=".73" stopOpacity=".11" style={{ stopColor: "var(--nb-30)" }} />
            <stop offset=".93" stopOpacity=".05" style={{ stopColor: "var(--nb-29)" }} />
            <stop offset="1" stopOpacity=".12" style={{ stopColor: "var(--nb-30)" }} />
          </linearGradient>
          <pattern id="nb-weave" width="1.6" height="1.6" patternUnits="userSpaceOnUse">
            <path d="M.27 0v1.6M1.08 0v1.6" strokeOpacity=".14" strokeWidth=".29" style={{ stroke: "var(--nb-30)" }} />
            <path d="M.28 .29h.72M1.08 1.09h.72M0 1.09h.2" strokeOpacity=".19" strokeWidth=".32" style={{ stroke: "var(--nb-29)" }} />
          </pattern>
          <clipPath id="nb-ribbon-paper">
            <rect y="0" width="26" height="76" />
          </clipPath>
          <filter id="nb-ribbon-shadow" filterUnits="userSpaceOnUse" x="0" y="-6" width="26" height="82" colorInterpolationFilters="sRGB">
            <feGaussianBlur stdDeviation="1.65" />
          </filter>
        </defs>
        <g clipPath="url(#nb-ribbon-paper)">
          <use href="#nb-ribbon-face" transform="translate(1.4 1.8)" filter="url(#nb-ribbon-shadow)" style={{ fill: "var(--nb-17)", opacity: "var(--nb-o3)" }} />
        </g>
        <path d="M10.37 -2.74C13.43 -2.94 18.12 -2.91 20.04 -2.51C21.08 -2.3 21.43 -1.34 21.61 0H8.65Z" fill="url(#nb-ribbon-turn)" />
        <use href="#nb-ribbon-face" fill="url(#nb-satin)" />
        <use href="#nb-ribbon-face" fill="url(#nb-satin-sheen)" />
        <use href="#nb-ribbon-face" fill="url(#nb-weave)" />
        <path d="M7.05 67.71C7.22 50.72 6.68 32.72 6.84 16.19C6.9 9.29 6.77 3.21 7.77 .4C8.39 -1.38 9.32 -1.86 11.02 -2
                 C13.4 -2.18 16.78 -2.12 18.53 -1.97M19.13 -1.57C18.58 2.04 18.52 8.2 18.47 16.35
                 C18.52 35.45 17.88 52.3 18.47 67.96" fill="none" strokeOpacity=".26" strokeWidth=".42" strokeLinecap="round" style={{ stroke: "var(--nb-29)" }} />
        <path d="M6.35 68.99L12.64 63.14L18.9 69.44" fill="none" strokeOpacity=".27" strokeWidth=".42" style={{ stroke: "var(--nb-30)" }} />
      </svg>
    </>
  );
}
