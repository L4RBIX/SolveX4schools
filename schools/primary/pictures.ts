/**
 * The nine pictures of a primary learner's picture code, index = digit.
 * Shared by the server (roster.ts) and the sign-in pad and printed card, so
 * the card and the pad cannot disagree. None needs U+FE0F.
 */
export const PICTURES = ["🐱", "🐶", "🍎", "⭐", "🚗", "🌸", "🐟", "🎈", "🏠"] as const;
export const PICTURE_CODE_LENGTH = 3;

export const PICTURE_NAMES: { ru: string; kk: string }[] = [
  { ru: "кошка", kk: "мысық" },
  { ru: "собака", kk: "ит" },
  { ru: "яблоко", kk: "алма" },
  { ru: "звезда", kk: "жұлдыз" },
  { ru: "машина", kk: "көлік" },
  { ru: "цветок", kk: "гүл" },
  { ru: "рыбка", kk: "балық" },
  { ru: "шарик", kk: "шар" },
  { ru: "домик", kk: "үй" },
];
