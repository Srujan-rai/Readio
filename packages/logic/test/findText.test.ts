import assert from "node:assert/strict";
import { test } from "node:test";
import { findWord, pageHasLine } from "../src/index.ts";

const words = ["husk", "potter", "pottery", "fled", "bougainvillea"];

test("finds the word a reader asked about", () => {
  assert.equal(findWord("Husk.", words), "husk");
  assert.equal(findWord("What does pottery mean?", words), "pottery");
  assert.equal(findWord("bogainvilla", words), "bougainvillea");
});

test("says nothing when the word is not in the book", () => {
  assert.equal(findWord("elephant", words), null);
  assert.equal(findWord("", words), null);
});

const line = "It had two eyes, four feet, and a long tail.";

test("finds the line anywhere on a page, with small reading mistakes", () => {
  assert.ok(pageHasLine(`A drawing of a mouse. It had two eyes, four feat, and a long tail. "Mouse!" said Baby.`, line));
});

test("a page that only shares common words does not match", () => {
  assert.ok(!pageHasLine("It was a long day and two of the cats had four plates. The tail end of it all.", line));
  assert.ok(!pageHasLine("", line));
});
