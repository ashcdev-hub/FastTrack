import { Easing, makeMutable, withTiming, type SharedValue } from "react-native-reanimated";
import { TAB_BAR_IDLE_HIDE_MS } from "./tab-bar";

let progress: SharedValue<number> | null = null;
let idleTimer: ReturnType<typeof setTimeout> | null = null;
let generation = 0;

function getProgress() {
  if (!progress) {
    progress = makeMutable(1);
  }
  return progress;
}

function clearIdleTimer() {
  if (idleTimer) {
    clearTimeout(idleTimer);
    idleTimer = null;
  }
}

export function getTabBarProgress() {
  return getProgress();
}

export function showTabBar(autoHide = true) {
  const current = ++generation;
  clearIdleTimer();
  getProgress().value = withTiming(1, { duration: 180, easing: Easing.out(Easing.quad) });

  if (autoHide) {
    idleTimer = setTimeout(() => {
      if (current === generation) {
        hideTabBar();
      }
    }, TAB_BAR_IDLE_HIDE_MS);
  }
}

export function hideTabBar() {
  ++generation;
  clearIdleTimer();
  getProgress().value = withTiming(0, { duration: 220, easing: Easing.in(Easing.quad) });
}
