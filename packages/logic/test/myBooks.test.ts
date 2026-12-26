import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import type { Pack } from "../../types/src/index.ts";
import { myBooks, type FinishedMission } from "../src/index.ts";

const load = (id: string): Pack =>
  JSON.parse(readFileSync(new URL(`../../../packs/${id}/pack.json`, import.meta.url), "utf8"));
const books = [load("pottering-pig"), load("mouse-in-the-house")];
const pig = (...missionIds: string[]): FinishedMission[] =>
  missionIds.map((missionId) => ({ packId: "pottering-pig", missionId }));

test("books start as new, with no pages read and no badge", () => {
  assert.deepEqual(myBooks(books, []), [
    { packId: "pottering-pig", title: "The Pottering Pig", status: "new", pagesRead: 0, pagesTotal: 16, badge: null },
    { packId: "mouse-in-the-house", title: "Mouse in the House", status: "new", pagesRead: 0, pagesTotal: 11, badge: null },
  ]);
});

test("one finished mission moves only its own book to reading", () => {
  const [first, second] = myBooks(books, pig("m1"));
  assert.deepEqual([first.status, first.pagesRead, first.badge], ["reading", 12, null]);
  assert.equal(second.status, "new");
});

test("reading every page finishes the book and earns its character as a badge", () => {
  const [book] = myBooks(books, pig("m1", "m2"));
  assert.deepEqual([book.status, book.pagesRead, book.badge], ["finished", 16, { characterId: "lalita", name: "Lalita" }]);
});

test("reading pages again does not count them twice", () => {
  assert.equal(myBooks(books, pig("m1", "m1", "m3"))[0].pagesRead, 16);
  assert.equal(myBooks(books, pig("m1", "m1"))[0].pagesRead, 12);
});

test("missions we no longer have are ignored", () => {
  assert.equal(myBooks(books, [...pig("m99"), { packId: "gone", missionId: "m1" }])[0].status, "new");
});
