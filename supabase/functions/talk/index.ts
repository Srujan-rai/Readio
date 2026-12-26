import potteringPig from "../../../packs/pottering-pig/pack.json" with { type: "json" };
import type { Pack } from "../../../packages/types/src/index.ts";
import { createCreditSaver } from "../_shared/credits.ts";
import { createLimiter } from "../_shared/limits.ts";
import { createSarvam } from "../_shared/sarvam.ts";
import { createTalkHandler } from "../_shared/talk.ts";

declare const Deno: { env: { get(name: string): string | undefined }; serve(handler: (request: Request) => Promise<Response>): void };

function secret(name: string): string {
  const value = Deno.env.get(name);
  if (!value) throw new Error(`${name} is not set`);
  return value;
}

const packs = Object.fromEntries([potteringPig as unknown as Pack].map((pack) => [pack.id, pack]));

const database = { url: secret("SUPABASE_URL"), serviceKey: secret("SUPABASE_SERVICE_ROLE_KEY") };

Deno.serve(createTalkHandler({
  sarvam: createSarvam({ apiKey: secret("SARVAM_API_KEY") }),
  packs,
  allow: createLimiter(database),
  saveCredit: createCreditSaver(database),
}));
