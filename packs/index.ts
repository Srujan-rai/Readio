// Made by apps/api/voices/make.ts. Do not edit by hand.
import type { Pack } from "../packages/types/src/index.ts";
import book1 from "./pottering-pig/pack.json";
import book2 from "./ammachis-amazing-machines/pack.json";
import book3 from "./mouse-in-the-house/pack.json";

export const books = [book1, book2, book3] as unknown as Pack[];

// Cropped from each book's cover. Show the book's credit in the app.
export const pictures: Record<string, { cover: number; character: number }> = {
  "pottering-pig": { cover: require("./pottering-pig/cover.jpg"), character: require("./pottering-pig/character.jpg") },
  "ammachis-amazing-machines": { cover: require("./ammachis-amazing-machines/cover.jpg"), character: require("./ammachis-amazing-machines/character.jpg") },
  "mouse-in-the-house": { cover: require("./mouse-in-the-house/cover.jpg"), character: require("./mouse-in-the-house/character.jpg") },
};

// Key: <book>/<language>/<mission>-<hook, wrong-idea or question>
export const voices: Record<string, number> = {
  "pottering-pig/en-IN/m1-hook": require("./pottering-pig/voice/en-IN/m1-hook.mp3"),
  "pottering-pig/hi-IN/m1-hook": require("./pottering-pig/voice/hi-IN/m1-hook.mp3"),
  "pottering-pig/kn-IN/m1-hook": require("./pottering-pig/voice/kn-IN/m1-hook.mp3"),
  "pottering-pig/en-IN/m1-wrong-idea": require("./pottering-pig/voice/en-IN/m1-wrong-idea.mp3"),
  "pottering-pig/hi-IN/m1-wrong-idea": require("./pottering-pig/voice/hi-IN/m1-wrong-idea.mp3"),
  "pottering-pig/kn-IN/m1-wrong-idea": require("./pottering-pig/voice/kn-IN/m1-wrong-idea.mp3"),
  "pottering-pig/en-IN/m2-hook": require("./pottering-pig/voice/en-IN/m2-hook.mp3"),
  "pottering-pig/hi-IN/m2-hook": require("./pottering-pig/voice/hi-IN/m2-hook.mp3"),
  "pottering-pig/kn-IN/m2-hook": require("./pottering-pig/voice/kn-IN/m2-hook.mp3"),
  "pottering-pig/en-IN/m2-wrong-idea": require("./pottering-pig/voice/en-IN/m2-wrong-idea.mp3"),
  "pottering-pig/hi-IN/m2-wrong-idea": require("./pottering-pig/voice/hi-IN/m2-wrong-idea.mp3"),
  "pottering-pig/kn-IN/m2-wrong-idea": require("./pottering-pig/voice/kn-IN/m2-wrong-idea.mp3"),
  "pottering-pig/en-IN/m3-hook": require("./pottering-pig/voice/en-IN/m3-hook.mp3"),
  "pottering-pig/hi-IN/m3-hook": require("./pottering-pig/voice/hi-IN/m3-hook.mp3"),
  "pottering-pig/kn-IN/m3-hook": require("./pottering-pig/voice/kn-IN/m3-hook.mp3"),
  "pottering-pig/en-IN/m3-question": require("./pottering-pig/voice/en-IN/m3-question.mp3"),
  "pottering-pig/hi-IN/m3-question": require("./pottering-pig/voice/hi-IN/m3-question.mp3"),
  "pottering-pig/kn-IN/m3-question": require("./pottering-pig/voice/kn-IN/m3-question.mp3"),
  "ammachis-amazing-machines/en-IN/m1-hook": require("./ammachis-amazing-machines/voice/en-IN/m1-hook.mp3"),
  "ammachis-amazing-machines/en-IN/m1-wrong-idea": require("./ammachis-amazing-machines/voice/en-IN/m1-wrong-idea.mp3"),
  "ammachis-amazing-machines/en-IN/m2-hook": require("./ammachis-amazing-machines/voice/en-IN/m2-hook.mp3"),
  "ammachis-amazing-machines/en-IN/m2-wrong-idea": require("./ammachis-amazing-machines/voice/en-IN/m2-wrong-idea.mp3"),
  "mouse-in-the-house/en-IN/m1-hook": require("./mouse-in-the-house/voice/en-IN/m1-hook.mp3"),
  "mouse-in-the-house/en-IN/m1-wrong-idea": require("./mouse-in-the-house/voice/en-IN/m1-wrong-idea.mp3"),
  "mouse-in-the-house/en-IN/m2-hook": require("./mouse-in-the-house/voice/en-IN/m2-hook.mp3"),
  "mouse-in-the-house/en-IN/m2-wrong-idea": require("./mouse-in-the-house/voice/en-IN/m2-wrong-idea.mp3"),
};
