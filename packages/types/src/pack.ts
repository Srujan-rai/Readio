import type { Language } from "./speech.ts";

// English is always present. Other languages are added after a fluent speaker checks them.
export type LocalText = { "en-IN": string } & Partial<Record<Language, string>>;

export type PageRange = [first: number, last: number];

export type StoryEvent = {
  id: string;
  pages: PageRange;
  // What the puppet does when the reader describes this event.
  action: string;
  // Plain English, for the model only. Never shown to the reader.
  description: string;
};

export type PictureCard = { eventId: string | null; label: LocalText };

export type Mission = {
  id: string;
  pages: PageRange;
  hook: LocalText;
  // Missing when the mission has no mistake to correct. Then the talk starts at the question.
  correction?: {
    eventId: string;
    wrongIdea: LocalText;
    // Said after a wrong or unclear answer. Points to a page and never gives the answer.
    lookAgain: LocalText;
    // Said if the model cannot write a reply.
    praise: LocalText;
    cards: [PictureCard, PictureCard];
  };
  question: { text: LocalText; goodAnswer: string };
  newWords: string[];
  // Always the first sentence on the page. The app says the page and never shows the line.
  readAloud: { page: number; line: string };
};

// `inScript` shows how the word sounds, in letters the reader knows.
export type BookWord = { word: string; meaning: LocalText; inScript: Partial<Record<Language, string>> };

export type Pack = {
  id: string;
  title: string;
  credit: string;
  license: string;
  bookLanguage: Language;
  character: { id: string; name: string; persona: string; voices: Record<Language, string> };
  events: StoryEvent[];
  missions: Mission[];
  words: BookWord[];
};
