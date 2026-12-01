// Тема страницы курса: светлый блокнот или тёмная папка дела. Игрок выбирает её сам или доверяет
// системе; сайт за пределами курса остаётся тёмным.

export type ThemeChoice = "system" | "light" | "dark";
export type Theme = "light" | "dark";

/** Выбор темы в хранилище браузера. */
export const THEME_KEY = "sd-moin-theme";

/** Выбор из хранилища; без выбора или с неизвестным значением — тёмная тема. */
export function parseChoice(raw: string | null): ThemeChoice {
  return raw === "system" || raw === "light" || raw === "dark" ? raw : "dark";
}

/** Тема, которую видит игрок: его выбор, а при «как в системе» — тема системы. */
export function resolveTheme(choice: ThemeChoice, systemDark: boolean): Theme {
  return choice === "system" ? (systemDark ? "dark" : "light") : choice;
}

/** Тема страницы курса сейчас: выбор из хранилища и тема системы. */
export function currentTheme(): Theme {
  let raw: string | null = null;
  try {
    raw = localStorage.getItem(THEME_KEY);
  } catch {
    // Без хранилища — тема по умолчанию.
  }
  const systemDark = typeof matchMedia === "function" && matchMedia("(prefers-color-scheme: dark)").matches;
  return resolveTheme(parseChoice(raw), systemDark);
}
