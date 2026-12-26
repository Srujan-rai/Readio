import assert from "node:assert/strict";
import { test } from "node:test";
import { createLimiter } from "../../../supabase/functions/_shared/limits.ts";

function setup(answer: Response | Error) {
  const calls: { url: string; init: RequestInit }[] = [];
  const fetcher = (async (url: string, init: RequestInit) => {
    calls.push({ url, init });
    if (answer instanceof Error) throw answer;
    return answer.clone();
  }) as unknown as typeof fetch;
  const allow = createLimiter({ url: "https://db.test", serviceKey: "secret", fetcher });
  const from = (address: string) => allow(new Request("http://local", { headers: { "x-forwarded-for": address } }));
  const sent = (index: number) => JSON.parse(calls[index]!.init.body as string);
  return { calls, from, sent };
}

test("the database decides", async () => {
  assert.equal(await setup(Response.json(true)).from("1.2.3.4"), true);
  assert.equal(await setup(Response.json(false)).from("1.2.3.4"), false);
});

test("the caller's address is never sent, but the same caller gets the same count", async () => {
  const { calls, from, sent } = setup(Response.json(true));
  await from("1.2.3.4, 10.0.0.1");
  await from("1.2.3.4");
  await from("5.6.7.8");
  assert.equal(calls[0]!.url, "https://db.test/rest/v1/rpc/use_talk_call");
  assert.doesNotMatch(JSON.stringify(calls), /1\.2\.3\.4/);
  assert.equal(sent(0).caller_hash, sent(1).caller_hash);
  assert.notEqual(sent(0).caller_hash, sent(2).caller_hash);
});

test("if the count cannot be checked, no credits are spent", async () => {
  await assert.rejects(setup(new Response("", { status: 500 })).from("1.2.3.4"));
  await assert.rejects(setup(new Error("offline")).from("1.2.3.4"));
});
