import AsyncStorage from "@react-native-async-storage/async-storage";
import type { Language } from "@readio/types";
import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { addPoints, type ProofName, type Scores } from "./scores";

const KEY = "readio/reader/1";

type Saved = {
  language: Language;
  scores: Scores;
  // The pages the reader is on now, so the app opens there after hours on paper.
  reading: { packId: string; missionId: string } | null;
};

type Reader = Saved & {
  setLanguage: (language: Language) => void;
  setReading: (reading: Saved["reading"]) => void;
  earn: (packId: string, missionId: string, proof: ProofName, points: number) => void;
};

const NEW_READER: Saved = { language: "en-IN", scores: {}, reading: null };
const ReaderContext = createContext<Reader | null>(null);

export function ReaderProvider({ children }: { children: ReactNode }) {
  const [saved, setSaved] = useState<Saved | null>(null);

  useEffect(() => {
    AsyncStorage.getItem(KEY)
      .then((text) => setSaved({ ...NEW_READER, ...(text ? JSON.parse(text) : {}) }))
      .catch(() => setSaved(NEW_READER));
  }, []);

  useEffect(() => {
    if (saved) AsyncStorage.setItem(KEY, JSON.stringify(saved)).catch(() => {});
  }, [saved]);

  if (!saved) return null;
  const change = (update: (old: Saved) => Partial<Saved>) => setSaved((old) => old && { ...old, ...update(old) });
  return (
    <ReaderContext.Provider value={{
      ...saved,
      setLanguage: (language) => change(() => ({ language })),
      setReading: (reading) => change(() => ({ reading })),
      earn: (packId, missionId, proof, points) => {
        if (points > 0) change(({ scores }) => ({ scores: addPoints(scores, packId, missionId, proof, points) }));
      },
    }}>
      {children}
    </ReaderContext.Provider>
  );
}

export function useReader(): Reader {
  const reader = useContext(ReaderContext);
  if (!reader) throw new Error("useReader needs a ReaderProvider");
  return reader;
}
