import type { FinishedMission } from "../../../../../packages/logic/src/index.ts";

export type ProofName = "correction" | "question" | "readAloud";
type MissionScore = Partial<Record<ProofName, number>>;
// Best result for each proof, by book and mission.
export type Scores = Record<string, Record<string, MissionScore>>;

const sum = (score: MissionScore) => Object.values(score).reduce((total, points) => total + points, 0);

export function addPoints(scores: Scores, packId: string, missionId: string, proof: ProofName, points: number): Scores {
  const book = scores[packId] ?? {};
  const mission = book[missionId] ?? {};
  const best = Math.max(mission[proof] ?? 0, points);
  return { ...scores, [packId]: { ...book, [missionId]: { ...mission, [proof]: best } } };
}

export const missionTotal = (scores: Scores, packId: string, missionId: string) => sum(scores[packId]?.[missionId] ?? {});

export const totalPoints = (scores: Scores) =>
  Object.values(scores).flatMap((book) => Object.values(book)).reduce((total, mission) => total + sum(mission), 0);

export const finishedMissions = (scores: Scores): FinishedMission[] =>
  Object.entries(scores).flatMap(([packId, book]) =>
    Object.keys(book).filter((missionId) => missionTotal(scores, packId, missionId) > 0).map((missionId) => ({ packId, missionId })));
