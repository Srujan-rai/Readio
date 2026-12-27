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

// In the order readers should meet them.
export const BOOKS = ["pottering-pig", "ammachis-amazing-machines", "mouse-in-the-house"];

// One file for the app to import, because Metro needs a fixed path in every `require`.
export function appIndex(packs: Pack[]): string {
  const imports = packs.map(({ id }, index) => `import book${index + 1} from "./${id}/pack.json";`);
  const voices = packs.flatMap((pack) => voiceLines(pack).map(({ file }) =>
    `  "${pack.id}/${file.replace(".mp3", "")}": require("./${pack.id}/voice/${file}"),`));
  return `// Made by apps/api/voices/make.ts. Do not edit by hand.
import type { Pack } from "../packages/types/src/index.ts";
${imports.join("\n")}

export const books = [${packs.map((_, index) => `book${index + 1}`).join(", ")}] as unknown as Pack[];

// Cropped from each book's cover. Show the book's credit in the app.
export const pictures: Record<string, { cover: number; character: number }> = {
${packs.map(({ id }) => `  "${id}": { cover: require("./${id}/cover.jpg"), character: require("./${id}/character.jpg") },`).join("\n")}
};

// Key: <book>/<language>/<mission>-<hook, wrong-idea or question>
export const voices: Record<string, number> = {
${voices.join("\n")}
};
`;
}
