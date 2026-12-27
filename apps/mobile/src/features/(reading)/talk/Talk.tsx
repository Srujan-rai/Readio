import type { Language, Mission, Pack, TalkReply } from "@readio/types";
import { useEffect, useRef, useState } from "react";
import { ActivityIndicator, Image, StyleSheet, Text, View } from "react-native";
import { pictures, voices } from "../../../../../../packs";
import { pickCard, talk } from "../../../services/backend/backend";
import type { Recording } from "../../../services/speech-listener/holdToRecord";
import { play, playSpeech } from "../../../services/speech-speaker/speaker";
import { colors, lookOf } from "../../../theme/theme";
import { Button } from "../../shared/Button";
import { useReader } from "../../shared/ReaderProvider";
import { missionTotal } from "../../shared/scores";
import { GoodNight } from "./GoodNight";
import { HoldToTalk } from "./HoldToTalk";
import { problemText } from "./problemText";
import { afterReply, startTalk } from "./talkFlow";

type Props = { pack: Pack; mission: Mission; language: Language };

export function Talk({ pack, mission, language }: Props) {
  const { scores, earn } = useReader();
  const [state, setState] = useState(() => startTalk(mission));
  const [line, setLine] = useState((mission.correction?.wrongIdea ?? mission.question.text)[language] ?? "");
  const [isThinking, setIsThinking] = useState(false);
  const [problem, setProblem] = useState("");
  const [cards] = useState(() => (Math.random() < 0.5 ? mission.correction?.cards : mission.correction?.cards.toReversed()) ?? []);
  const isHere = useRef(true);
  const look = lookOf(pack.id);
  const name = pack.character.name;

  useEffect(() => {
    isHere.current = true;
    const voice = voices[`${pack.id}/${language}/${mission.id}-${mission.correction ? "wrong-idea" : "question"}`];
    if (voice) play(voice);
    return () => {
      isHere.current = false;
    };
  }, [pack.id, mission, language]);

  const send = async (ask: () => Promise<TalkReply>) => {
    setProblem("");
    setIsThinking(true);
    try {
      const reply = await ask();
      if (!isHere.current) return;
      earn(pack.id, mission.id, state.stage === "question" ? "question" : "correction", reply.points);
      setLine(reply.replyText);
      setState(afterReply(state, reply));
      playSpeech(reply.speech).catch(() => {});
    } catch (error) {
      if (isHere.current) setProblem(problemText(error, name));
    } finally {
      if (isHere.current) setIsThinking(false);
    }
  };

  const answer = (recording: Recording) => {
    const { stage, attempt } = state;
    if (stage !== "correction" && stage !== "question") return recording.remove();
    return send(() =>
      talk({ packId: pack.id, missionId: mission.id, language, step: stage, attempt }, recording).finally(recording.remove));
  };

  const isAsking = state.stage === "correction" || state.stage === "question";
  return (
    <View style={styles.talk}>
      <Image source={pictures[pack.id]!.character} style={state.stage === "goodnight" ? styles.small : styles.character} resizeMode="contain" />
      <Text accessibilityLiveRegion="polite" style={styles.line}>{line}</Text>
      {problem !== "" && <Text style={[styles.problem, { borderColor: look.accent }]}>{problem}</Text>}

      {state.stage === "goodnight" ? (
        <GoodNight pack={pack} mission={mission} language={language} earned={missionTotal(scores, pack.id, mission.id)} />
      ) : (
        <View style={styles.actions}>
          {isThinking && (
            <View style={styles.thinking}>
              <ActivityIndicator color={look.accent} />
              <Text style={styles.note}>{name} is thinking...</Text>
            </View>
          )}
          {!isThinking && isAsking && (
            <>
              <HoldToTalk look={look} onRecorded={answer} onProblem={setProblem} />
              <Text style={styles.note}>
                {state.stage === "correction" ? `Did ${name} get it right? Tell the true story.` : "Say what you think, and why."}
              </Text>
              <Text style={styles.privacy}>Your voice goes to Sarvam to be understood. Readio does not keep it.</Text>
            </>
          )}
          {!isThinking && state.stage === "cards" && cards.map(({ eventId, label }) => (
            <Button
              key={String(eventId)}
              label={label[language] ?? label["en-IN"]}
              onPress={() => send(() => pickCard({ packId: pack.id, missionId: mission.id, language, eventId }))}
              color={look.accent}
              textColor={look.onAccent}
              outlined
            />
          ))}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  talk: { flex: 1 },
  character: { width: "100%", height: 260, marginVertical: 12 },
  small: { width: "100%", height: 130, marginVertical: 8 },
  line: { fontSize: 25, lineHeight: 37, fontWeight: "600", color: colors.ink },
  problem: { fontSize: 18, lineHeight: 26, color: colors.ink, marginTop: 16, padding: 14, borderWidth: 1, borderRadius: 12 },
  actions: { marginTop: "auto", paddingTop: 28, gap: 12 },
  thinking: { minHeight: 84, flexDirection: "row", gap: 12, alignItems: "center", justifyContent: "center" },
  note: { fontSize: 17, lineHeight: 25, color: colors.quiet, textAlign: "center" },
  privacy: { fontSize: 14, lineHeight: 20, color: colors.quiet, textAlign: "center" },
});
