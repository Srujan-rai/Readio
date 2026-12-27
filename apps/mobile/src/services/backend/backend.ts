import type {
  ApiError, PickCardFields, ReadAloudFields, ReadAloudReply, TalkFields, TalkReply,
} from "@readio/types";
import type { Recording } from "../speech-listener/holdToRecord";

const BASE_URL = "https://eqftcemiyxhjxtwutkgz.supabase.co/functions/v1";
const TIMEOUT_MS = 40_000;

export class BackendError extends Error {
  readonly code: ApiError["error"];

  constructor(code: ApiError["error"]) {
    super(code);
    this.code = code;
  }
}

async function post<Reply>(path: string, body: FormData | string): Promise<Reply> {
  const stop = new AbortController();
  const timer = setTimeout(() => stop.abort(), TIMEOUT_MS);
  try {
    const response = await fetch(`${BASE_URL}/${path}`, { method: "POST", body, signal: stop.signal });
    const reply = await response.json();
    if (!response.ok) throw new BackendError(reply.error ?? "try_again");
    return reply;
  } catch (error) {
    throw error instanceof BackendError ? error : new BackendError("try_again");
  } finally {
    clearTimeout(timer);
  }
}

async function withRecording(fields: Record<string, string | number>, recording: Recording): Promise<FormData> {
  const form = new FormData();
  for (const [name, value] of Object.entries(fields)) form.append(name, String(value));
  form.append("audio", await recording.read(), recording.name);
  return form;
}

export const talk = async (fields: TalkFields, recording: Recording) =>
  post<TalkReply>("talk", await withRecording(fields, recording));

export const readAloud = async (fields: ReadAloudFields, recording: Recording) =>
  post<ReadAloudReply>("read-aloud", await withRecording(fields, recording));

export const pickCard = (fields: PickCardFields) => post<TalkReply>("pick-card", JSON.stringify(fields));
