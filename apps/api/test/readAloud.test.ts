import assert from "node:assert/strict";
import { test } from "node:test";
import { createReadAloudHandler } from "../../../supabase/functions/_shared/readAloud.ts";
import { fakeDeps, pack } from "./fakes.ts";

function setup(heard: string, allow = async () => true) {
  const asked: string[] = [];
  const { deps, saves } = fakeDeps({ transcribe: async (_, language) => (asked.push(language), heard) }, { allow });
  const send = async (fields: Record<string, string> = {}) => {
    const form = new FormData();
    for (const [name, value] of Object.entries({ packId: pack.id, missionId: "m2", ...fields })) form.set(name, value);
    form.set("audio", new File(["x"], "a.m4a", { type: "audio/mp4" }));
    const response = await createReadAloudHandler(deps)(new Request("http://local", { method: "POST", body: form }));
    return { status: response.status, body: await response.json() };
  };
  return { asked, saves, send };
}

test("reading the line from the book earns the bonus", async () => {
  const { asked, saves, send } = setup("All day Mini works angrily, and Lalita stays tied up.");
  assert.deepEqual((await send()).body, { heard: true, passed: true, points: 8, saved: true });
  assert.deepEqual(asked, ["en-IN"]);
  assert.deepEqual(saves, [{ packId: pack.id, missionId: "m2", pages: 4, proof: "readAloud", points: 8 }]);
});

test("7 words in 10 are enough, and fewer are not", async () => {
  assert.equal((await setup("all day mini works angrily and lalita").send()).body.passed, true);
  const { saves, send } = setup("all day mini works angrily");
  assert.deepEqual((await send()).body, { heard: true, passed: false, points: 0, saved: false });
  assert.equal(saves.length, 0);
});

test("silence is not a failed reading", async () => {
  assert.deepEqual((await setup("").send()).body, { heard: false, passed: false, points: 0, saved: false });
});

test("limits and bad requests stop it before Sarvam", async () => {
  const limited = setup("x", async () => false);
  assert.equal((await limited.send()).status, 429);
  const wrong = setup("x");
  assert.equal((await wrong.send({ missionId: "m9" })).status, 400);
  assert.equal(limited.asked.length + wrong.asked.length, 0);
});
