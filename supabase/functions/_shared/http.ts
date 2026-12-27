import type { ApiError, Language, LocalText, Mission, Pack, TalkReply } from "../../../packages/types/src/index.ts";
import type { Credit } from "./credits.ts";
import { LINES } from "./lines.ts";
import type { Sarvam } from "./sarvam.ts";

const LANGUAGES: Language[] = ["en-IN", "hi-IN", "kn-IN"];
const MAX_AUDIO_BYTES = 3_000_000;
const MAX_BODY_BYTES = MAX_AUDIO_BYTES + 100_000;

const CORS = {
  "access-control-allow-origin": "*",
  "access-control-allow-headers": "authorization, apikey, content-type, x-client-info",
  "access-control-allow-methods": "POST, OPTIONS",
};

export type Deps = {
  sarvam: Sarvam;
  packs: Record<string, Pack>;
  allow: (request: Request) => Promise<boolean>;
  saveCredit: (request: Request, credit: Credit) => Promise<boolean>;
};

export type Chosen = { pack: Pack; mission: Mission };

export class RequestError extends Error {
  readonly code: ApiError["error"];

  constructor(code: ApiError["error"] = "bad_request") {
    super(code);
    this.code = code;
  }
}

// Counts bytes as they arrive, because the content-length header can be missing or wrong.
async function readBody(request: Request): Promise<Blob> {
  const chunks: Uint8Array<ArrayBuffer>[] = [];
  let size = 0;
  const reader = request.body?.getReader();
  while (reader) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > MAX_BODY_BYTES) {
      await reader.cancel();
      throw new RequestError();
    }
    chunks.push(value);
  }
  return new Blob(chunks);
}

export async function readForm(request: Request): Promise<FormData> {
  const headers = { "content-type": request.headers.get("content-type") ?? "" };
  return new Response(await readBody(request), { headers }).formData();
}

export async function readJson(request: Request): Promise<Record<string, unknown>> {
  const body: unknown = JSON.parse(await (await readBody(request)).text());
  if (typeof body !== "object" || body === null) throw new RequestError();
  return body as Record<string, unknown>;
}

export function findMission(packs: Record<string, Pack>, packId: unknown, missionId: unknown): Chosen {
  const pack = typeof packId === "string" && Object.hasOwn(packs, packId) ? packs[packId] : undefined;
  const mission = pack?.missions.find(({ id }) => id === missionId);
  if (!pack || !mission) throw new RequestError();
  return { pack, mission };
}

// Phones and browsers use many names for these two formats, and Sarvam refuses most of them.
function soundType(type: string): string {
  const [name = ""] = type.toLowerCase().split(";");
  if (/^audio\/(x-)?(m4a|mp4a-latm)$/.test(name)) return "audio/mp4";
  return name === "video/webm" ? "audio/webm" : name;
}

export function readAudio(form: FormData): File {
  const audio = form.get("audio");
  if (!(audio instanceof File) || audio.size === 0 || audio.size > MAX_AUDIO_BYTES) throw new RequestError();
  const type = soundType(audio.type);
  if (!type.startsWith("audio/")) throw new RequestError();
  return new File([audio], "answer", { type });
}

// Only languages whose every spoken line has been checked are allowed.
export function readLanguage(value: unknown, { correction, question }: Mission): Language {
  const language = LANGUAGES.find((known) => known === value);
  if (!language) throw new RequestError();
  const texts: LocalText[] = [question.text, ...Object.values(LINES)];
  if (correction) texts.push(correction.lookAgain, correction.praise);
  if (!texts.every((text) => text[language])) throw new RequestError("language_not_ready");
  return language;
}

export const countPages = ({ pages }: Mission): number => pages[1] - pages[0] + 1;

// Saves points if there are any. A failure is reported as `false` and never stops the reply.
export async function savePoints(
  { saveCredit }: Deps, request: Request, { pack, mission }: Chosen, proof: Credit["proof"], points: number,
): Promise<boolean> {
  if (points === 0) return false;
  const credit = { packId: pack.id, missionId: mission.id, pages: countPages(mission), proof, points };
  return saveCredit(request, credit).catch(() => false);
}

// Speaks the reply and saves its points at the same time.
export async function finishReply(
  deps: Deps, request: Request, chosen: Chosen & { language: Language }, proof: Credit["proof"], outcome: Omit<TalkReply, "speech" | "saved">,
): Promise<TalkReply> {
  const { language, pack } = chosen;
  const [speech, saved] = await Promise.all([
    deps.sarvam.speak(outcome.replyText, language, pack.character.voices[language]).catch(() => null),
    savePoints(deps, request, chosen, proof, outcome.points),
  ]);
  return { ...outcome, speech, saved };
}

type Endpoint<Input, Reply> = {
  name: string;
  allow: Deps["allow"];
  // Checks the request. Must not call Sarvam, because the daily limit is checked after it.
  read: (request: Request) => Promise<Input>;
  run: (input: Input, request: Request) => Promise<Reply>;
};

export function createEndpoint<Input, Reply extends object>({ name, allow, read, run }: Endpoint<Input, Reply>) {
  const send = (status: number, body: Reply | ApiError) => Response.json(body, { status, headers: CORS });

  return async function handle(request: Request): Promise<Response> {
    if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: CORS });
    if (request.method !== "POST") return send(405, { error: "bad_request" });

    let input: Input;
    try {
      input = await read(request);
    } catch (error) {
      return send(400, { error: error instanceof RequestError ? error.code : "bad_request" });
    }

    try {
      if (!(await allow(request))) return send(429, { error: "daily_limit" });
      return send(200, await run(input, request));
    } catch (error) {
      // Log the kind of failure only, never what the reader said.
      console.error(`${name} failed:`, error instanceof Error ? error.name : "unknown", (error as { status?: number }).status ?? "");
      return send(503, { error: "try_again" });
    }
  };
}
