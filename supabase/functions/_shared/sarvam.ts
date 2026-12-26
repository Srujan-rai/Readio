import type { Language } from "../../../packages/types/src/index.ts";

const BASE_URL = "https://api.sarvam.ai";
const WRITER_TIMEOUT_MS = 3_000;
const WORTH_RETRYING = [429, 500, 503];

export type Choice = { choice: string; confidence: number; probabilities: Record<string, number> };
export type ChoiceQuestion = { type: "choice"; instructions: string; criteria: Record<string, string> };

export type Sarvam = {
  // English text for Hindi and Kannada speech, because Prism judges English far more reliably.
  listen(audio: File, language: Language): Promise<string>;
  // The exact words, in the language they were read in.
  transcribe(audio: File, language: Language): Promise<string>;
  decide(state: unknown, questions: Record<string, ChoiceQuestion>): Promise<Record<string, Choice>>;
  writeLine(system: string, user: string): Promise<string>;
  speak(text: string, language: Language, speaker: string): Promise<string>;
};

export class SarvamError extends Error {
  readonly status: number;

  // Never carries the request or reply body, because those hold what the reader said.
  constructor(status: number) {
    super(`Sarvam request failed with status ${status}`);
    this.status = status;
  }
}

type Options = { apiKey: string; fetcher?: typeof fetch; retryDelayMs?: number; timeoutMs?: number };

export function createSarvam({ apiKey, fetcher = fetch, retryDelayMs = 400, timeoutMs = 20_000 }: Options): Sarvam {
  async function post(path: string, body: FormData | object, { retry = true, timeout = timeoutMs } = {}): Promise<any> {
    const isForm = body instanceof FormData;
    const response = await fetcher(`${BASE_URL}${path}`, {
      method: "POST",
      headers: { "api-subscription-key": apiKey, ...(isForm ? {} : { "content-type": "application/json" }) },
      body: isForm ? body : JSON.stringify(body),
      signal: AbortSignal.timeout(timeout),
    });
    if (response.ok) return response.json();
    await response.body?.cancel();
    if (!retry || !WORTH_RETRYING.includes(response.status)) throw new SarvamError(response.status);
    await new Promise((resolve) => setTimeout(resolve, retryDelayMs));
    return post(path, body, { retry: false, timeout });
  }

  async function hear(audio: File, languageCode: Language | "unknown", mode: "transcribe" | "translate"): Promise<string> {
    const form = new FormData();
    form.set("file", audio);
    form.set("model", "saaras:v4");
    form.set("language_code", languageCode);
    form.set("mode", mode);
    return (await post("/speech-to-text", form)).transcript.trim();
  }

  return {
    // Left to guess, Saaras sometimes hears short Hindi answers as Gujarati or Punjabi.
    // English is the default choice, so those readers may still answer in another language.
    listen: (audio, language) => (language === "en-IN" ? hear(audio, "unknown", "transcribe") : hear(audio, language, "translate")),

    transcribe: (audio, language) => hear(audio, language, "transcribe"),

    async decide(state, questions) {
      return (await post("/v2/systemone", { model: "sarvam-prism", state, questions })).answers;
    },

    async writeLine(system, user) {
      const reply = await post("/v2/chat/completions", {
        model: "sarvam-105b-conversations",
        messages: [{ role: "system", content: system }, { role: "user", content: user }],
        max_tokens: 100,
      }, { retry: false, timeout: WRITER_TIMEOUT_MS });
      return String(reply.choices[0].message.content ?? "").trim();
    },

    async speak(text, language, speaker) {
      const reply = await post("/text-to-speech", {
        text,
        language_code: language,
        model: "bulbul:v4-flash",
        speaker,
        output_audio_codec: "mp3",
      });
      return reply.audios[0];
    },
  };
}
