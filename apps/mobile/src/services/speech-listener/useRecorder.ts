import {
  AudioQuality, IOSOutputFormat, requestRecordingPermissionsAsync, setAudioModeAsync, useAudioRecorder, type RecordingOptions,
} from "expo-audio";
import { File } from "expo-file-system";
import { useRef } from "react";
import { Platform } from "react-native";

export type Recording = { name: string; read: () => Promise<Blob>; remove: () => void };

const SHORTEST_MS = 500;
// The backend refuses longer clips.
export const LONGEST_MS = 25_000;

// One channel at a low bit rate is enough for speech and uploads quickly.
const OPTIONS: RecordingOptions = {
  extension: ".m4a",
  sampleRate: 16_000,
  numberOfChannels: 1,
  bitRate: 48_000,
  android: { outputFormat: "mpeg4", audioEncoder: "aac" },
  ios: {
    outputFormat: IOSOutputFormat.MPEG4AAC, audioQuality: AudioQuality.HIGH,
    linearPCMBitDepth: 16, linearPCMIsBigEndian: false, linearPCMIsFloat: false,
  },
  web: { mimeType: "audio/webm", bitsPerSecond: 48_000 },
};

function openRecording(uri: string): Recording {
  if (Platform.OS === "web") {
    return {
      name: "answer.webm",
      read: async () => (await fetch(uri)).blob(),
      remove: () => URL.revokeObjectURL(uri),
    };
  }
  const file = new File(uri);
  return { name: "answer.m4a", read: async () => file as unknown as Blob, remove: () => file.delete() };
}

export async function askForMicrophone(): Promise<boolean> {
  return (await requestRecordingPermissionsAsync()).granted;
}

export function useRecorder() {
  const recorder = useAudioRecorder(OPTIONS);
  // Release can come before recording has started, so `stop` waits for `start`.
  const started = useRef<Promise<number> | null>(null);

  return {
    start(): Promise<unknown> {
      started.current = (async () => {
        await setAudioModeAsync({ allowsRecording: true, playsInSilentMode: true });
        await recorder.prepareToRecordAsync();
        recorder.record();
        return Date.now();
      })();
      return started.current;
    },
    // Null when the button was only tapped.
    async stop(): Promise<Recording | null> {
      const since = await started.current;
      started.current = null;
      if (!since) return null;
      await recorder.stop();
      // Without this, iPhones play the reply through the small earpiece.
      await setAudioModeAsync({ allowsRecording: false, playsInSilentMode: true });
      if (!recorder.uri) return null;
      const recording = openRecording(recorder.uri);
      if (Date.now() - since >= SHORTEST_MS) return recording;
      recording.remove();
      return null;
    },
  };
}
