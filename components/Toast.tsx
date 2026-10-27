import React, { useEffect, useRef, useState } from "react";
import { Animated, Platform, StyleSheet, Text, View } from "react-native";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { getThemeColors, getAccentColors } from "@/lib/theme-colors";
import { useThemeStore } from "@/lib/theme-store";
import { GlassBackdrop } from "@/components/GlassBackdrop";
import type { ToastType } from "@/hooks/useToast";

type ToastProps = {
  visible: boolean;
  message: string;
  type: ToastType;
};

export function Toast({ visible, message, type }: ToastProps) {
  const { theme } = useThemeStore();
  const c = getThemeColors(theme);
  const accent = getAccentColors(theme);
  const opacity = useRef(new Animated.Value(0)).current;
  const [rendered, setRendered] = useState(false);

  useEffect(() => {
    if (visible) {
      setRendered(true);
      Animated.timing(opacity, { toValue: 1, duration: 200, useNativeDriver: true }).start();
    } else {
      Animated.timing(opacity, { toValue: 0, duration: 200, useNativeDriver: true }).start(() => {
        setRendered(false);
      });
    }
  }, [visible, opacity]);

  if (!rendered) return null;

  const isSuccess = type === "success";
  const iconColor = isSuccess ? accent.lime : accent.rose;
  const borderColor = isSuccess ? accent.limeBorder : accent.roseBorder;

  return (
    <Animated.View
      pointerEvents="none"
      accessibilityLiveRegion="polite"
      accessibilityRole="alert"
      style={{
        opacity,
        position: "absolute",
        top: Platform.OS === "web" ? 20 : 60,
        alignSelf: "center",
        zIndex: 9999,
        maxWidth: 360,
        width: "90%",
      }}
    >
      <View
        style={[
          {
            borderRadius: 18,
            borderWidth: 1,
            borderColor,
            backgroundColor: Platform.OS === "web" ? "transparent" : c.sheetBg,
            overflow: "hidden",
          },
          { shadowColor: "#000000", shadowOpacity: 0.4, shadowRadius: 18, shadowOffset: { width: 0, height: 8 }, elevation: 10 },
        ]}
      >
        <GlassBackdrop />
        <View style={{ flexDirection: "row", alignItems: "center", gap: 8, paddingVertical: 12, paddingHorizontal: 16 }}>
          <MaterialCommunityIcons name={isSuccess ? "check-circle" : "alert-circle"} size={18} color={iconColor} />
          <Text style={{ color: c.text, fontFamily: "Inter_700Bold", fontSize: 14, flexShrink: 1 }}>{message}</Text>
        </View>
      </View>
    </Animated.View>
  );
}
