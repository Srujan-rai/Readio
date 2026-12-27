// Each book brings its own paper and ink, taken from its cover.
export type BookLook = { paper: string; accent: string; onAccent: string };

const LOOKS: Record<string, BookLook> = {
  "pottering-pig": { paper: "#FFFFFF", accent: "#B3362B", onAccent: "#FFFFFF" },
  "ammachis-amazing-machines": { paper: "#F1F5CF", accent: "#3F6B35", onAccent: "#FFFFFF" },
  "mouse-in-the-house": { paper: "#E6EFBD", accent: "#C21F5E", onAccent: "#FFFFFF" },
};

export const lookOf = (packId: string): BookLook => LOOKS[packId] ?? LOOKS["pottering-pig"]!;

export const colors = {
  ink: "#1E1B1A",
  quiet: "#5E5753",
  shelf: "#F4F1EE",
  card: "#FFFFFF",
  line: "#DDD6D0",
  night: "#1B2036",
  moon: "#F3E7C4",
};

export const LARGEST_WIDTH = 560;
