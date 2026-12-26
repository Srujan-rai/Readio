import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { test } from "node:test";
import type { Pack } from "../../../packages/types/src/index.ts";

const root = new URL("../../../packs/", import.meta.url);

for (const folder of readdirSync(root)) {
  const pack: Pack = JSON.parse(readFileSync(new URL(`${folder}/pack.json`, root), "utf8"));

  test(`${folder}: every answer is inside the pages the reader was given`, () => {
    assert.equal(pack.id, folder);
    for (const { id, pages, correction, readAloud } of pack.missions) {
      assert.ok(readAloud.page >= pages[0] && readAloud.page <= pages[1], id);
      if (!correction) continue;
      const event = pack.events.find((entry) => entry.id === correction.eventId);
      assert.ok(event && event.pages[0] >= pages[0] && event.pages[1] <= pages[1], id);
      assert.deepEqual(correction.cards.filter((card) => card.eventId === correction.eventId).length, 1, id);
    }
  });
}
