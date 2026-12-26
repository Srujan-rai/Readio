import potteringPig from "../../../../../packs/pottering-pig/pack.json" with { type: "json" };
import type { Pack } from "../../../../../packages/types/src/index.ts";
import { createSarvam } from "../_shared/sarvam.ts";
import { createTalkHandler } from "../_shared/talk.ts";

declare const Deno: { env: { get(name: string): string | undefined }; serve(handler: (request: Request) => Promise<Response>): void };

const apiKey = Deno.env.get("SARVAM_API_KEY");
if (!apiKey) throw new Error("SARVAM_API_KEY is not set");

const packs = Object.fromEntries([potteringPig as unknown as Pack].map((pack) => [pack.id, pack]));

Deno.serve(createTalkHandler({ sarvam: createSarvam({ apiKey }), packs }));
