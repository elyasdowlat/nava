/**
 * پالت Dark Premium — مشترک با وب.
 */
import { StyleSheet } from "react-native";

export const colors = {
  bg: "#0b0d12",
  bgElevated: "#141821",
  bgMuted: "#1a1f2b",
  bgHover: "#232936",
  fg: "#f3f4f8",
  fgMuted: "#a7adb8",
  fgSubtle: "#6b7280",
  accent: "#a78bfa",
  accentStrong: "#8b5cf6",
  accentSoft: "#c4b5fd",
  success: "#34d399",
  warning: "#fbbf24",
  danger: "#f87171",
  border: "#232936",
  borderStrong: "#2d3548",
};

export const commonStyles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.bg,
  },
  container: {
    flex: 1,
    padding: 16,
  },
  title: {
    fontSize: 24,
    fontWeight: "bold",
    color: colors.fg,
  },
  subtitle: {
    fontSize: 14,
    color: colors.fgMuted,
  },
  card: {
    backgroundColor: colors.bgElevated,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 12,
    padding: 12,
  },
  input: {
    backgroundColor: colors.bgElevated,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    color: colors.fg,
    fontSize: 14,
  },
  buttonPrimary: {
    backgroundColor: colors.accentStrong,
    borderRadius: 8,
    paddingVertical: 12,
    paddingHorizontal: 16,
    alignItems: "center",
  },
  buttonPrimaryText: {
    color: "#ffffff",
    fontSize: 14,
    fontWeight: "600",
  },
  buttonSecondary: {
    backgroundColor: colors.bgElevated,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 8,
    paddingVertical: 12,
    paddingHorizontal: 16,
    alignItems: "center",
  },
  buttonSecondaryText: {
    color: colors.fg,
    fontSize: 14,
    fontWeight: "500",
  },
});
