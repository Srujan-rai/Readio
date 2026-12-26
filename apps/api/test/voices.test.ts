import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { test } from "node:test";
import type { Pack } from "../../../packages/types/src/index.ts";
import { appIndex, BOOKS, voiceLines } from "../voices/voiceLines.ts";

const load = (id: string): Pack => JSON.parse(readFileSync(new URL(`../../../packs/${id}/pack.json`, import.meta.url), "utf8"));

test("the app's list of books and voices is up to date", () => {
  assert.equal(readFileSync(new URL("../../../packs/index.ts", import.meta.url), "utf8"), appIndex(BOOKS.map(load)));
});

for (const id of BOOKS) {
  test(`${id} has an up-to-date voice file for every first line`, () => {
    const folder = new URL(`../../../packs/${id}/`, import.meta.url);
    const pack = load(id);
    const spoken = JSON.parse(readFileSync(new URL("voice/lines.json", folder), "utf8"));
    const lines = voiceLines(pack);
    assert.deepEqual(spoken, Object.fromEntries(lines.map(({ file, text }) => [file, text])));
    for (const { file } of lines) assert.ok(existsSync(new URL(`voice/${file}`, folder)), file);
  });
}
