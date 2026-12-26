import assert from "node:assert/strict";
import { test } from "node:test";
import { createPagePhotoHandler } from "../../../supabase/functions/_shared/pagePhoto.ts";
import { fakeDeps, pack } from "./fakes.ts";

function setup(text: string) {
  let reads = 0;
  const { deps, saves } = fakeDeps({ readPage: async () => (reads += 1, text) });
  const send = async (photo = new File(["x"], "p.jpg", { type: "image/jpeg" })) => {
    const form = new FormData();
    form.set("packId", pack.id);
    form.set("missionId", "m2");
    form.set("photo", photo);
    const response = await createPagePhotoHandler(deps)(new Request("http://local", { method: "POST", body: form }));
    return { status: response.status, body: await response.json() };
  };
  return { saves, send, count: () => reads };
}

test("a photo of the right page earns the same bonus as reading aloud", async () => {
  const { saves, send } = setup("A potter at work. All day Mini works angrily and Lalita stays tied up. Then, Mini hears a noise.");
  assert.deepEqual((await send()).body, { readable: true, passed: true, points: 8, saved: true });
  assert.deepEqual(saves, [{ packId: pack.id, missionId: "m2", pages: 4, proof: "readAloud", points: 8 }]);
});

test("another page or an unreadable photo earns nothing", async () => {
  assert.deepEqual((await setup("One day, Mini comes to work bright and early.").send()).body, { readable: true, passed: false, points: 0, saved: false });
  assert.equal((await setup("").send()).body.readable, false);
});

test("only JPEG and PNG photos are sent to Sarvam", async () => {
  const { send, count } = setup("x");
  assert.equal((await send(new File(["x"], "a.svg", { type: "image/svg+xml" }))).status, 400);
  assert.equal((await send(new File([], "a.jpg", { type: "image/jpeg" }))).status, 400);
  assert.equal(count(), 0);
});
