import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { ReaderProvider } from "../features/shared/ReaderProvider";
import { deleteOldRecordings } from "../services/speech-listener/recorder";

try {
  deleteOldRecordings();
} catch {
  // Tried again the next time the app opens.
}

export default function Layout() {
  return (
    <SafeAreaProvider>
      <ReaderProvider>
        <StatusBar style="auto" />
        <Stack screenOptions={{ headerShown: false, title: "Readio" }} />
      </ReaderProvider>
    </SafeAreaProvider>
  );
}
