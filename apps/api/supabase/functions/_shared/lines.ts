import type { LocalText } from "../../../../../packages/types/src/index.ts";

// Fixed replies. Add a language only after a fluent speaker has checked it.
export const LINES = {
  notHeard: { "en-IN": "I could not hear you. Can you say that again?" },
  goodnight: { "en-IN": "Thank you for telling me. Good night! See you in the next pages." },
  trustedAdult: { "en-IN": "Thank you for telling me. That sounds important. Please talk to a grown-up you trust about it now." },
} satisfies Record<string, LocalText>;
