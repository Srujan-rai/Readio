import type { Language, Mission, Pack } from "../../types/src/index.ts";

export type FinishedMission = { packId: string; missionId: string };

// The next pages to read: first the rest of this book, then the other books in order.
// Null when the reader has finished everything we have in their language.
export function nextMission(
  books: Pack[],
  currentPackId: string,
  finished: FinishedMission[],
  language: Language,
): { packId: string; mission: Mission } | null {
  const current = Math.max(0, books.findIndex(({ id }) => id === currentPackId));
  for (const book of [...books.slice(current), ...books.slice(0, current)]) {
    const mission = book.missions.find(({ id, hook }) =>
      hook[language] && !finished.some((done) => done.packId === book.id && done.missionId === id));
    if (mission) return { packId: book.id, mission };
  }
  return null;
}
