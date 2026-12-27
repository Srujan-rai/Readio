import assert from "node:assert/strict";
import { test } from "node:test";
import { createHoldToRecord } from "../src/services/speech-listener/holdToRecord.ts";

const tick = () => new Promise((resolve) => setTimeout(resolve, 1));

function setup() {
  let time = 0;
  let live = 0;
  let mostLive = 0;
  let kept = 0;
  const recorder = createHoldToRecord({
    shortestMs: 500,
    now: () => time,
    open: async () => {
      await tick();
      return {
        record: () => (live += 1, mostLive = Math.max(mostLive, live)),
        close: async () => {
          await tick();
          if (live > 0) live -= 1;
          kept += 1;
          return { name: "a", read: async () => new Blob(), remove: () => void (kept -= 1) };
        },
      };
    },
  });
  return { recorder, wait: (ms: number) => (time += ms), state: () => ({ live, mostLive, kept }) };
}

test("holding the button gives one recording and turns the microphone off", async () => {
  const { recorder, wait, state } = setup();
  await recorder.start();
  wait(900);
  assert.equal((await recorder.stop())?.name, "a");
  assert.deepEqual(state(), { live: 0, mostLive: 1, kept: 1 });
});

test("a short tap keeps nothing", async () => {
  const { recorder, wait, state } = setup();
  await recorder.start();
  wait(100);
  assert.equal(await recorder.stop(), null);
  assert.deepEqual(state(), { live: 0, mostLive: 1, kept: 0 });
});

test("letting go before the microphone is ready never records", async () => {
  const { recorder, state } = setup();
  const starting = recorder.start();
  assert.equal(await recorder.stop(), null);
  await starting;
  assert.deepEqual(state(), { live: 0, mostLive: 0, kept: 0 });
});

test("quick repeated taps leave no microphone on", async () => {
  const { recorder, wait, state } = setup();
  await Promise.all([recorder.start(), recorder.stop(), recorder.start(), recorder.stop(), recorder.start()]);
  wait(900);
  assert.ok(await recorder.stop());
  assert.deepEqual(state(), { live: 0, mostLive: 1, kept: 1 });
});

test("leaving the screen while talking stops the microphone and deletes the recording", async () => {
  const { recorder, wait, state } = setup();
  await recorder.start();
  wait(900);
  await recorder.discard();
  assert.deepEqual(state(), { live: 0, mostLive: 1, kept: 0 });
});

test("a microphone that fails to open does not block the next try", async () => {
  let isBroken = true;
  const recorder = createHoldToRecord({
    shortestMs: 0,
    open: async () => {
      if (isBroken) throw new Error("busy");
      return { record() {}, close: async () => ({ name: "b", read: async () => new Blob(), remove() {} }) };
    },
  });
  await assert.rejects(recorder.start());
  await recorder.stop();
  isBroken = false;
  await recorder.start();
  assert.equal((await recorder.stop())?.name, "b");
});
