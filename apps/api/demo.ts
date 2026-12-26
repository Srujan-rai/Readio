// Talks to Lalita on the live backend, for a short screen recording.
// Run: node --env-file=apps/api/.env apps/api/demo.ts [recorded-answer.mp3] [--silent]
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createInterface } from "node:readline/promises";
import { createSarvam } from "../../supabase/functions/_shared/sarvam.ts";

const URL_TALK = "https://eqftcemiyxhjxtwutkgz.supabase.co/functions/v1/talk";
const SECONDS_TO_SPEAK = 3;
const silent = process.argv.includes("--silent");
const recorded = process.argv.slice(2).find((argument) => !argument.startsWith("--"));

const pack = JSON.parse(readFileSync(new URL("../../packs/pottering-pig/pack.json", import.meta.url), "utf8"));
const mission = pack.missions.find(({ id }: { id: string }) => id === "m2");
const wrongIdea: string = mission.correction.wrongIdea["en-IN"];

const play = (file: string) => {
  if (!silent) execFileSync("ffplay", ["-nodisp", "-autoexit", "-loglevel", "quiet", file]);
};

const opening = join(tmpdir(), "readio-demo-opening.mp3");
if (!existsSync(opening)) {
  const sarvam = createSarvam({ apiKey: process.env.SARVAM_API_KEY ?? "" });
  writeFileSync(opening, Buffer.from(await sarvam.speak(wrongIdea, "en-IN", pack.character.voices["en-IN"]), "base64"));
}

console.clear();
console.log("\n  READIO   The Pottering Pig, pages 14 to 17\n");
if (!recorded) {
  const terminal = createInterface({ input: process.stdin, output: process.stdout });
  await terminal.question("  Press Enter to start ");
  terminal.close();
}
console.log(`\n  Lalita:  ${wrongIdea}`);
play(opening);

let answer = recorded;
if (!answer) {
  answer = join(tmpdir(), "readio-demo-answer.wav");
  console.log(`\n  Speak now (${SECONDS_TO_SPEAK} seconds) ...`);
  execFileSync("arecord", ["-q", "-f", "S16_LE", "-r", "16000", "-c", "1", "-d", String(SECONDS_TO_SPEAK), answer]);
}

const form = new FormData();
const fields = { packId: pack.id, missionId: mission.id, language: "en-IN", step: "correction", attempt: "1" };
for (const [name, value] of Object.entries(fields)) form.set(name, value);
const type = answer.endsWith(".wav") ? "audio/wav" : "audio/mpeg";
form.set("audio", new File([readFileSync(answer)], "answer", { type }));
if (!recorded) rmSync(answer); // The speaker's voice does not stay on this computer.

const started = Date.now();
const response = await fetch(URL_TALK, { method: "POST", body: form });
const reply = await response.json();
if (!response.ok) throw new Error(`The backend replied ${response.status}: ${reply.error}`);
console.log(`\n  Lalita:  ${reply.replyText}`);
console.log(`\n  Story event: ${reply.eventId ?? "not clear"}   Points: ${reply.points}   Time: ${((Date.now() - started) / 1000).toFixed(1)}s\n`);
if (reply.speech) {
  const file = join(tmpdir(), "readio-demo-reply.mp3");
  writeFileSync(file, Buffer.from(reply.speech, "base64"));
  play(file);
}
