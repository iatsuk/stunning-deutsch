// Тема страницы курса: светлый блокнот или тёмная папка дела. Игрок выбирает её сам или доверяет
// системе; сайт за пределами курса остаётся тёмным.

export type ThemeChoice = "system" | "light" | "dark";
export type Theme = "light" | "dark";

/** Выбор темы в хранилище браузера. */
export const THEME_KEY = "sd-moin-theme";
/** Запрос темы системы. */
export const DARK_QUERY = "(prefers-color-scheme: dark)";

/** Выбор из хранилища; без выбора или с неизвестным значением — как в системе. */
export function parseChoice(raw: string | null): ThemeChoice {
  return raw === "light" || raw === "dark" ? raw : "system";
}

/** Тема, которую видит игрок: его выбор, а при «как в системе» — тема системы. */
export function resolveTheme(choice: ThemeChoice, systemDark: boolean): Theme {
  return choice === "system" ? (systemDark ? "dark" : "light") : choice;
}

/** Выбор игрока из хранилища. */
export function readChoice(): ThemeChoice {
  try {
    return parseChoice(localStorage.getItem(THEME_KEY));
  } catch {
    return "system";
  }
}

export function saveChoice(choice: ThemeChoice) {
  try {
    localStorage.setItem(THEME_KEY, choice);
  } catch {
    // Без хранилища выбор живёт до перезагрузки.
  }
}

/** Тёмная ли сейчас тема системы. */
export const systemDark = () => typeof matchMedia === "function" && matchMedia(DARK_QUERY).matches;
