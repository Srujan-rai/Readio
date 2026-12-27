import type { ApiError } from "@readio/types";
import { BackendError } from "../../../services/backend/backend";

export function problemText(error: unknown, name: string): string {
  const texts: Record<ApiError["error"], string> = {
    try_again: "That did not go through. Check your internet and try once more.",
    daily_limit: `${name} has gone to sleep for today. Keep reading your book, and talk tomorrow.`,
    language_not_ready: "This book speaks only English for now. Change the language in My books.",
    bad_request: "That did not go through. Try once more.",
  };
  return texts[error instanceof BackendError ? error.code : "try_again"];
}
