import { countReadWords, editDistance, splitWords } from "./readingProgress.ts";

const ENOUGH_OF_LINE = 0.8;
const EXTRA_WORDS = 2;

// The word from the list that is closest to something the reader said, or null.
export function findWord(heard: string, words: string[]): string | null {
  let best: { word: string; distance: number } | null = null;
  for (const said of splitWords(heard)) {
    for (const word of words) {
      const distance = editDistance([...said], [...word]);
      const isClose = distance <= Math.floor([...word].length / 4);
      if (isClose && (!best || distance < best.distance)) best = { word, distance };
    }
  }
  return best?.word ?? null;
}

// Looks at one short stretch of the page at a time, so common words spread over a page do not add up to a match.
export function pageHasLine(pageText: string, line: string): boolean {
  const page = splitWords(pageText);
  const { length } = splitWords(line);
  return page.some((_, start) => {
    const stretch = page.slice(start, start + length + EXTRA_WORDS).join(" ");
    return countReadWords(line, stretch) / length >= ENOUGH_OF_LINE;
  });
}
