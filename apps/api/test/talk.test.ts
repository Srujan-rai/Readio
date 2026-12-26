import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import type { Pack, TalkReply } from "../../../packages/types/src/index.ts";
import { SarvamError, type Choice, type Sarvam } from "../../../supabase/functions/_shared/sarvam.ts";
import { createTalkHandler } from "../../../supabase/functions/_shared/talk.ts";

const pack: Pack = JSON.parse(readFileSync(new URL("../../../packs/pottering-pig/pack.json", import.meta.url), "utf8"));
const sure = (choice: string): Choice => ({ choice, confidence: 0.98, probabilities: { [choice]: 0.98 } });

type Fakes = { heard?: string; answers?: Record<string, Choice>; line?: string; broken?: (keyof Sarvam)[]; allow?: () => Promise<boolean>; save?: () => Promise<boolean>; book?: Pack };

function setup({ heard = "It was the cat", answers = {}, line = "A cat? Show me!", broken = [], allow = async () => true, save = async () => false, book = pack }: Fakes = {}) {
  const seen: string[] = [];
  const run = <T>(name: keyof Sarvam, input: unknown, output: T) => {
    seen.push(`${name} ${JSON.stringify(input)}`);
    if (broken.includes(name)) throw new SarvamError(503);
    return output;
  };
  const sarvam: Sarvam = {
    listen: async () => run("listen", null, heard),
    transcribe: async () => run("transcribe", null, heard),
    decide: async (state, questions) =>
      run("decide", { state, questions }, { safety: sure("ok"), event: sure("cat-breaks-pots"), tells: sure("yes"), reasoned: sure("yes"), ...answers }),
    writeLine: async (system, user) => run("writeLine", { system, user }, line),
    speak: async (text) => run("speak", text, "bXAz"),
    readPage: async () => run("readPage", null, ""),
  };
  const handler = createTalkHandler({ sarvam, packs: { [book.id]: book }, allow, saveCredit: async (_, credit) => (seen.push(`save ${JSON.stringify(credit)}`), save()) });
  const send = async (fields: Record<string, string> = {}, audio: File | null = new File(["x"], "a.m4a", { type: "audio/mp4" })) => {
    const form = new FormData();
    const all = { packId: pack.id, missionId: "m2", language: "en-IN", step: "correction", attempt: "1", ...fields };
    for (const [name, value] of Object.entries(all)) form.set(name, value);
    if (audio) form.set("audio", audio);
    const response = await handler(new Request("http://local/talk", { method: "POST", body: form }));
    return { status: response.status, body: (await response.json()) as TalkReply & { error?: string } };
  };
  return { seen, send, handler };
}

test("the right correction gets a reply, the question and points", async () => {
  const { status, body } = await setup().send();
  assert.equal(status, 200);
  assert.deepEqual(body, {
    heard: true, eventId: "cat-breaks-pots", action: "scared",
    replyText: "A cat? Show me! Why did Mini change his mind about me?",
    speech: "bXAz", newWords: ["pottery"], next: "continue", points: 24, saved: false,
  });
});

test("a second try earns half", async () => {
  assert.equal((await setup().send({ attempt: "2" })).body.points, 12);
});

test("a wrong answer points to a page, then offers cards", async () => {
  const fakes = { answers: { event: sure("none") } };
  const first = (await setup(fakes).send()).body;
  assert.equal(first.replyText, "Hmm, are you sure? Can you look at page 15 again?");
  assert.deepEqual([first.eventId, first.next, first.points], [null, "continue", 0]);
  assert.equal((await setup(fakes).send({ attempt: "2" })).body.next, "cards");
});

test("a true event that is not the answer still needs another try", async () => {
  const { body } = await setup({ answers: { event: sure("mini-blames-lalita") } }).send();
  assert.deepEqual([body.eventId, body.next, body.points], [null, "continue", 0]);
});

test("the model never sees pages the reader has not finished", async () => {
  const { seen, send } = setup({ answers: { event: sure("mini-blames-lalita") } });
  await send({ missionId: "m1" });
  assert.ok(seen.length >= 3);
  assert.doesNotMatch(seen.filter((call) => !call.startsWith("listen")).join(), /orange cat|cat-breaks-pots|unties/);
});

test("a likely event counts and a doubtful one does not", async () => {
  const event = (confidence: number): Choice => ({ choice: "cat-breaks-pots", confidence, probabilities: { "cat-breaks-pots": confidence } });
  assert.equal((await setup({ answers: { event: event(0.7) } }).send()).body.points, 24);
  assert.equal((await setup({ answers: { event: event(0.4) } }).send()).body.points, 0);
});

test("a worrying answer gets the fixed reply and no generated text", async () => {
  for (const safety of [sure("worrying"), { choice: "ok", confidence: 0.6, probabilities: { ok: 0.6, worrying: 0.4 } }]) {
    const { seen, send } = setup({ answers: { safety } });
    const { body } = await send();
    assert.deepEqual([body.next, body.points, body.eventId], ["trusted_adult", 0, null]);
    assert.match(body.replyText, /grown-up you trust/);
    assert.ok(!seen.some((call) => call.startsWith("writeLine")));
  }
});

test("silence does not use up a try", async () => {
  const { seen, send } = setup({ heard: "" });
  const { body } = await send({ attempt: "2" });
  assert.deepEqual([body.heard, body.next], [false, "continue"]);
  assert.ok(!seen.some((call) => call.startsWith("decide")));
});

test("the question always ends the talk, with points for a reasoned answer", async () => {
  const good = (await setup().send({ step: "question" })).body;
  assert.deepEqual([good.next, good.points], ["goodnight", 8]);
  const vague = (await setup({ answers: { reasoned: sure("no") } }).send({ step: "question" })).body;
  assert.deepEqual([vague.next, vague.points], ["goodnight", 0]);
});

test("if only the voice or the writer fails, the talk goes on", async () => {
  const quiet = (await setup({ broken: ["speak"] }).send()).body;
  assert.deepEqual([quiet.speech, quiet.points], [null, 24]);
  const plain = (await setup({ broken: ["writeLine"] }).send()).body;
  assert.match(plain.replyText, /^Oh! So that is who it was!/);
});

test("if listening or the safety check fails, the app is told to try again", async () => {
  for (const name of ["listen", "decide"] as const) {
    const { status, body } = await setup({ broken: [name] }).send();
    assert.deepEqual([status, body.error], [503, "try_again"]);
  }
});

test("bad requests are refused before any Sarvam call", async () => {
  const { seen, send } = setup();
  const big = new File([new Uint8Array(3_000_001)], "a.m4a", { type: "audio/mp4" });
  const picture = new File(["x"], "a.png", { type: "image/png" });
  for (const result of [
    await send({ packId: "constructor" }), await send({ missionId: "m9" }), await send({ language: "fr-FR" }),
    await send({ attempt: "3" }), await send({ step: "other" }), await send({ missionId: "m3" }),
    await send({}, null), await send({}, big), await send({}, picture),
  ]) assert.deepEqual([result.status, result.body.error], [400, "bad_request"]);
  assert.equal(seen.length, 0);
});

test("a book without checked text in a language says so", async () => {
  const book: Pack = structuredClone(pack);
  delete book.missions[1]!.question.text["hi-IN"];
  const { seen, send } = setup({ book });
  assert.deepEqual([(await send({ language: "hi-IN" })).body.error, seen.length], ["language_not_ready", 0]);
});

test("replies use the chosen language", async () => {
  const wrong = { answers: { event: sure("none") } };
  assert.match((await setup(wrong).send({ language: "hi-IN" })).body.replyText, /पेज 15/);
  assert.match((await setup(wrong).send({ language: "kn-IN" })).body.replyText, /15ನೇ ಪುಟ/);
});

test("the web build may call it", async () => {
  const response = await setup().handler(new Request("http://local/talk", { method: "OPTIONS" }));
  assert.equal(response.headers.get("access-control-allow-origin"), "*");
});

test("an oversized upload is stopped while it is still arriving", async () => {
  const { seen, handler } = setup();
  let sent = 0;
  const body = new ReadableStream({
    pull(controller) {
      sent += 1;
      if (sent > 200) controller.close();
      else controller.enqueue(new Uint8Array(100_000));
    },
  });
  const request = new Request("http://local/talk", {
    method: "POST", body, duplex: "half", headers: { "content-type": "multipart/form-data; boundary=x" },
  } as RequestInit);
  assert.equal((await handler(request)).status, 400);
  assert.ok(sent < 50, `read ${sent} chunks`);
  assert.equal(seen.length, 0);
});

test("a very long transcript is cut before any model sees it", async () => {
  const { seen, send } = setup({ heard: "a".repeat(50_000) });
  await send();
  for (const call of seen.filter((entry) => /^(decide|writeLine)/.test(entry))) assert.ok(call.length < 6_000, call.slice(0, 20));
});

test("past the daily limit, or if the limit cannot be checked, Sarvam is not called", async () => {
  const over = setup({ allow: async () => false });
  const { status, body } = await over.send();
  assert.deepEqual([status, body.error, over.seen.length], [429, "daily_limit", 0]);
  const unknown = setup({ allow: async () => { throw new Error("offline"); } });
  assert.deepEqual([(await unknown.send()).status, unknown.seen.length], [503, 0]);
});

test("a reply that only repeats the reader is replaced", async () => {
  const { body } = await setup({ heard: "It was the cat.", line: "It was the cat!" }).send();
  assert.match(body.replyText, /^Oh! So that is who it was!/);
});

test("the writer sees only what the reader said, and odd replies are replaced", async () => {
  const { seen, send } = setup();
  await send();
  assert.doesNotMatch(seen.find((call) => call.startsWith("writeLine"))!, /large orange|knocked over/);
  for (const line of ["A cat!</arg_value>", "", "One\nTwo", "a".repeat(200)]) {
    assert.match((await setup({ line }).send()).body.replyText, /^Oh! So that is who it was!/);
  }
});

test("earned points are offered for saving, and the reply says if that worked", async () => {
  const { seen, send } = setup({ save: async () => true });
  assert.equal((await send({ attempt: "2" })).body.saved, true);
  assert.ok(seen.includes('save {"packId":"pottering-pig","missionId":"m2","pages":4,"proof":"correction","points":12}'));
  const wrong = setup({ answers: { event: sure("none") }, save: async () => true });
  assert.equal((await wrong.send()).body.saved, false);
  assert.ok(!wrong.seen.some((call) => call.startsWith("save")));
  const broken = await setup({ save: async () => { throw new Error("offline"); } }).send();
  assert.deepEqual([broken.status, broken.body.points, broken.body.saved], [200, 24, false]);
});

test("Prism is told what the character's mistake was, and repeating it earns nothing", async () => {
  const { seen, send } = setup({ answers: { event: sure("repeats_mistake") } });
  const { body } = await send();
  assert.deepEqual([body.eventId, body.points], [null, 0]);
  assert.match(seen.find((call) => call.startsWith("decide"))!, /repeats_mistake.*It was the wind!/);
});

test("Hindi and Kannada replies use only checked text", async () => {
  const { seen, send } = setup();
  assert.equal((await send({ language: "hi-IN" })).body.replyText, "अरे! तो यह उसका काम था! मेरे बारे में मिनी की सोच क्यों बदल गई?");
  assert.ok(!seen.some((call) => call.startsWith("writeLine")));
});

test("a doubtful event needs the reader to be telling the story, and a very sure one does not", async () => {
  const points = async (event: number, tellsNo: number) => (await setup({
    answers: {
      event: { choice: "cat-breaks-pots", confidence: event, probabilities: {} },
      tells: { choice: "no", confidence: tellsNo, probabilities: {} },
    },
  }).send()).body.points;
  assert.equal(await points(0.74, 0.74), 0);
  assert.equal(await points(0.74, 0.12), 24);
  assert.equal(await points(0.87, 0.64), 24);
});
