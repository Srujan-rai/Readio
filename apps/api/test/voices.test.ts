import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { test } from "node:test";
import type { Pack } from "../../../packages/types/src/index.ts";
import { voiceLines } from "../voices/voiceLines.ts";

for (const id of ["pottering-pig", "ammachis-amazing-machines", "mouse-in-the-house"]) {
  test(`${id} has an up-to-date voice file for every first line`, () => {
    const folder = new URL(`../../../packs/${id}/`, import.meta.url);
    const pack: Pack = JSON.parse(readFileSync(new URL("pack.json", folder), "utf8"));
    const spoken = JSON.parse(readFileSync(new URL("voice/lines.json", folder), "utf8"));
    const lines = voiceLines(pack);
    assert.deepEqual(spoken, Object.fromEntries(lines.map(({ file, text }) => [file, text])));
    for (const { file } of lines) assert.ok(existsSync(new URL(`voice/${file}`, folder)), file);
  });
}
