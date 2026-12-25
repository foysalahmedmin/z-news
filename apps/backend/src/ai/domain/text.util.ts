const LEDE_PARAGRAPHS = 3;
const LEDE_WORDS = 300;

export const cleanText = (text: string): string =>
  text.normalize('NFC').replace(/\s+/g, ' ').trim();

export const countWords = (text: string): number =>
  text.split(/\s+/).filter(Boolean).length;

export const cutWords = (text: string, words: number): string =>
  text.split(' ').slice(0, words).join(' ');

export const ledeOf = (paragraphs: string[]): string =>
  cutWords(paragraphs.slice(0, LEDE_PARAGRAPHS).join(' '), LEDE_WORDS);

// Bangla news often quotes English names, so 30% Bangla letters are enough.
export const detectLanguage = (text: string): string => {
  const letters = text.match(/\p{L}/gu)?.length ?? 0;
  if (!letters) return 'other';
  const bangla = text.match(/[\u0980-\u09FF]/g)?.length ?? 0;
  if (bangla / letters > 0.3) return 'bn';
  const latin = text.match(/\p{Script=Latin}/gu)?.length ?? 0;
  return latin / letters > 0.5 ? 'en' : 'other';
};
