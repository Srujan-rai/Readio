import assert from "node:assert/strict";
import { test } from "node:test";
import { createCreditSaver } from "../../../supabase/functions/_shared/credits.ts";

const credit = { packId: "pottering-pig", missionId: "m2", pages: 4, proof: "correction", points: 24 } as const;

function setup(replies: Record<string, Response>) {
  const calls: { url: string; init: RequestInit }[] = [];
  const fetcher = (async (url: string, init: RequestInit = {}) => {
    calls.push({ url, init });
    return Object.entries(replies).find(([path]) => url.endsWith(path))![1].clone();
  }) as unknown as typeof fetch;
  const save = createCreditSaver({ url: "https://db.test", serviceKey: "service", fetcher });
  const as = (token?: string) => new Request("http://local", { headers: token ? { authorization: `Bearer ${token}` } : {} });
  return { calls, save, as };
}

test("a logged-in reader's points are saved under the account that Supabase confirms", async () => {
  const { calls, save, as } = setup({ "/auth/v1/user": Response.json({ id: "reader-1" }), "/rpc/record_credit": new Response(null, { status: 204 }) });
  assert.equal(await save(as("reader-token"), credit), true);
  assert.equal(new Headers(calls[0]!.init.headers).get("authorization"), "Bearer reader-token");
  assert.deepEqual(JSON.parse(calls[1]!.init.body as string), {
    reader: "reader-1", pack: "pottering-pig", mission: "m2", mission_pages: 4,
    correction_points: 24, question_points: 0, read_aloud_points: 0,
  });
});

test("guests are never saved", async () => {
  const guest = setup({});
  assert.equal(await guest.save(guest.as(), credit), false);
  assert.equal(guest.calls.length, 0);
  const publicKey = setup({ "/auth/v1/user": new Response("", { status: 403 }) });
  assert.equal(await publicKey.save(publicKey.as("public-key"), credit), false);
  assert.equal(publicKey.calls.length, 1);
});

test("a failed save is reported, not hidden", async () => {
  const { save, as } = setup({ "/auth/v1/user": Response.json({ id: "reader-1" }), "/rpc/record_credit": new Response("", { status: 500 }) });
  assert.equal(await save(as("reader-token"), credit), false);
});
