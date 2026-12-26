import type { Mission, Pack } from "../../types/src/index.ts";
import type { FinishedMission } from "./nextMission.ts";

export type MyBook = {
  packId: string;
  title: string;
  status: "new" | "reading" | "finished";
  pagesRead: number;
  pagesTotal: number;
  // The book's character, collected by reading every page.
  badge: { characterId: string; name: string } | null;
};

// Missions can share pages, so each page counts once.
function countPages(missions: Mission[]): number {
  const pages = new Set<number>();
  for (const { pages: [first, last] } of missions) {
    for (let page = first; page <= last; page += 1) pages.add(page);
  }
  return pages.size;
}

export function myBooks(books: Pack[], finished: FinishedMission[]): MyBook[] {
  return books.map(({ id, title, character, missions }) => {
    const done = missions.filter((mission) =>
      finished.some(({ packId, missionId }) => packId === id && missionId === mission.id));
    const pagesRead = countPages(done);
    const pagesTotal = countPages(missions);
    const isFinished = pagesRead === pagesTotal;
    return {
      packId: id,
      title,
      status: isFinished ? "finished" : pagesRead > 0 ? "reading" : "new",
      pagesRead,
      pagesTotal,
      badge: isFinished ? { characterId: character.id, name: character.name } : null,
    };
  });
}
