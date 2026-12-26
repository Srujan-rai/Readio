import ammachisAmazingMachines from "../../../packs/ammachis-amazing-machines/pack.json" with { type: "json" };
import mouseInTheHouse from "../../../packs/mouse-in-the-house/pack.json" with { type: "json" };
import potteringPig from "../../../packs/pottering-pig/pack.json" with { type: "json" };
import type { Pack } from "../../../packages/types/src/index.ts";
import { createCreditSaver } from "./credits.ts";
import type { Deps } from "./http.ts";
import { createLimiter } from "./limits.ts";
import { createSarvam } from "./sarvam.ts";

declare const Deno: { env: { get(name: string): string | undefined }; serve(handler: (request: Request) => Promise<Response>): void };

const BOOKS = [potteringPig, ammachisAmazingMachines, mouseInTheHouse];

function secret(name: string): string {
  const value = Deno.env.get(name);
  if (!value) throw new Error(`${name} is not set`);
  return value;
}

// Runs an endpoint with the real services.
export function serve(createHandler: (deps: Deps) => (request: Request) => Promise<Response>): void {
  const database = { url: secret("SUPABASE_URL"), serviceKey: secret("SUPABASE_SERVICE_ROLE_KEY") };
  Deno.serve(createHandler({
    sarvam: createSarvam({ apiKey: secret("SARVAM_API_KEY") }),
    packs: Object.fromEntries((BOOKS as unknown as Pack[]).map((pack) => [pack.id, pack])),
    allow: createLimiter(database),
    saveCredit: createCreditSaver(database),
  }));
}
