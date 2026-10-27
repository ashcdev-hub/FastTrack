import React, { useEffect, useState } from "react";
import { Platform, Pressable, useWindowDimensions, View, type PressableProps, type StyleProp, type ViewStyle } from "react-native";
import Animated, {
  runOnJS,
  useAnimatedKeyboard,
  useAnimatedReaction,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSpring,
} from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useThemeStore } from "@/lib/theme-store";
import { getThemeColors } from "@/lib/theme-colors";
import { GLASS_RADIUS, GLASS_SHEET_MAX_WIDTH } from "@/lib/glass";
import { GlassBackdrop } from "@/components/GlassBackdrop";

type GlassSheetProps = Omit<PressableProps, "style" | "children"> & {
  children?: React.ReactNode;
  className?: string;
  style?: StyleProp<ViewStyle>;
  floating?: boolean;
  showHandle?: boolean;
};

export function GlassSheet({ children, className = "", style, floating = true, showHandle = true, ...props }: GlassSheetProps) {
  const { theme } = useThemeStore();
  const c = getThemeColors(theme);
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const keyboard = useAnimatedKeyboard();
  const reduceMotion = useReducedMotion();
  const entered = useSharedValue(0);
  const [settled, setSettled] = useState(false);
  const [keyboardOpen, setKeyboardOpen] = useState(false);

  const isWeb = Platform.OS === "web";
  const isWide = floating && width > 560;

  useEffect(() => {
    entered.value = withSpring(1, { damping: 20, stiffness: 240, mass: 0.9 }, (finished) => {
      if (finished) {
        runOnJS(setSettled)(true);
      }
    });
  }, [entered]);

  useAnimatedReaction(
    () => keyboard.height.value > 1,
    (open, previous) => {
      if (open !== previous) {
        runOnJS(setKeyboardOpen)(open);
      }
    },
    [],
  );

  const animatedStyle = useAnimatedStyle(() => {
    const lift = Math.max(keyboard.height.value - insets.bottom, 0);
    return {
      opacity: entered.value,
      transform: [{ translateY: (reduceMotion ? 0 : (1 - entered.value) * 36) - lift }],
    };
  });

  // A transformed/translucent ancestor becomes a new backdrop root on web, which
  // silently disables backdrop-filter. Drop the animated style once the entrance
  // has settled so the blur can sample the screen behind the sheet.
  const needsAnimation = !settled || keyboardOpen;

  return (
    <Animated.View
      style={[
        {
          borderRadius: GLASS_RADIUS,
          shadowColor: "#000000",
          shadowOpacity: 0.45,
          shadowRadius: 28,
          shadowOffset: { width: 0, height: 12 },
          elevation: 18,
          flexShrink: 1,
        },
        floating &&
          (isWide
            ? { width: GLASS_SHEET_MAX_WIDTH, alignSelf: "center" as const, marginBottom: insets.bottom + 12 }
            : { marginHorizontal: 12, marginBottom: insets.bottom + 12 }),
        style,
        needsAnimation ? animatedStyle : null,
      ]}
    >
      <Pressable
        onStartShouldSetResponder={() => true}
        className={`overflow-hidden ${className}`}
        style={{
          borderRadius: GLASS_RADIUS,
          borderWidth: 1,
          borderColor: c.sheetBorder,
          backgroundColor: isWeb ? "transparent" : c.sheetBg,
          flexShrink: 1,
        }}
        {...props}
      >
        <GlassBackdrop />
        <View
          pointerEvents="none"
          style={{
            position: "absolute",
            top: 0,
            left: 18,
            right: 18,
            height: 1,
            backgroundColor: "rgba(255,255,255,0.18)",
          }}
        />
        {floating && showHandle && (
          <View
            pointerEvents="none"
            style={{
              position: "absolute",
              top: 8,
              alignSelf: "center",
              width: 36,
              height: 4,
              borderRadius: 2,
              backgroundColor: "rgba(255,255,255,0.22)",
            }}
          />
        )}
        {children}
      </Pressable>
    </Animated.View>
  );
}
