import type { TalkReply } from "../../../../../../packages/types/src/index.ts";

export type TalkState = {
  stage: "correction" | "question" | "cards" | "goodnight" | "stopped";
  attempt: 1 | 2;
};

export function startTalk({ correction }: { correction?: unknown }): TalkState {
  return { stage: correction ? "correction" : "question", attempt: 1 };
}

// What happens after a reply from `/talk` or `/pick-card`.
export function afterReply(state: TalkState, { heard, next, eventId }: TalkReply): TalkState {
  if (!heard) return state;
  if (next === "trusted_adult") return { stage: "stopped", attempt: 1 };
  if (next === "goodnight") return { stage: "goodnight", attempt: 1 };
  if (next === "cards") return { stage: "cards", attempt: 2 };
  return eventId ? { stage: "question", attempt: 1 } : { ...state, attempt: 2 };
}
