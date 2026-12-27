import { createAudioPlayer, type AudioPlayer } from "expo-audio";
import { File, Paths } from "expo-file-system";
import { Platform } from "react-native";

const LONGEST_LINE_MS = 30_000;
let stopCurrent = () => {};

export const stopSpeaking = () => stopCurrent();

// Ends when the line ends, is stopped, or cannot play. A broken voice must never block the reader.
export function play(source: number | string): Promise<void> {
  stopCurrent();
  return new Promise((resolve) => {
    let player: AudioPlayer | undefined;
    const finish = () => {
      clearTimeout(timer);
      stopCurrent = () => {};
      player?.remove();
      resolve();
    };
    const timer = setTimeout(finish, LONGEST_LINE_MS);
    stopCurrent = finish;
    try {
      player = createAudioPlayer(source);
      player.addListener("playbackStatusUpdate", ({ didJustFinish }) => didJustFinish && finish());
      player.play();
    } catch {
      finish();
    }
  });
}

// Plays the `speech` field of a backend reply.
export async function playSpeech(speech: string | null): Promise<void> {
  if (!speech) return;
  if (Platform.OS === "web") return play(`data:audio/mpeg;base64,${speech}`);
  const file = new File(Paths.cache, "reply.mp3");
  await file.write(speech, { encoding: "base64" });
  return play(file.uri);
}
