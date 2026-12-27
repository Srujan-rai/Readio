import { Redirect, useLocalSearchParams } from "expo-router";
import { books } from "../../../../../../packs";
import { MissionScreen } from "../../../features/(reading)/mission/MissionScreen";

export default function MissionRoute() {
  const { packId, missionId } = useLocalSearchParams<{ packId: string; missionId: string }>();
  const pack = books.find(({ id }) => id === packId);
  const mission = pack?.missions.find(({ id }) => id === missionId);
  if (!pack || !mission) return <Redirect href="/" />;
  // The key starts a fresh screen when the reader goes straight to the next pages.
  return <MissionScreen key={`${packId}/${missionId}`} pack={pack} mission={mission} />;
}
