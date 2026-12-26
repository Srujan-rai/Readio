import { missionPoints } from "../../../packages/logic/src/index.ts";
import type { TalkReply } from "../../../packages/types/src/index.ts";
import { createEndpoint, findMission, finishReply, readJson, readLanguage, RequestError, type Deps } from "./http.ts";

export function createPickCardHandler(deps: Deps) {
  return createEndpoint({
    name: "pick-card",
    allow: deps.allow,
    async read(request) {
      const { packId, missionId, language, eventId } = await readJson(request);
      const { pack, mission } = findMission(deps.packs, packId, missionId);
      const { correction } = mission;
      if (!correction?.cards.some((card) => card.eventId === eventId)) throw new RequestError();
      return { pack, mission, correction, language: readLanguage(language, mission), isRight: eventId === correction.eventId };
    },
    async run({ correction, isRight, ...chosen }, request): Promise<TalkReply> {
      const { pack, mission, language } = chosen;
      if (!isRight) {
        return finishReply(deps, request, chosen, "correction", {
          heard: true, eventId: null, action: "confused", replyText: correction.lookAgain[language]!, newWords: [], next: "goodnight", points: 0,
        });
      }
      return finishReply(deps, request, chosen, "correction", {
        heard: true,
        eventId: correction.eventId,
        action: pack.events.find(({ id }) => id === correction.eventId)!.action,
        replyText: `${correction.praise[language]} ${mission.question.text[language]}`,
        newWords: mission.newWords,
        next: "continue",
        points: missionPoints(mission.pages, "correctionWithHelp"),
      });
    },
  });
}
