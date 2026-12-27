import { useEffect, useRef, useState } from "react";
import { AppState, Pressable, StyleSheet, Text } from "react-native";
import type { Recording } from "../../../services/speech-listener/holdToRecord";
import { LONGEST_MS, recorder } from "../../../services/speech-listener/recorder";
import type { BookLook } from "../../../theme/theme";

type Props = { look: BookLook; onRecorded: (recording: Recording) => void; onProblem: (message: string) => void };

export function HoldToTalk({ look, onRecorded, onProblem }: Props) {
  const [isHeld, setIsHeld] = useState(false);
  const limit = useRef<ReturnType<typeof setTimeout>>(undefined);
  const isRecording = useRef(false);

  const release = async () => {
    if (!isRecording.current) return;
    isRecording.current = false;
    clearTimeout(limit.current);
    setIsHeld(false);
    try {
      const recording = await recorder.stop();
      if (recording) onRecorded(recording);
      else onProblem("Keep holding the button while you talk.");
    } catch {
      onProblem("The microphone did not work. Try once more.");
    }
  };

  const press = () => {
    isRecording.current = true;
    setIsHeld(true);
    limit.current = setTimeout(release, LONGEST_MS);
    recorder.start().catch(() => {
      isRecording.current = false;
      clearTimeout(limit.current);
      setIsHeld(false);
      onProblem("The microphone did not work. Try once more.");
    });
  };

  // Leaving the screen or the app stops the microphone and deletes what was said.
  useEffect(() => {
    const discard = () => {
      isRecording.current = false;
      clearTimeout(limit.current);
      recorder.discard().catch(() => {});
    };
    const appState = AppState.addEventListener("change", (state) => {
      if (state !== "background") return;
      setIsHeld(false);
      discard();
    });
    return () => {
      appState.remove();
      discard();
    };
  }, []);

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="Hold to talk"
      onPressIn={press}
      onPressOut={release}
      // A finger often slides while someone talks.
      pressRetentionOffset={200}
      style={[styles.button, { backgroundColor: look.accent }, isHeld && styles.held]}
    >
      <Text selectable={false} style={[styles.label, { color: look.onAccent }]}>{isHeld ? "Listening. Let go when done." : "Hold to talk"}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: { minHeight: 84, borderRadius: 42, alignItems: "center", justifyContent: "center", paddingHorizontal: 24 },
  held: { transform: [{ scale: 1.04 }], opacity: 0.88 },
  label: { fontSize: 21, fontWeight: "700", userSelect: "none" },
});
