// Checks points, privacy and the leaderboard on the real project with two temporary accounts, then deletes them.
// Needs SUPABASE_URL, SUPABASE_ANON_KEY and SUPABASE_SERVICE_ROLE_KEY. Give an answer clip to test /talk too.
import { readFileSync } from "node:fs";

const url = process.env["SUPABASE_URL"]!;
const anon = process.env["SUPABASE_ANON_KEY"]!;
const service = process.env["SUPABASE_SERVICE_ROLE_KEY"]!;
if (!url || !anon || !service) throw new Error("Supabase settings are missing");

type Reply = { status: number; body: any };

async function call(path: string, { key = anon, token = key, method = "GET", body, headers = {} }: {
  key?: string; token?: string; method?: string; body?: unknown; headers?: Record<string, string>;
} = {}): Promise<Reply> {
  const response = await fetch(url + path, {
    method,
    headers: { apikey: key, authorization: `Bearer ${token}`, "content-type": "application/json", ...headers },
    body: body === undefined ? undefined : JSON.stringify(body),
    signal: AbortSignal.timeout(15_000),
  });
  const text = await response.text();
  return { status: response.status, body: text ? JSON.parse(text) : null };
}

let failures = 0;
function check(name: string, passed: boolean, detail: unknown = "") {
  if (!passed) failures += 1;
  console.log(`${passed ? "PASS" : "FAIL"} ${name}${passed ? "" : ` ${JSON.stringify(detail)}`}`);
}
const refused = ({ status, body }: Reply) => status >= 400 || (Array.isArray(body) && body.length === 0);

const stamp = Date.now().toString(36);
async function createReader(name: string) {
  const email = `${name}-${stamp}@example.com`;
  const password = crypto.randomUUID();
  const created = await call("/auth/v1/admin/users", { key: service, method: "POST", body: { email, password, email_confirm: true } });
  const login = await call("/auth/v1/token?grant_type=password", { method: "POST", body: { email, password } });
  return { id: created.body.id as string, token: login.body.access_token as string, nickname: `${name}-${stamp}` };
}
const record = (reader: string, correction: number, question: number) => call("/rest/v1/rpc/record_credit", {
  key: service, method: "POST",
  body: { reader, pack: "pottering-pig", mission: "m2", mission_pages: 4, correction_points: correction, question_points: question, read_aloud_points: 0 },
});

const readers = await Promise.all([createReader("test-a"), createReader("test-b")]);
const [a, b] = readers as [typeof readers[0], typeof readers[0]];
try {
  const profile = (reader: typeof a, body: unknown) => call("/rest/v1/profiles", { token: reader.token, method: "POST", body });
  check("under-18s cannot join", refused(await profile(a, { nickname: a.nickname, is_adult: false })));
  check("an email cannot be a nickname", refused(await profile(a, { nickname: "me@example.com", is_adult: true })));
  check("a profile cannot be made for someone else", refused(await profile(a, { user_id: b.id, nickname: "stolen", is_adult: true })));
  const joined = await profile(a, { nickname: a.nickname, is_adult: true });
  check("an adult can join", joined.status === 201, joined);
  check("a nickname is used once", refused(await profile(b, { nickname: a.nickname.toUpperCase(), is_adult: true })));
  await profile(b, { nickname: b.nickname, is_adult: true });

  await record(a.id, 24, 0);
  await record(a.id, 12, 8);
  await record(a.id, 24, 8);
  const own = await call("/rest/v1/credits?select=points", { token: a.token });
  check("repeats keep the best score and never add up", own.body?.[0]?.points === 32 && own.body.length === 1, own);

  const other = await call(`/rest/v1/credits?user_id=eq.${a.id}`, { token: b.token });
  check("another reader's points are private", refused(other), other);
  check("another reader's profile is private", refused(await call(`/rest/v1/profiles?user_id=eq.${a.id}`, { token: b.token })));
  const patch = { token: a.token, method: "PATCH", headers: { prefer: "return=representation" } };
  check("points cannot be edited", refused(await call(`/rest/v1/credits?user_id=eq.${a.id}`, { ...patch, body: { correction: 9999 } })));
  check("points cannot be added", refused(await call("/rest/v1/credits", {
    token: a.token, method: "POST", body: { user_id: a.id, pack_id: "x", mission_id: "x", pages: 1, correction: 9999 },
  })));
  check("the save function is closed to readers", refused(await call("/rest/v1/rpc/record_credit", {
    token: a.token, method: "POST",
    body: { reader: a.id, pack: "x", mission: "x", mission_pages: 1, correction_points: 9999, question_points: 0, read_aloud_points: 0 },
  })));

  for (const this_week of [true, false]) {
    const board = await call("/rest/v1/rpc/leaderboard", { method: "POST", body: { this_week } });
    const row = board.body?.find?.((entry: any) => entry.nickname === a.nickname);
    check(`guests see the ${this_week ? "weekly" : "full"} leaderboard`, row?.points === 32 && row?.pages === 4, board);
    check("it shows only place, nickname, points and pages", Object.keys(row ?? {}).sort().join() === "nickname,pages,place,points", row);
  }

  const clip = process.argv[2];
  if (clip) {
    const talk = async (token: string) => {
      const form = new FormData();
      const fields = { packId: "pottering-pig", missionId: "m2", language: "en-IN", step: "correction", attempt: "1" };
      for (const [name, value] of Object.entries(fields)) form.set(name, value);
      form.set("audio", new File([readFileSync(clip)], "clip.mp3", { type: "audio/mpeg" }));
      const response = await fetch(`${url}/functions/v1/talk`, { method: "POST", headers: { apikey: anon, authorization: `Bearer ${token}` }, body: form });
      return (await response.json()) as { points: number; saved: boolean };
    };
    const [reader, guest] = await Promise.all([talk(b.token), talk(anon)]);
    check("a logged-in reader's talk is saved", reader.saved && reader.points === 24, { points: reader.points, saved: reader.saved });
    check("a guest's talk earns points but is not saved", !guest.saved && guest.points === 24, { points: guest.points, saved: guest.saved });
    const saved = await call("/rest/v1/credits?select=points", { token: b.token });
    check("the saved points are there", saved.body?.[0]?.points === 24, saved);
  }
} finally {
  await Promise.all(readers.map(({ id }) => call(`/auth/v1/admin/users/${id}`, { key: service, method: "DELETE" })));
  const board = await call("/rest/v1/rpc/leaderboard", { method: "POST", body: { this_week: false } });
  check("deleting an account removes it everywhere", !JSON.stringify(board.body).includes(stamp), board);
}
console.log(failures ? `${failures} failed` : "all passed");
process.exitCode = failures ? 1 : 0;
