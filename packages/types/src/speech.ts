export type Language = "en-IN" | "hi-IN" | "kn-IN";

export type ListenRequest = {
  sessionId: string;
  language: Language;
  line: string;
};

export type HeardWords = {
  sessionId: string;
  text: string;
  isFinal: boolean;
};
