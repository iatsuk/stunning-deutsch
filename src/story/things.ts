// Рисунки предметов к значениям игр. Рисунок стоит рядом со словом и не заменяет его: читает игрок слово,
// а рисунок помогает узнать вещь. Одно и то же значение везде с одним рисунком.

/** Значение игры по-немецки → файл в public/story-img/things/ без расширения. */
export const THINGS: Record<string, string> = {
  "der Pinsel": "pinsel",
  "der Kuchen": "kuchen",
  "die Farbe": "farbe",
  "mit dem Fahrrad": "fahrrad",
  "mit dem Auto": "auto",
  "zu Fuß": "zu-fuss",
  "mit dem Bus": "bus",
  "der Strandball": "strandball",
  "das Foto": "foto",
  "der Teebeutel": "teebeutel",
  "der Anhänger": "anhaenger",
  "der Kassenbon": "kassenbon",
  "das Schild": "schild",
  "die Gitarre": "gitarre",
  "die Blumen": "blumen",
  "die Tasche": "tasche",
};

/** Рисунок к значению: путь от корня сайта или ничего, если рисунка нет. */
export function thing(de: string): string | undefined {
  return THINGS[de] && `story-img/things/${THINGS[de]}.webp`;
}
