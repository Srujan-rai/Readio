import type { Language } from "./speech.ts";

export type Cue = {
  wordIndex: number;
  characterId?: string;
  action?: string;
  moveTo?: { x: number; y: number; height: number };
  bring?: string[];
  remove?: string[];
};

export type StoryLine = { text: string; cues: Cue[] };

export type StoryPage = {
  id: string;
  sceneId: string;
  lines: Partial<Record<Language, StoryLine>>;
};

export type Story = {
  id: string;
  title: string;
  credit: string;
  pages: StoryPage[];
};
