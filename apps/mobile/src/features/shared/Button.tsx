import { Pressable, StyleSheet, Text } from "react-native";

type Props = { label: string; onPress: () => void; color: string; textColor: string; outlined?: boolean };

export function Button({ label, onPress, color, textColor, outlined = false }: Props) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [
        styles.button, { borderColor: color, backgroundColor: outlined ? "transparent" : color, opacity: pressed ? 0.75 : 1 },
      ]}
    >
      <Text style={[styles.label, { color: outlined ? color : textColor }]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: { minHeight: 56, borderRadius: 14, borderWidth: 2, paddingHorizontal: 22, paddingVertical: 12, alignItems: "center", justifyContent: "center" },
  label: { fontSize: 19, fontWeight: "700", textAlign: "center" },
});
