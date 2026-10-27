import React from "react";
import { View, Pressable, type ViewProps, type PressableProps } from "react-native";
import { useThemeStore } from "@/lib/theme-store";
import { getThemeColors } from "@/lib/theme-colors";

type GlassPanelProps = ViewProps & {
  children: React.ReactNode;
  className?: string;
  as?: "view" | "pressable";
  onPress?: PressableProps["onPress"];
  rounded?: boolean;
};

export function GlassPanel({ children, className = "", style, as = "view", onPress, rounded = true, ...props }: GlassPanelProps) {
  const { theme } = useThemeStore();

  const c = getThemeColors(theme);
  const glassStyle = {
    backgroundColor: c.sheetBg,
    borderWidth: 1,
    borderColor: c.sheetBorder,
  };

  if (as === "pressable") {
    return (
      <Pressable
        className={`${rounded ? "rounded-xl " : ""}${className}`}
        style={[glassStyle, style]}
        onPress={onPress}
        {...(props as any)}
      >
        {children}
      </Pressable>
    );
  }

  return (
    <View
      className={`${rounded ? "rounded-xl " : ""}${className}`}
      style={[glassStyle, style]}
      {...props}
    >
      {children}
    </View>
  );
}
