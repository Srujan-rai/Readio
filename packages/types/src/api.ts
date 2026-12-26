import type { Language } from "./speech.ts";

export type TalkStep = "correction" | "question";

// Sent as multipart form fields, next to an `audio` file of 25 seconds at most.
export type TalkFields = {
  packId: string;
  missionId: string;
  language: Language;
  step: TalkStep;
  attempt: 1 | 2;
};

export type TalkNext = "continue" | "cards" | "goodnight" | "trusted_adult";

export type TalkReply = {
  heard: boolean;
  eventId: string | null;
  action: string;
  replyText: string;
  // MP3 in base64, or null when the voice failed and the app should show the text.
  speech: string | null;
  newWords: string[];
  next: TalkNext;
  points: number;
  // True when the points were added to a logged-in reader's account.
  saved: boolean;
};

// Reply of `/pick-card` is a TalkReply. A `null` event is the wrong card.
export type PickCardFields = { packId: string; missionId: string; language: Language; eventId: string | null };

// Sent as multipart form fields, next to an `audio` file.
export type ReadAloudFields = { packId: string; missionId: string };

export type ReadAloudReply = { heard: boolean; passed: boolean; points: number; saved: boolean };

// Sent as multipart form fields, next to an `audio` file of the reader saying the word.
export type WordHelpFields = { packId: string; missionId: string; language: Language };

export type WordHelpReply = {
  heard: boolean;
  // Null when the word is not in the book's list. `meaning` then says so.
  word: string | null;
  meaning: string;
  inScript: string | null;
  speech: string | null;
};

// Sent as multipart form fields, next to a `photo` file: JPEG or PNG, 3 MB at most.
export type PagePhotoFields = { packId: string; missionId: string };

export type PagePhotoReply = { readable: boolean; passed: boolean; points: number; saved: boolean };

export type ApiError = { error: "bad_request" | "language_not_ready" | "daily_limit" | "try_again" };
