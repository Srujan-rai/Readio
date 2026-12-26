import { findWord } from "../../../packages/logic/src/index.ts";
import type { WordHelpReply } from "../../../packages/types/src/index.ts";
import { createEndpoint, findMission, readAudio, readForm, readLanguage, RequestError, type Deps } from "./http.ts";
import { LINES, UNKNOWN_WORD } from "./lines.ts";

// Meanings are checked text from the book pack. In trials the chat model invented a meaning for a made-up word.
export function createWordHelpHandler(deps: Deps) {
  return createEndpoint({
    name: "word-help",
    allow: deps.allow,
    async read(request) {
      const form = await readForm(request);
      const { pack, mission } = findMission(deps.packs, form.get("packId"), form.get("missionId"));
      const language = readLanguage(form.get("language"), mission);
      const isReady = [UNKNOWN_WORD, ...pack.words.map(({ meaning }) => meaning)].every((text) => text[language]);
      if (!isReady) throw new RequestError("language_not_ready");
      return { pack, language, audio: readAudio(form) };
    },
    async run({ pack, language, audio }): Promise<WordHelpReply> {
      const heard = await deps.sarvam.transcribe(audio, pack.bookLanguage);
      const found = findWord(heard, pack.words.map(({ word }) => word));
      const entry = pack.words.find(({ word }) => word === found);
      const meaning = (entry?.meaning ?? (heard ? UNKNOWN_WORD : LINES.notHeard))[language]!;
      const inScript = entry?.inScript[language] ?? null;
      const spokenWord = inScript ?? (found && found[0]!.toUpperCase() + found.slice(1));
      const speech = await deps.sarvam
        .speak(spokenWord ? `${spokenWord}. ${meaning}` : meaning, language, pack.character.voices[language])
        .catch(() => null);
      return { heard: heard !== "", word: found, meaning, inScript, speech };
    },
  });
}
