import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { test } from "node:test";
import type { Language, Pack } from "../../../packages/types/src/index.ts";

const root = new URL("../../../packs/", import.meta.url);

const setup = readFileSync(new URL("../../../supabase/functions/_shared/setup.ts", import.meta.url), "utf8");

for (const folder of readdirSync(root, { withFileTypes: true }).filter((entry) => entry.isDirectory()).map(({ name }) => name)) {
  const pack: Pack = JSON.parse(readFileSync(new URL(`${folder}/pack.json`, root), "utf8"));

  test(`${folder}: every answer is inside the pages the reader was given`, () => {
    assert.equal(pack.id, folder);
    assert.ok(setup.includes(`packs/${folder}/pack.json`), "the functions do not load this book");
    for (const { id, pages, correction, readAloud, newWords } of pack.missions) {
      for (const word of newWords) assert.ok(pack.words.some((entry) => entry.word === word), word);
      assert.ok(readAloud.page >= pages[0] && readAloud.page <= pages[1], id);
      if (!correction) continue;
      const event = pack.events.find((entry) => entry.id === correction.eventId);
      assert.ok(event && event.pages[0] >= pages[0] && event.pages[1] <= pages[1], id);
      assert.deepEqual(correction.cards.filter((card) => card.eventId === correction.eventId).length, 1, id);
    }
  });

  test(`${folder}: a language is either complete or missing`, () => {
    const texts = pack.missions.flatMap(({ hook, correction, question }) => [
      hook, question.text,
      ...(correction ? [correction.wrongIdea, correction.lookAgain, correction.praise, ...correction.cards.map(({ label }) => label)] : []),
    ]);
    for (const language of ["en-IN", "hi-IN", "kn-IN"] satisfies Language[]) {
      const count = texts.filter((text) => text[language]).length;
      assert.ok(count === texts.length || (count === 0 && language !== "en-IN"), `${language}: ${count} of ${texts.length}`);
    }
  });
}
