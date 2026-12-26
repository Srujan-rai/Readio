import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import type { Language, Pack } from "../../types/src/index.ts";
import { nextMission } from "../src/index.ts";

const load = (id: string): Pack =>
  JSON.parse(readFileSync(new URL(`../../../packs/${id}/pack.json`, import.meta.url), "utf8"));
const books = ["pottering-pig", "ammachis-amazing-machines", "mouse-in-the-house"].map(load);
const idsOf = (book: Pack) => book.missions.map(({ id }) => ({ packId: book.id, missionId: id }));
const next = (current: string, finished: ReturnType<typeof idsOf>, language: Language = "en-IN") => {
  const found = nextMission(books, current, finished, language);
  return found && [found.packId, found.mission.id];
};

test("a new reader starts at the first mission of the book they picked", () => {
  assert.deepEqual(next("mouse-in-the-house", []), ["mouse-in-the-house", "m1"]);
});

test("the next pages of the same book come first", () => {
  assert.deepEqual(next("pottering-pig", [{ packId: "pottering-pig", missionId: "m1" }]), ["pottering-pig", "m2"]);
});

test("a finished book leads to the next book, and the last book leads back to unread ones", () => {
  assert.deepEqual(next("pottering-pig", idsOf(books[0])), ["ammachis-amazing-machines", "m1"]);
  assert.deepEqual(next("mouse-in-the-house", idsOf(books[2])), ["pottering-pig", "m1"]);
});

test("books without text in the reader's language are skipped", () => {
  const englishOnly = { ...books[1], missions: books[1].missions.map((mission) => ({ ...mission, hook: { "en-IN": "Read" } })) };
  assert.equal(nextMission([englishOnly], englishOnly.id, [], "kn-IN"), null);
  assert.equal(nextMission([englishOnly, books[0]], englishOnly.id, [], "kn-IN")?.packId, "pottering-pig");
});

test("nothing is left when every book is finished", () => {
  assert.equal(next("pottering-pig", books.flatMap(idsOf)), null);
});
