import React, { useEffect, useState } from "react";
import { AppState, Keyboard, Platform, Pressable, StyleSheet, Text, View } from "react-native";import * as Haptics from "expo-haptics";
import Animated, {
  runOnJS,
  useAnimatedReaction,
  useAnimatedStyle,
  useReducedMotion,
} from "react-native-reanimated";
import type { BottomTabBarProps } from "@react-navigation/bottom-tabs";
import { AnimatedTabIcon } from "@/components/AnimatedTabIcon";
import { getAccentColors, getThemeColors } from "@/lib/theme-colors";
import { useThemeStore } from "@/lib/theme-store";
import { useTrackerStore } from "@/store/useTrackerStore";
import { TAB_CONFIG, TAB_ORDER, isTabVisible } from "@/lib/tab-config";
import {
  TAB_BAR_BOTTOM_GAP,
  TAB_BAR_H_MARGIN,
  TAB_BAR_HEIGHT,
  TAB_BAR_HIDDEN_OFFSET,
  TAB_BAR_MAX_WIDTH,
} from "@/lib/tab-bar";
import { getTabBarProgress, hideTabBar, showTabBar } from "@/lib/tab-bar-controller";
import { GlassBackdrop } from "@/components/GlassBackdrop";

export function FloatingTabBar({ state, navigation, insets }: BottomTabBarProps) {
  const { theme } = useThemeStore();
  const c = getThemeColors(theme);
  const accent = getAccentColors(theme);
  const { isEnabled, loaded } = useTrackerStore();
  const progress = getTabBarProgress();
  const reduceMotion = useReducedMotion();
  const [hidden, setHidden] = useState(false);

  useAnimatedReaction(
    () => progress.value < 0.5,
    (isHidden, previous) => {
      if (isHidden !== previous) {
        runOnJS(setHidden)(isHidden);
      }
    },
    [],
  );

  const opacityStyle = useAnimatedStyle(() => ({
    opacity: progress.value,
  }));

  const transformStyle = useAnimatedStyle(() => ({
    transform: [
      { translateY: reduceMotion ? 0 : (1 - progress.value) * TAB_BAR_HIDDEN_OFFSET },
    ],
  }));

  const [moving, setMoving] = useState(false);

  useAnimatedReaction(
    () => progress.value > 0 && progress.value < 1,
    (isMoving, previous) => {
      if (isMoving !== previous) {
        runOnJS(setMoving)(isMoving);
      }
    },
    [],
  );

  useEffect(() => {
    showTabBar(false);
  }, [state.index]);

  useEffect(() => {
    const subscription = AppState.addEventListener("change", (next) => {
      if (next === "active") showTabBar(false);
    });
    return () => subscription.remove();
  }, []);

  useEffect(() => {
    const subscriptions = [
      Keyboard.addListener("keyboardWillShow", hideTabBar),
      Keyboard.addListener("keyboardDidShow", hideTabBar),
      Keyboard.addListener("keyboardWillHide", () => showTabBar(false)),
      Keyboard.addListener("keyboardDidHide", () => showTabBar(false)),
    ];
    return () => subscriptions.forEach((subscription) => subscription.remove());
  }, []);

  const focusedKey = state.routes[state.index]?.key;
  const activePillColor = accent.limeBg;
  const pillBackground = Platform.OS === "web" ? "rgba(255,255,255,0.02)" : c.sheetBg;

  const visibleTabs = TAB_ORDER.filter((name) => isTabVisible(name, isEnabled, loaded));

  return (
    <View
      pointerEvents="box-none"
      style={[
        styles.host,
        { paddingBottom: Math.max(insets.bottom - 8, 0) + TAB_BAR_BOTTOM_GAP, paddingHorizontal: TAB_BAR_H_MARGIN },
      ]}
    >
      <Animated.View
        pointerEvents={hidden ? "none" : "auto"}
        accessibilityElementsHidden={hidden}
        importantForAccessibility={hidden ? "no-hide-descendants" : "auto"}
        style={[
          styles.pill,
          {
            backgroundColor: pillBackground,
            borderColor: c.tabBarBorder,
            shadowColor: "#000000",
          },
          opacityStyle,
          moving ? transformStyle : null,
        ]}
      >
        <View style={styles.clip}>
          <GlassBackdrop />
          <View style={styles.row}>
            {visibleTabs.map((name) => {
              const route = state.routes.find((item) => item.name === name);
              if (!route) return null;

              const config = TAB_CONFIG[name];
              const focused = route.key === focusedKey;

              const handlePress = () => {
                const event = navigation.emit({
                  type: "tabPress",
                  target: route.key,
                  canPreventDefault: true,
                });
                if (!focused && !event.defaultPrevented) {
                  navigation.navigate(route.name, route.params);
                }
                if (Platform.OS !== "web") {
                  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
                }
              };

              const handleLongPress = () => {
                navigation.emit({ type: "tabLongPress", target: route.key });
              };

              return (
                <View key={name} style={styles.itemSlot}>
                  <Pressable
                    onPress={handlePress}
                    onLongPress={handleLongPress}
                    accessibilityRole="button"
                    accessibilityState={{ selected: focused }}
                    accessibilityLabel={config.label}
                  >
                    {({ pressed }) => (
                      <View
                        style={[
                          styles.item,
                          focused && {
                            backgroundColor: activePillColor,
                            shadowColor: accent.lime,
                            shadowOpacity: 0.45,
                            shadowRadius: 14,
                            shadowOffset: { width: 0, height: 0 },
                            elevation: 8,
                          },
                          pressed && { opacity: 0.7 },
                        ]}
                      >
                        <AnimatedTabIcon
                          name={focused ? config.active : config.inactive}
                          size={21}
                          color={focused ? accent.lime : c.tabBarInactive}
                          focused={focused}
                        />
                        <Text
                          numberOfLines={1}
                          adjustsFontSizeToFit
                          style={[
                            styles.label,
                            { color: focused ? accent.lime : c.tabBarInactive },
                          ]}
                        >
                          {config.label}
                        </Text>
                      </View>
                    )}
                  </Pressable>
                </View>
              );
            })}
          </View>
        </View>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  host: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    alignItems: "center",
  },
  pill: {
    width: "100%",
    maxWidth: TAB_BAR_MAX_WIDTH,
    height: TAB_BAR_HEIGHT,
    borderRadius: TAB_BAR_HEIGHT / 2,
    borderWidth: 1,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.28,
    shadowRadius: 18,
    elevation: 12,
  },
  clip: {
    flex: 1,
    width: "100%",
    borderRadius: TAB_BAR_HEIGHT / 2,
    overflow: "hidden",
  },
  row: {
    flex: 1,
    width: "100%",
    flexDirection: "row",
    alignItems: "stretch",
    paddingHorizontal: 6,
  },
  itemSlot: {
    flex: 1,
    height: "100%",
    alignItems: "center",
    justifyContent: "center",
  },
  item: {
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 6,
    paddingVertical: 8,
    borderRadius: (TAB_BAR_HEIGHT - 12) / 2,
  },
  label: {
    textAlign: "center",
    fontFamily: "SpaceGrotesk_700Bold",
    fontSize: 10,
    letterSpacing: 0.5,
    marginTop: 3,
  },
});
