import { missionPoints, pageHasLine } from "../../../packages/logic/src/index.ts";
import type { PagePhotoReply } from "../../../packages/types/src/index.ts";
import { createEndpoint, findMission, readForm, RequestError, savePoints, type Deps } from "./http.ts";

const MAX_PHOTO_BYTES = 3_000_000;

// Another way to earn the read-aloud share, for readers who cannot or do not want to read aloud.
export function createPagePhotoHandler(deps: Deps) {
  return createEndpoint({
    name: "page-photo",
    allow: deps.allow,
    async read(request) {
      const form = await readForm(request);
      const chosen = findMission(deps.packs, form.get("packId"), form.get("missionId"));
      const photo = form.get("photo");
      if (!(photo instanceof File) || photo.size === 0 || photo.size > MAX_PHOTO_BYTES) throw new RequestError();
      if (!["image/jpeg", "image/png"].includes(photo.type)) throw new RequestError();
      return { ...chosen, photo };
    },
    async run({ photo, ...chosen }, request): Promise<PagePhotoReply> {
      const { pack, mission } = chosen;
      const text = await deps.sarvam.readPage(photo, pack.bookLanguage);
      const passed = pageHasLine(text, mission.readAloud.line);
      const points = passed ? missionPoints(mission.pages, "readAloud") : 0;
      return { readable: text !== "", passed, points, saved: await savePoints(deps, request, chosen, "readAloud", points) };
    },
  });
}
