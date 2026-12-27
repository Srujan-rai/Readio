import assert from "node:assert/strict";
import { test } from "node:test";
import { addPoints, finishedMissions, missionTotal, totalPoints, type Scores } from "../src/features/shared/scores.ts";

test("points add up over the proofs of one mission", () => {
  let scores: Scores = addPoints({}, "pig", "m2", "correction", 24);
  scores = addPoints(scores, "pig", "m2", "question", 8);
  assert.equal(missionTotal(scores, "pig", "m2"), 32);
  assert.equal(totalPoints(addPoints(scores, "mouse", "m1", "readAloud", 14)), 46);
});

test("a repeat keeps the best result and never adds to it", () => {
  const first = addPoints({}, "pig", "m2", "correction", 12);
  const better = addPoints(first, "pig", "m2", "correction", 24);
  assert.equal(totalPoints(better), 24);
  assert.equal(totalPoints(addPoints(better, "pig", "m2", "correction", 12)), 24);
});

test("a mission is finished only when it has a point", () => {
  assert.deepEqual(finishedMissions(addPoints({}, "pig", "m2", "question", 0)), []);
  assert.deepEqual(finishedMissions(addPoints({}, "pig", "m2", "question", 8)), [{ packId: "pig", missionId: "m2" }]);
});
