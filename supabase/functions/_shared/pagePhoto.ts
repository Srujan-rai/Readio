import { missionPoints, pageHasLine } from "../../../packages/logic/src/index.ts";
import type { PagePhotoReply } from "../../../packages/types/src/index.ts";
import { createEndpoint, findMission, readForm, RequestError, savePoints, type Deps } from "./http.ts";

const MAX_PHOTO_BYTES = 3_000_000;
const PHOTO_KINDS = [
  { name: "page.jpg", type: "image/jpeg", start: [0xff, 0xd8, 0xff] },
  { name: "page.png", type: "image/png", start: [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a] },
];

// Looks inside the file, because Sarvam charges for each page and a long PDF could be labelled as a photo.
// The new file also leaves out the name it had on the reader's phone.
async function readPhoto(form: FormData): Promise<File> {
  const photo = form.get("photo");
  if (!(photo instanceof File) || photo.size > MAX_PHOTO_BYTES) throw new RequestError();
  const bytes = new Uint8Array(await photo.arrayBuffer());
  const kind = PHOTO_KINDS.find(({ start }) => start.every((byte, index) => bytes[index] === byte));
  if (!kind) throw new RequestError();
  return new File([bytes], kind.name, { type: kind.type });
}

// Another way to earn the read-aloud share, for readers who cannot or do not want to read aloud.
export function createPagePhotoHandler(deps: Deps) {
  return createEndpoint({
    name: "page-photo",
    allow: deps.allow,
    async read(request) {
      const form = await readForm(request);
      const chosen = findMission(deps.packs, form.get("packId"), form.get("missionId"));
      return { ...chosen, photo: await readPhoto(form) };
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
