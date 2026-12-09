import { StyleSheet } from "react-native";
import { colors } from "./colors";

export const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.background,
    padding: 20
  },
  centered: {
    flex: 1,
    backgroundColor: colors.background,
    justifyContent: "center",
    alignItems: "center",
    padding: 24
  },
  authScreenContent: {
    flexGrow: 1,
    backgroundColor: colors.background,
    justifyContent: "center",
    alignItems: "center",
    padding: 20
  },
  authCard: {
    width: "100%",
    maxWidth: 480,
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderWidth: 1,
    borderRadius: 24,
    padding: 24
  },
  brandTitle: {
    color: colors.champagneGold,
    fontSize: 24,
    fontWeight: "800",
    textAlign: "center"
  },
  brandTagline: {
    color: colors.ivory,
    fontSize: 11,
    fontWeight: "700",
    letterSpacing: 0.5,
    textAlign: "center",
    marginTop: 6
  },
  authDivider: {
    height: 1,
    backgroundColor: colors.champagneGold,
    opacity: 0.7,
    marginTop: 14,
    marginBottom: 18
  },
  authHeadline: {
    color: colors.ivory,
    fontSize: 20,
    fontWeight: "800",
    textAlign: "center",
    marginBottom: 8
  },
  title: {
    color: colors.ivory,
    fontSize: 28,
    fontWeight: "800",
    marginBottom: 8
  },
  subtitle: {
    color: colors.muted,
    fontSize: 15,
    marginBottom: 20
  },
  label: {
    color: colors.text,
    fontWeight: "700",
    marginBottom: 7,
    marginTop: 12
  },
  input: {
    backgroundColor: colors.surfaceRaised,
    borderColor: colors.border,
    borderWidth: 1,
    borderRadius: 12,
    minHeight: 48,
    paddingHorizontal: 14,
    color: colors.text
  },
  button: {
    backgroundColor: colors.primary,
    borderRadius: 12,
    minHeight: 50,
    justifyContent: "center",
    alignItems: "center",
    marginTop: 18
  },
  buttonText: {
    color: colors.onPrimary,
    fontSize: 16,
    fontWeight: "800"
  },
  buttonTextSecondary: {
    color: colors.ivory
  },
  card: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderWidth: 1,
    borderRadius: 16,
    padding: 16,
    marginBottom: 12
  },
  cardTitle: {
    color: colors.text,
    fontSize: 18,
    fontWeight: "800"
  },
  answerText: {
    color: colors.text
  },
  cardText: {
    color: colors.muted,
    marginTop: 6
  },
  error: {
    color: colors.error,
    marginTop: 10
  }
});
