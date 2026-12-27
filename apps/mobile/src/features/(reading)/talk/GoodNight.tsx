import { myBooks, nextMission } from "@readio/logic";
import type { Language, Mission, Pack } from "@readio/types";
import { useRouter } from "expo-router";
import { useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { books } from "../../../../../../packs";
import { readAloud } from "../../../services/backend/backend";
import type { Recording } from "../../../services/speech-listener/holdToRecord";
import { colors, lookOf } from "../../../theme/theme";
import { Button } from "../../shared/Button";
import { useReader } from "../../shared/ReaderProvider";
import { finishedMissions } from "../../shared/scores";
import { HoldToTalk } from "./HoldToTalk";
import { problemText } from "./problemText";

type Props = { pack: Pack; mission: Mission; language: Language; earned: number };

export function GoodNight({ pack, mission, language, earned }: Props) {
  const router = useRouter();
  const { scores, earn } = useReader();
  const [bonus, setBonus] = useState<"offered" | "checking" | "earned">("offered");
  const [message, setMessage] = useState("");
  const look = lookOf(pack.id);
  const finished = finishedMissions(scores);
  const badge = myBooks([pack], finished)[0]!.badge;
  const next = nextMission(books, pack.id, finished, language);
  const nextBook = books.find(({ id }) => id === next?.packId);

  const readLine = async (recording: Recording) => {
    setBonus("checking");
    setMessage("");
    try {
      const { heard, passed, points } = await readAloud({ packId: pack.id, missionId: mission.id }, recording);
      earn(pack.id, mission.id, "readAloud", points);
      setBonus(passed ? "earned" : "offered");
      if (!passed) setMessage(heard ? "That did not sound like the first sentence. Look at the page and try again." : "I did not hear you. Try again.");
    } catch (error) {
      setBonus("offered");
      setMessage(problemText(error, pack.character.name));
    } finally {
      recording.remove();
    }
  };

  return (
    <View style={styles.night}>
      <Text style={[styles.earned, { color: look.accent }]}>{earned} points for these pages</Text>
      {badge && <Text style={styles.text}>You finished the book. {badge.name} is yours!</Text>}

      {bonus !== "earned" && (
        <View style={[styles.part, { borderColor: look.accent }]}>
          <Text style={styles.text}>For more points, open page {mission.readAloud.page} and read its first sentence aloud.</Text>
          {message !== "" && <Text style={styles.text}>{message}</Text>}
          {bonus === "checking"
            ? <Text style={styles.text}>Checking...</Text>
            : <HoldToTalk look={look} onRecorded={readLine} onProblem={setMessage} />}
        </View>
      )}

      {next && nextBook && (
        <View style={styles.next}>
          <Text style={styles.nextTitle}>Read next: {nextBook.title}, pages {next.mission.pages[0]} to {next.mission.pages[1]}</Text>
          <Button
            label="See the next pages"
            onPress={() => router.replace({ pathname: "/books/[packId]/[missionId]", params: { packId: next.packId, missionId: next.mission.id } })}
            color={look.accent}
            textColor={look.onAccent}
          />
        </View>
      )}
      {!next && <Text style={styles.text}>You have read everything here. Time for a new book from your shelf!</Text>}
      <Button label="Good night" onPress={() => router.replace("/")} color={look.accent} textColor={look.onAccent} outlined />
    </View>
  );
}

const styles = StyleSheet.create({
  night: { gap: 18, paddingTop: 18 },
  earned: { fontSize: 23, fontWeight: "800" },
  text: { fontSize: 18, lineHeight: 27, color: colors.ink },
  part: { borderTopWidth: 1, paddingTop: 16, gap: 14 },
  next: { gap: 12 },
  nextTitle: { fontSize: 19, lineHeight: 27, fontWeight: "700", color: colors.ink },
});
