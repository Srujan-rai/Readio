import type { Language, LocalText, Pack } from "../../../packages/types/src/index.ts";

export type VoiceLine = { file: string; language: Language; text: string };

// The lines a character says before the reader speaks. The backend speaks every later line.
export function voiceLines({ missions }: Pack): VoiceLine[] {
  const lines = (name: string, text: LocalText): VoiceLine[] =>
    (Object.entries(text) as [Language, string][]).map(([language, line]) => ({ file: `${language}/${name}.mp3`, language, text: line }));
  return missions.flatMap(({ id, hook, correction, question }) => [
    ...lines(`${id}-hook`, hook),
    ...(correction ? lines(`${id}-wrong-idea`, correction.wrongIdea) : lines(`${id}-question`, question.text)),
  ]);
}
