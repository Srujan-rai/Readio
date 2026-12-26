const SHARES = { correction: 0.6, correctionWithHelp: 0.3, question: 0.2, readAloud: 0.2 };

export type Proof = keyof typeof SHARES;

export function missionPoints([first, last]: [first: number, last: number], proof: Proof): number {
  return Math.round(10 * (last - first + 1) * SHARES[proof]);
}
