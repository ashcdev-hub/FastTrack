import { useCallback } from "react";
import { runOnJS, useAnimatedScrollHandler, useSharedValue } from "react-native-reanimated";
import { useFocusEffect } from "expo-router";
import { showTabBar } from "@/lib/tab-bar-controller";

const MIN_DELTA = 8;
const EMIT_INTERVAL_MS = 350;
const SCROLLABLE_SLACK = 8;

export function useTabBarAutoHide() {
  const lastY = useSharedValue(0);
  const lastEmit = useSharedValue(0);

  const onScroll = useAnimatedScrollHandler({
    onScroll: (event) => {
      const { contentOffset, contentSize, layoutMeasurement } = event;
      const y = contentOffset.y;
      const now = Date.now();
      const scrollable = contentSize.height > layoutMeasurement.height + SCROLLABLE_SLACK;

      if (
        scrollable &&
        Math.abs(y - lastY.value) >= MIN_DELTA &&
        now - lastEmit.value >= EMIT_INTERVAL_MS
      ) {
        lastEmit.value = now;
        runOnJS(showTabBar)(true);
      }

      lastY.value = y;
    },
  });

  useFocusEffect(
    useCallback(() => {
      showTabBar(false);
    }, []),
  );

  return { onScroll };
}
