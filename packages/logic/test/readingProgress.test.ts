import assert from "node:assert/strict";
import { test } from "node:test";
import { countReadWords } from "../src/index.ts";

const line = "Lalita runs past the pots to the cool pond.";

test("a full reading completes the line", () => {
  assert.equal(countReadWords(line, line), 9);
});

test("a close match counts and a wrong word waits", () => {
  assert.equal(countReadWords(line, "lolita runs"), 2);
  assert.equal(countReadWords(line, "lolita runs banana"), 2);
});

test("a new listening session continues from the same word", () => {
  assert.equal(countReadWords(line, "past the pots", 2), 5);
});

test("Hindi and Kannada words match", () => {
  assert.equal(countReadWords("ललिता तालाब तक दौड़ी।", "ललिता तालाब तक दौड़ी"), 4);
  assert.equal(countReadWords("ಲಲಿತಾ ಕೊಳಕ್ಕೆ ಓಡಿದಳು.", "ಲಲಿತಾ ಕೊಳಕ್ಕೆ"), 2);
});
