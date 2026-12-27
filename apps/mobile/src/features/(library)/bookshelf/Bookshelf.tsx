import { myBooks, nextMission, type MyBook } from "@readio/logic";
import type { Language } from "@readio/types";
import { useRouter } from "expo-router";
import { Image, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { books, pictures } from "../../../../../../packs";
import { colors, LARGEST_WIDTH, lookOf } from "../../../theme/theme";
import { useReader } from "../../shared/ReaderProvider";
import { finishedMissions, totalPoints } from "../../shared/scores";

const LANGUAGES: { id: Language; name: string }[] = [
  { id: "en-IN", name: "English" },
  { id: "hi-IN", name: "हिन्दी" },
  { id: "kn-IN", name: "ಕನ್ನಡ" },
];

const LISTS: { status: MyBook["status"]; title: string }[] = [
  { status: "reading", title: "Reading now" },
  { status: "new", title: "Not started" },
  { status: "finished", title: "Finished" },
];

export function Bookshelf() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { language, setLanguage, scores, reading } = useReader();
  const finished = finishedMissions(scores);
  const readable = books.filter(({ missions }) => missions[0]!.hook[language]);
  const shelf = myBooks(readable, finished);
  const badges = shelf.filter(({ badge }) => badge);

  const open = (packId: string) => {
    const pack = books.find(({ id }) => id === packId)!;
    const next = nextMission([pack], packId, finished, language)?.mission ?? pack.missions[0]!;
    const missionId = reading?.packId === packId ? reading.missionId : next.id;
    router.push({ pathname: "/books/[packId]/[missionId]", params: { packId, missionId } });
  };

  return (
    <ScrollView style={styles.screen} contentContainerStyle={[styles.content, { paddingTop: insets.top + 20, paddingBottom: insets.bottom + 28 }]}>
      <View style={styles.header}>
        <Text accessibilityRole="header" style={styles.title}>My books</Text>
        <Text style={styles.points}>{totalPoints(scores)} points</Text>
      </View>

      <View style={styles.languages}>
        {LANGUAGES.map(({ id, name }) => (
          <Pressable
            key={id}
            accessibilityRole="button"
            accessibilityState={{ selected: id === language }}
            onPress={() => setLanguage(id)}
            style={[styles.language, id === language && styles.chosen]}
          >
            <Text style={[styles.languageName, id === language && styles.chosenName]}>{name}</Text>
          </Pressable>
        ))}
      </View>

      {LISTS.map(({ status, title }) => {
        const list = shelf.filter((book) => book.status === status);
        if (list.length === 0) return null;
        return (
          <View key={status} style={styles.list}>
            <Text accessibilityRole="header" style={styles.listTitle}>{title}</Text>
            {list.map((book) => <BookCard key={book.packId} book={book} isOpen={reading?.packId === book.packId} onPress={() => open(book.packId)} />)}
          </View>
        );
      })}
      {readable.length < books.length && <Text style={styles.note}>More books are ready in English.</Text>}

      {badges.length > 0 && (
        <View style={styles.list}>
          <Text accessibilityRole="header" style={styles.listTitle}>Friends you collected</Text>
          <View style={styles.badges}>
            {badges.map(({ packId, badge }) => (
              <View key={packId} style={styles.badge}>
                <Image source={pictures[packId]!.character} style={[styles.badgePicture, { borderColor: lookOf(packId).accent }]} />
                <Text style={styles.badgeName}>{badge!.name}</Text>
              </View>
            ))}
          </View>
        </View>
      )}

      <View style={styles.credits}>
        {readable.map(({ id, title, credit, license }) => (
          <Text key={id} style={styles.credit}>{title}. {credit} {license}. Pictures cropped.</Text>
        ))}
      </View>
    </ScrollView>
  );
}

function BookCard({ book, isOpen, onPress }: { book: MyBook; isOpen: boolean; onPress: () => void }) {
  const { accent } = lookOf(book.packId);
  return (
    <Pressable accessibilityRole="button" onPress={onPress} style={({ pressed }) => [styles.card, pressed && { opacity: 0.85 }]}>
      <View style={styles.cover}>
        <Image source={pictures[book.packId]!.cover} style={styles.coverPicture} resizeMode="cover" accessibilityIgnoresInvertColors />
      </View>
      <View style={styles.cardText}>
        <Text style={styles.bookTitle}>{book.title}</Text>
        <Text style={styles.pages}>{book.pagesRead} of {book.pagesTotal} pages read{isOpen ? ". You are reading now." : ""}</Text>
        <View style={styles.track}>
          <View style={{ width: `${(100 * book.pagesRead) / book.pagesTotal}%`, height: "100%", backgroundColor: accent }} />
        </View>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.shelf },
  content: { paddingHorizontal: 20, width: "100%", maxWidth: LARGEST_WIDTH, alignSelf: "center", gap: 22 },
  header: { flexDirection: "row", alignItems: "baseline", justifyContent: "space-between" },
  title: { fontSize: 34, fontWeight: "800", color: colors.ink },
  points: { fontSize: 18, fontWeight: "700", color: colors.quiet },
  languages: { flexDirection: "row", gap: 8 },
  language: { flex: 1, minHeight: 48, borderRadius: 12, borderWidth: 1, borderColor: colors.line, alignItems: "center", justifyContent: "center" },
  chosen: { backgroundColor: colors.ink, borderColor: colors.ink },
  languageName: { fontSize: 17, color: colors.ink },
  chosenName: { color: colors.card, fontWeight: "700" },
  list: { gap: 12 },
  listTitle: { fontSize: 20, fontWeight: "700", color: colors.ink },
  card: { backgroundColor: colors.card, borderRadius: 16, overflow: "hidden", borderWidth: 1, borderColor: colors.line },
  cover: { width: "100%", aspectRatio: 2.07 },
  coverPicture: { width: "100%", height: "100%" },
  cardText: { padding: 16, gap: 6 },
  bookTitle: { fontSize: 21, fontWeight: "700", color: colors.ink },
  pages: { fontSize: 16, color: colors.quiet },
  track: { height: 8, borderRadius: 4, backgroundColor: colors.line, overflow: "hidden", marginTop: 4 },
  note: { fontSize: 16, color: colors.quiet },
  badges: { flexDirection: "row", flexWrap: "wrap", gap: 18 },
  badge: { alignItems: "center", gap: 6 },
  badgePicture: { width: 84, height: 84, borderRadius: 42, borderWidth: 3 },
  badgeName: { fontSize: 16, fontWeight: "600", color: colors.ink },
  credits: { gap: 6, marginTop: 8 },
  credit: { fontSize: 13, lineHeight: 18, color: colors.quiet },
});
