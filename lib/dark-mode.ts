import { Platform } from "react-native";
import { getThemeColors } from "./theme-colors";

export function applyTheme() {
  if (Platform.OS !== "web") return;

  const root = document.documentElement;
  root.classList.add("dark");
  root.style.backgroundColor = getThemeColors().bg;
}
