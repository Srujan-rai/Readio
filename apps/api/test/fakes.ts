import { readFileSync } from "node:fs";
import type { Pack } from "../../../packages/types/src/index.ts";
import type { Deps } from "../../../supabase/functions/_shared/http.ts";
import type { Sarvam } from "../../../supabase/functions/_shared/sarvam.ts";

export const pack: Pack = JSON.parse(readFileSync(new URL("../../../packs/pottering-pig/pack.json", import.meta.url), "utf8"));

// Dependencies that record each call. Anything not given fails the test if it is used.
export function fakeDeps(sarvam: Partial<Sarvam>, others: Partial<Deps> = {}) {
  const saves: unknown[] = [];
  const deps: Deps = {
    sarvam: sarvam as Sarvam,
    packs: { [pack.id]: pack },
    allow: async () => true,
    saveCredit: async (_, credit) => (saves.push(credit), true),
    ...others,
  };
  return { deps, saves };
}
