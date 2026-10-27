import { create } from "zustand";

type ThemeStore = {
  theme: "dark";
};

export const useThemeStore = create<ThemeStore>(() => ({
  theme: "dark",
}));
