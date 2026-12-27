import type { Mission, Pack } from "@readio/types";
import { useRouter } from "expo-router";
import { useEffect, useState } from "react";
import { Image, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { pictures, voices } from "../../../../../../packs";
import { askForMicrophone } from "../../../services/speech-listener/useRecorder";
import { play, stopSpeaking } from "../../../services/speech-speaker/speaker";
import { colors, LARGEST_WIDTH, lookOf } from "../../../theme/theme";
import { Button } from "../../shared/Button";
import { useReader } from "../../shared/ReaderProvider";
import { Talk } from "../talk/Talk";

type Props = { pack: Pack; mission: Mission };

export function MissionScreen({ pack, mission }: Props) {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { language: chosen, reading, setReading } = useReader();
  const language = mission.hook[chosen] ? chosen : "en-IN";
  const wasReading = reading?.packId === pack.id && reading.missionId === mission.id;
  const [step, setStep] = useState<"hook" | "reading" | "talk">(wasReading ? "reading" : "hook");
  const [problem, setProblem] = useState("");
  const look = lookOf(pack.id);
  const [first, last] = mission.pages;
  const isNight = step === "reading";

  useEffect(() => {
    const voice = voices[`${pack.id}/${language}/${mission.id}-hook`];
    if (step === "hook" && voice) play(voice);
    return stopSpeaking;
  }, [step, pack.id, mission.id, language]);

  const goHome = () => (router.canGoBack() ? router.back() : router.replace("/"));

  const startReading = () => {
    setReading({ packId: pack.id, missionId: mission.id });
    setStep("reading");
  };

  const startTalk = async () => {
    if (await askForMicrophone().catch(() => false)) {
      setReading(null);
      setStep("talk");
    } else {
      setProblem(`${pack.character.name} needs the microphone to hear you. Turn it on in your phone's settings.`);
    }
  };

  return (
    <ScrollView
      style={{ backgroundColor: isNight ? colors.night : look.paper }}
      contentContainerStyle={[styles.content, { paddingTop: insets.top + 12, paddingBottom: insets.bottom + 24 }]}
    >
      <Pressable accessibilityRole="button" onPress={goHome} hitSlop={8} style={styles.back}>
        <Text style={[styles.backText, { color: isNight ? colors.moon : colors.quiet }]}>My books</Text>
      </Pressable>

      {step === "hook" && (
        <>
          <Image source={pictures[pack.id]!.character} style={styles.character} resizeMode="contain" />
          <Text style={styles.line}>{mission.hook[language]}</Text>
          <View style={styles.actions}>
            <Button label={`Read pages ${first} to ${last}`} onPress={startReading} color={look.accent} textColor={look.onAccent} />
          </View>
        </>
      )}

      {step === "reading" && (
        <View style={styles.night}>
          <Text style={styles.sleep}>{pack.character.name} is asleep.</Text>
          <Text style={styles.nightPages}>Pages {first} to {last}</Text>
          <Text style={styles.sleep}>Put the phone down and open your book. Come back when you have read them.</Text>
          {problem !== "" && <Text style={styles.sleep}>{problem}</Text>}
          <View style={styles.actions}>
            <Button label="I have read them" onPress={startTalk} color={colors.moon} textColor={colors.night} outlined />
          </View>
        </View>
      )}

      {step === "talk" && <Talk pack={pack} mission={mission} language={language} />}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { flexGrow: 1, paddingHorizontal: 22, width: "100%", maxWidth: LARGEST_WIDTH, alignSelf: "center" },
  back: { alignSelf: "flex-start", minHeight: 44, justifyContent: "center" },
  backText: { fontSize: 17, fontWeight: "600" },
  character: { width: "100%", height: 290, marginVertical: 14 },
  line: { fontSize: 25, lineHeight: 37, fontWeight: "600", color: colors.ink },
  actions: { marginTop: "auto", paddingTop: 28 },
  night: { flex: 1, justifyContent: "center", gap: 18 },
  nightPages: { fontSize: 46, fontWeight: "800", color: colors.moon },
  sleep: { fontSize: 20, lineHeight: 30, color: colors.moon },
});
