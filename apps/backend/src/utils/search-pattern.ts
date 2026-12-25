// ড়, ঢ় and য় can each be typed as one character or as letter + dot; keyboards differ, and so
// do the stored texts.
const DOTTED = [
  ['\u09DC', '\u09A1\u09BC'],
  ['\u09DD', '\u09A2\u09BC'],
  ['\u09DF', '\u09AF\u09BC'],
];

// Regex source that finds the text literally ("(" or "?" must not become a broken regex)
// and matches either spelling of the dotted letters.
export const searchPattern = (text: unknown): string =>
  DOTTED.reduce(
    (pattern, [single, pair]) =>
      pattern
        .replaceAll(pair, single)
        .replaceAll(single, `(?:${single}|${pair})`),
    String(text ?? '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&'),
  );
