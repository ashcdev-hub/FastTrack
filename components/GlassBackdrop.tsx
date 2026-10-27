import React, { useEffect, useRef } from "react";
import { Platform, StyleSheet, View, type StyleProp, type ViewStyle } from "react-native";
import { BlurView } from "expo-blur";

type GlassBackdropProps = {
  style?: StyleProp<ViewStyle>;
};

const WEB_FILTER = "blur(26px) saturate(170%)";

export function GlassBackdrop({ style }: GlassBackdropProps) {
  const webRef = useRef<View>(null);

  useEffect(() => {
    if (Platform.OS !== "web") return;
    const node = webRef.current as unknown as HTMLElement | null;
    if (!node?.style) return;
    node.style.backdropFilter = WEB_FILTER;
    node.style.setProperty("-webkit-backdrop-filter", WEB_FILTER);
  }, []);

  if (Platform.OS === "web") {
    return (
      <View
        ref={webRef}
        pointerEvents="none"
        style={[
          StyleSheet.absoluteFill,
          { backgroundColor: "rgba(18,18,20,0.28)" },
          style,
        ]}
      />
    );
  }

  return (
    <BlurView
      tint="dark"
      intensity={90}
      style={[StyleSheet.absoluteFill, style]}
      pointerEvents="none"
    />
  );
}
