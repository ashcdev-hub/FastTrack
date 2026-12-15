import type { MaterialCommunityIcons } from "@expo/vector-icons";
import type { TrackerId } from "@/lib/types";

type TabName = "index" | "fast" | "workouts" | "log-food" | "cessation" | "period" | "profile";

export const TAB_CONFIG: Record<
  TabName,
  {
    label: string;
    active: keyof typeof MaterialCommunityIcons.glyphMap;
    inactive: keyof typeof MaterialCommunityIcons.glyphMap;
  }
> = {
  index: { label: "Home", active: "view-dashboard", inactive: "view-dashboard-outline" },
  fast: { label: "Fast", active: "timer", inactive: "timer-outline" },
  workouts: { label: "Workout", active: "dumbbell", inactive: "dumbbell" },
  "log-food": { label: "Food", active: "food-apple", inactive: "food-apple-outline" },
  cessation: { label: "Quit", active: "timer-off", inactive: "timer-off-outline" },
  period: { label: "Period", active: "calendar-heart", inactive: "calendar-heart-outline" },
  profile: { label: "Profile", active: "account-circle", inactive: "account-circle-outline" },
};

export const TAB_ORDER: TabName[] = ["index", "fast", "workouts", "log-food", "cessation", "period", "profile"];

export const TAB_TRACKER: Record<TabName, TrackerId | null> = {
  index: null,
  fast: "fasting",
  workouts: "workouts",
  "log-food": "food",
  cessation: "cessation",
  period: "period",
  profile: null,
};

export function isTabVisible(name: TabName, isEnabled: (id: TrackerId) => boolean, loaded: boolean) {
  const tracker = TAB_TRACKER[name];
  return tracker === null || !loaded || isEnabled(tracker);
}
