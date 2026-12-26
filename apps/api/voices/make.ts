// Makes the voice files that are new or whose text changed, then prints what Saaras hears in each one.
// Uses Sarvam credits. Run: node --env-file=apps/api/.env apps/api/voices/make.ts
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import type { Pack } from "../../../packages/types/src/index.ts";
import { createSarvam } from "../../../supabase/functions/_shared/sarvam.ts";
import { appIndex, BOOKS, voiceLines } from "./voiceLines.ts";

const AT_ONCE = 5;
const sarvam = createSarvam({ apiKey: process.env.SARVAM_API_KEY ?? "" });
const packs = fileURLToPath(new URL("../../../packs/", import.meta.url));

const load = (book: string): Pack => JSON.parse(readFileSync(join(packs, book, "pack.json"), "utf8"));

for (const book of BOOKS) {
  const pack = load(book);
  const folder = join(packs, book, "voice");
  const list = join(folder, "lines.json");
  const old = existsSync(list) ? JSON.parse(readFileSync(list, "utf8")) : {};
  const lines = voiceLines(pack);
  const todo = lines.filter(({ file, text }) => old[file] !== text || !existsSync(join(folder, file)));
  for (let start = 0; start < todo.length; start += AT_ONCE) {
    await Promise.all(todo.slice(start, start + AT_ONCE).map(async ({ file, language, text }) => {
      const mp3 = Buffer.from(await sarvam.speak(text, language, pack.character.voices[language]), "base64");
      mkdirSync(dirname(join(folder, file)), { recursive: true });
      writeFileSync(join(folder, file), mp3);
      const heard = await sarvam.transcribe(new File([mp3], "line.mp3", { type: "audio/mpeg" }), language);
      console.log(`${book}/${file}\n  text:  ${text}\n  heard: ${heard}`);
    }));
  }
  mkdirSync(folder, { recursive: true });
  writeFileSync(list, `${JSON.stringify(Object.fromEntries(lines.map(({ file, text }) => [file, text])), null, 2)}\n`);
}

writeFileSync(join(packs, "index.ts"), appIndex(BOOKS.map(load)));
