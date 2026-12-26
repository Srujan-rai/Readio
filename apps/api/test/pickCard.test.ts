import assert from "node:assert/strict";
import { test } from "node:test";
import { createPickCardHandler } from "../../../supabase/functions/_shared/pickCard.ts";
import { fakeDeps, pack } from "./fakes.ts";

function setup() {
  const { deps, saves } = fakeDeps({ speak: async () => "bXAz" });
  const send = async (fields: Record<string, unknown> = {}) => {
    const body = JSON.stringify({ packId: pack.id, missionId: "m2", language: "en-IN", eventId: "cat-breaks-pots", ...fields });
    const response = await createPickCardHandler(deps)(new Request("http://local", { method: "POST", body }));
    return { status: response.status, body: await response.json() };
  };
  return { saves, send };
}

test("the right card earns half and leads to the question", async () => {
  const { saves, send } = setup();
  assert.deepEqual((await send()).body, {
    heard: true, eventId: "cat-breaks-pots", action: "scared",
    replyText: "Oh! So that is who it was! Why did Mini change his mind about me?",
    speech: "bXAz", newWords: ["pottery"], next: "continue", points: 12, saved: true,
  });
  assert.deepEqual(saves, [{ packId: pack.id, missionId: "m2", pages: 4, proof: "correction", points: 12 }]);
});

test("the wrong card sends the reader back to the book", async () => {
  const { saves, send } = setup();
  const { body } = await send({ eventId: null });
  assert.deepEqual([body.eventId, body.next, body.points, body.saved], [null, "goodnight", 0, false]);
  assert.match(body.replyText, /page 15/);
  assert.equal(saves.length, 0);
});

test("only the two cards can be picked", async () => {
  for (const fields of [{ eventId: "mini-unties-lalita" }, { eventId: 5 }, { missionId: "m3" }, { language: "xx" }, { packId: "__proto__" }]) {
    assert.equal((await setup().send(fields)).status, 400, JSON.stringify(fields));
  }
});
