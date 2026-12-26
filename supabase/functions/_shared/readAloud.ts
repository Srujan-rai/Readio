import { countReadWords, missionPoints, splitWords } from "../../../packages/logic/src/index.ts";
import type { ReadAloudReply } from "../../../packages/types/src/index.ts";
import { createEndpoint, findMission, readAudio, readForm, savePoints, type Deps } from "./http.ts";

const ENOUGH_WORDS = 0.7;

export function createReadAloudHandler(deps: Deps) {
  return createEndpoint({
    name: "read-aloud",
    allow: deps.allow,
    async read(request) {
      const form = await readForm(request);
      return { ...findMission(deps.packs, form.get("packId"), form.get("missionId")), audio: readAudio(form) };
    },
    async run({ audio, ...chosen }, request): Promise<ReadAloudReply> {
      const { pack, mission } = chosen;
      const { line } = mission.readAloud;
      const heard = await deps.sarvam.transcribe(audio, pack.bookLanguage);
      const passed = countReadWords(line, heard) / splitWords(line).length >= ENOUGH_WORDS;
      const points = passed ? missionPoints(mission.pages, "readAloud") : 0;
      return { heard: heard !== "", passed, points, saved: await savePoints(deps, request, chosen, "readAloud", points) };
    },
  });
}
