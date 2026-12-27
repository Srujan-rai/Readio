import assert from "node:assert/strict";
import { test } from "node:test";
import type { TalkReply } from "../../../packages/types/src/index.ts";
import { afterReply, startTalk } from "../src/features/(reading)/talk/talkFlow.ts";

const reply = (change: Partial<TalkReply>): TalkReply => ({
  heard: true, eventId: null, action: "listen", replyText: "", speech: null, newWords: [], next: "continue", points: 0, saved: false, ...change,
});
const start = startTalk({ correction: {} });

test("a mission without a mistake starts at the question", () => {
  assert.deepEqual(startTalk({}), { stage: "question", attempt: 1 });
  assert.deepEqual(start, { stage: "correction", attempt: 1 });
});

test("a right correction leads to the question, then to good night", () => {
  const question = afterReply(start, reply({ eventId: "cat" }));
  assert.deepEqual(question, { stage: "question", attempt: 1 });
  assert.equal(afterReply(question, reply({ next: "goodnight" })).stage, "goodnight");
});

test("an unclear correction is tried once more, then picture cards appear", () => {
  const second = afterReply(start, reply({}));
  assert.deepEqual(second, { stage: "correction", attempt: 2 });
  const cards = afterReply(second, reply({ next: "cards" }));
  assert.equal(cards.stage, "cards");
  assert.deepEqual(afterReply(cards, reply({ eventId: "cat" })), { stage: "question", attempt: 1 });
  assert.equal(afterReply(cards, reply({ next: "goodnight" })).stage, "goodnight");
});

test("silence does not use up a try", () => {
  assert.deepEqual(afterReply(start, reply({ heard: false })), start);
  const question = { stage: "question", attempt: 1 } as const;
  assert.deepEqual(afterReply(question, reply({ heard: false })), question);
});

test("a worrying answer stops the talk", () => {
  assert.equal(afterReply(start, reply({ next: "trusted_adult" })).stage, "stopped");
});
