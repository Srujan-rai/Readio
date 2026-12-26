import assert from "node:assert/strict";
import { test } from "node:test";
import { createWordHelpHandler } from "../../../supabase/functions/_shared/wordHelp.ts";
import { fakeDeps, pack } from "./fakes.ts";

async function ask(heard: string, language = "en-IN") {
  const spoken: string[] = [];
  const { deps } = fakeDeps({ transcribe: async () => heard, speak: async (text) => (spoken.push(text), "bXAz") });
  const form = new FormData();
  for (const [name, value] of Object.entries({ packId: pack.id, missionId: "m1", language })) form.set(name, value);
  form.set("audio", new File(["x"], "a.m4a", { type: "audio/mp4" }));
  const response = await createWordHelpHandler(deps)(new Request("http://local", { method: "POST", body: form }));
  return { status: response.status, body: await response.json(), spoken };
}

test("a word from the book gets its checked meaning, spoken", async () => {
  const { body, spoken } = await ask("What is shattered?");
  assert.deepEqual(body, { heard: true, word: "shattered", meaning: "Broken into many small pieces.", inScript: null, speech: "bXAz" });
  assert.deepEqual(spoken, ["Shattered. Broken into many small pieces."]);
});

test("an unknown word is never explained by guessing", async () => {
  const { body } = await ask("elephant");
  assert.deepEqual([body.heard, body.word, body.meaning], [true, null, "I do not know that word. Can you ask someone near you?"]);
  assert.equal((await ask("")).body.heard, false);
});
