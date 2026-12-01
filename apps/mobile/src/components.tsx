import { Pressable, ScrollView, StyleSheet, Text, TextInput, type TextInputProps, type ViewProps } from "react-native";

export const colors = { bg: "#0D1411", panel: "#17221C", muted: "#A8B7B0", line: "#304438", text: "#F8FAFC", green: "#22C55E", greenText: "#4ADE80", error: "#FCA5A5" };

export const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.bg }, content: { width: "100%", maxWidth: 720, alignSelf: "center", padding: 20, gap: 12, paddingBottom: 34 },
  title: { color: colors.text, fontSize: 34, fontWeight: "800", letterSpacing: -1 },
  heading: { color: colors.text, fontSize: 21, fontWeight: "700" }, text: { color: colors.muted, fontSize: 15, lineHeight: 23 },
  panel: { backgroundColor: colors.panel, borderRadius: 12, borderWidth: 1, borderColor: colors.line, gap: 8, padding: 15 },
  button: { backgroundColor: colors.green, minHeight: 47, borderRadius: 9, alignItems: "center", justifyContent: "center", paddingHorizontal: 12 },
  outline: { backgroundColor: colors.panel, borderColor: colors.line, borderWidth: 1 },
  buttonText: { color: "#102519", fontWeight: "800", fontSize: 15 }, outlineText: { color: colors.text },
  field: { color: colors.text, backgroundColor: colors.panel, borderWidth: 1, borderColor: colors.line, minHeight: 47, paddingHorizontal: 12, paddingVertical: 9, borderRadius: 9, fontSize: 16 },
  label: { color: colors.text, fontWeight: "600", marginTop: 4 }, error: { color: colors.error, fontSize: 15 },
  price: { color: colors.greenText, fontSize: 16, fontWeight: "800" },
});

export function Screen({ children }: ViewProps) {
  return <ScrollView style={styles.page} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">{children}</ScrollView>;
}
export function Button({ label, onPress, outline = false, disabled = false }: { label: string; onPress: () => void; outline?: boolean; disabled?: boolean }) {
  return <Pressable accessibilityRole="button" accessibilityState={{ disabled }} disabled={disabled} onPress={onPress}
    style={[styles.button, outline && styles.outline, disabled && { opacity: 0.5 }]}><Text style={[styles.buttonText, outline && styles.outlineText]}>{label}</Text></Pressable>;
}
export function Field({ label, ...props }: TextInputProps & { label: string }) {
  return <><Text style={styles.label}>{label}</Text><TextInput {...props} accessibilityLabel={label} placeholderTextColor={colors.muted} style={styles.field} /></>;
}

