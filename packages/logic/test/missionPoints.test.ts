import assert from "node:assert/strict";
import { test } from "node:test";
import { missionPoints } from "../src/index.ts";

test("full proof earns 10 points for each page", () => {
  const pages: [number, number] = [14, 17];
  const total = missionPoints(pages, "correction") + missionPoints(pages, "question") + missionPoints(pages, "readAloud");
  assert.equal(total, 40);
});

test("a second try or a picture card earns half of the correction share", () => {
  assert.equal(missionPoints([2, 13], "correction"), 72);
  assert.equal(missionPoints([2, 13], "correctionWithHelp"), 36);
});
