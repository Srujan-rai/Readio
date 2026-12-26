import assert from "node:assert/strict";
import { test } from "node:test";
import { createSarvam, SarvamError } from "../../../supabase/functions/_shared/sarvam.ts";

function fakeFetch(replies: { status?: number; body?: unknown }[]) {
  const calls: { url: string; init: RequestInit }[] = [];
  const fetcher = async (url: string | URL | Request, init: RequestInit = {}) => {
    calls.push({ url: String(url), init });
    const { status = 200, body = {} } = replies[Math.min(calls.length, replies.length) - 1]!;
    return new Response(JSON.stringify(body), { status });
  };
  return { calls, fetcher: fetcher as typeof fetch };
}

const make = (fetcher: typeof fetch) => createSarvam({ apiKey: "test-key", fetcher, retryDelayMs: 0 });

test("Hindi and Kannada come back in English, and English readers may mix languages", async () => {
  const { calls, fetcher } = fakeFetch([{ body: { transcript: "x" } }]);
  for (const language of ["hi-IN", "kn-IN", "en-IN"] as const) await make(fetcher).listen(new File(["x"], "a.m4a"), language);
  const sent = (field: string) => calls.map(({ init }) => (init.body as FormData).get(field));
  assert.deepEqual(sent("language_code"), ["hi-IN", "kn-IN", "unknown"]);
  assert.deepEqual(sent("mode"), ["translate", "translate", "transcribe"]);
});

test("listen sends the clip and language to Saaras", async () => {
  const { calls, fetcher } = fakeFetch([{ body: { transcript: " It was the cat. " } }]);
  assert.equal(await make(fetcher).listen(new File(["x"], "a.m4a"), "en-IN"), "It was the cat.");
  const form = calls[0]!.init.body as FormData;
  assert.equal(calls[0]!.url, "https://api.sarvam.ai/speech-to-text");
  assert.equal(form.get("model"), "saaras:v4");
  assert.equal(form.get("language_code"), "unknown");
  assert.equal(new Headers(calls[0]!.init.headers).get("api-subscription-key"), "test-key");
});

test("speak asks Bulbul for an MP3", async () => {
  const { calls, fetcher } = fakeFetch([{ body: { audios: ["bXAz"] } }]);
  assert.equal(await make(fetcher).speak("Hello", "kn-IN", "chaitra_kn_conversation"), "bXAz");
  const body = JSON.parse(calls[0]!.init.body as string);
  assert.equal(body.model, "bulbul:v4-flash");
  assert.equal(body.language_code, "kn-IN");
  assert.equal(body.output_audio_codec, "mp3");
});

test("a busy service is tried once more", async () => {
  const { calls, fetcher } = fakeFetch([{ status: 503 }, { body: { transcript: "hi" } }]);
  assert.equal(await make(fetcher).listen(new File(["x"], "a.m4a"), "en-IN"), "hi");
  assert.equal(calls.length, 2);
});

test("finished credits are not retried", async () => {
  const { calls, fetcher } = fakeFetch([{ status: 402 }]);
  await assert.rejects(make(fetcher).listen(new File(["x"], "a.m4a"), "en-IN"), SarvamError);
  assert.equal(calls.length, 1);
});

test("the writer gets one quick try, because a fixed line can replace it", async () => {
  const { calls, fetcher } = fakeFetch([{ status: 503 }]);
  await assert.rejects(make(fetcher).writeLine("Be Lalita", "It was the cat"), SarvamError);
  assert.equal(calls.length, 1);
  assert.equal(JSON.parse(calls[0]!.init.body as string).model, "sarvam-105b-conversations");
});

test("transcribe keeps the words as they were read", async () => {
  const { calls, fetcher } = fakeFetch([{ body: { transcript: "ललिता" } }]);
  assert.equal(await make(fetcher).transcribe(new File(["x"], "a.m4a"), "hi-IN"), "ललिता");
  const form = calls[0]!.init.body as FormData;
  assert.deepEqual([form.get("language_code"), form.get("mode")], ["hi-IN", "transcribe"]);
});
