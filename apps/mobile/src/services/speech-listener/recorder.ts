import {
  AudioModule, AudioQuality, IOSOutputFormat, requestRecordingPermissionsAsync, setAudioModeAsync, type AudioRecorder,
  type RecordingOptions,
} from "expo-audio";
import { Directory, File, Paths } from "expo-file-system";
import { Platform } from "react-native";
import { createHoldToRecord, type Microphone, type Recording } from "./holdToRecord";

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

function createRecorder(): AudioRecorder {
  if (Platform.OS !== "web") {
    return new AudioModule.AudioRecorder({ ...OPTIONS, ...(Platform.OS === "ios" ? OPTIONS.ios : OPTIONS.android) });
  }
  // The browser version has its own class name, which the types leave out.
  const { AudioRecorderWeb } = AudioModule as unknown as { AudioRecorderWeb: typeof AudioModule.AudioRecorder };
  return new AudioRecorderWeb({ ...OPTIONS, ...OPTIONS.web });
}

async function openMicrophone(): Promise<Microphone> {
  await setAudioModeAsync({ allowsRecording: true, playsInSilentMode: true });
  const recorder = createRecorder();
  let isStarted = false;
  const record = () => {
    recorder.record();
    isStarted = true;
  };
  const close = async () => {
    try {
      // A browser turns its microphone off only when a started recording stops.
      if (!isStarted) record();
      await recorder.stop();
      return recorder.uri ? openRecording(recorder.uri) : null;
    } finally {
      recorder.release();
      // Without this, iPhones play the reply through the small earpiece.
      await setAudioModeAsync({ allowsRecording: false, playsInSilentMode: true });
    }
  };
  try {
    await recorder.prepareToRecordAsync(OPTIONS);
  } catch (error) {
    recorder.release();
    throw error;
  }
  return { record, close };
}

// One for the whole app, so a recording can still be stopped and deleted after its screen is gone.
export const recorder = createHoldToRecord({ open: openMicrophone, shortestMs: SHORTEST_MS });

export async function askForMicrophone(): Promise<boolean> {
  return (await requestRecordingPermissionsAsync()).granted;
}

// Clears recordings left behind if the app was closed while someone was talking.
export function deleteOldRecordings(): void {
  if (Platform.OS === "web") return;
  for (const name of ["Audio", "ExpoAudio"]) {
    const folder = new Directory(Paths.cache, name);
    if (folder.exists) folder.delete();
  }
}
