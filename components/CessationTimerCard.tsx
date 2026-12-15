import React from "react";
import { Pressable, View, Text } from "react-native";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { GlassPanel } from "@/components/GlassPanel";
import { useThemeStore } from "@/lib/theme-store";
import { getThemeColors, getAccentColors } from "@/lib/theme-colors";
import type { CessationTimer } from "@/lib/types";
import { formatElapsed, formatMoney, getElapsedParts, moneySaved, nextMilestone, progressToNextMilestone, unitsAvoided } from "@/lib/cessation";

type Props = {
  timer: CessationTimer;
  now: Date;
  onEdit: (timer: CessationTimer) => void;
  onReset: (timer: CessationTimer) => void;
  onArchive: (timer: CessationTimer) => void;
  onDelete: (timer: CessationTimer) => void;
  onRestore?: (timer: CessationTimer) => void;
};

export function CessationTimerCard({ timer, now, onEdit, onReset, onArchive, onDelete, onRestore }: Props) {
  const { theme } = useThemeStore();
  const c = getThemeColors(theme);
  const accent = getAccentColors(theme);

  const archived = timer.status === "archived";
  const parts = getElapsedParts(timer.quit_at, now);
  const units = unitsAvoided(timer, now);
  const saved = moneySaved(timer, now);
  const next = nextMilestone(timer, now);
  const progress = progressToNextMilestone(timer, now);
  const quitDate = new Date(timer.quit_at);
  const iconName = (timer.icon_name ?? "timer-off") as any;

  const actionText = (label: string, color: string, onPress: () => void) => (
    <Pressable key={label} onPress={onPress} hitSlop={{ top: 8, bottom: 8, left: 6, right: 6 }}>
      <Text style={{ color, fontFamily: "Inter_700Bold", fontSize: 13 }}>{label}</Text>
    </Pressable>
  );

  return (
    <GlassPanel className="p-5 mb-4" style={archived ? { opacity: 0.65 } : undefined}>
      <View className="flex-row items-center gap-3">
        <View
          className="items-center justify-center rounded-xl"
          style={{ width: 44, height: 44, backgroundColor: accent.limeBg, borderWidth: 1, borderColor: accent.limeBorder }}
        >
          <MaterialCommunityIcons name={iconName} size={24} color={accent.lime} />
        </View>
        <View className="flex-1">
          <Text style={{ color: c.text, fontFamily: "Inter_700Bold", fontSize: 17 }} numberOfLines={1}>
            {timer.name}
          </Text>
          <Text style={{ color: c.textMuted, fontFamily: "Inter_400Regular", fontSize: 12, marginTop: 2 }}>
            Quit {quitDate.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })} at{" "}
            {quitDate.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })}
          </Text>
        </View>
        {archived ? (
          <Text style={{ color: c.textMuted, fontFamily: "SpaceGrotesk_700Bold", fontSize: 11, letterSpacing: 0.5 }}>ARCHIVED</Text>
        ) : null}
      </View>

      <Text
        style={{
          color: archived ? c.textSecondary : c.text,
          fontFamily: "SpaceGrotesk_600SemiBold",
          fontSize: 34,
          letterSpacing: -1,
          marginTop: 16,
        }}
      >
        {formatElapsed(parts)}
      </Text>
      <Text style={{ color: c.textMuted, fontFamily: "Inter_400Regular", fontSize: 12, marginTop: 2 }}>
        {archived ? "Timer archived" : "time free"}
      </Text>

      <View className="flex-row gap-3" style={{ marginTop: 16 }}>
        <View className="flex-1 rounded-xl px-3 py-3" style={{ backgroundColor: c.cardBgAlt, borderWidth: 1, borderColor: c.divider }}>
          <Text style={{ color: accent.cyan, fontFamily: "SpaceGrotesk_600SemiBold", fontSize: 18 }}>
            {Math.round(units).toLocaleString()}
          </Text>
          <Text style={{ color: c.textMuted, fontFamily: "Inter_400Regular", fontSize: 11, marginTop: 2 }}>
            {timer.unit_label} avoided
          </Text>
        </View>
        <View className="flex-1 rounded-xl px-3 py-3" style={{ backgroundColor: c.cardBgAlt, borderWidth: 1, borderColor: c.divider }}>
          <Text style={{ color: accent.mint, fontFamily: "SpaceGrotesk_600SemiBold", fontSize: 18 }}>
            {formatMoney(saved, timer.currency_symbol)}
          </Text>
          <Text style={{ color: c.textMuted, fontFamily: "Inter_400Regular", fontSize: 11, marginTop: 2 }}>saved</Text>
        </View>
      </View>

      {next && !archived ? (
        <View style={{ marginTop: 16 }}>
          <View className="flex-row justify-between items-center" style={{ marginBottom: 6 }}>
            <Text style={{ color: c.textSecondary, fontFamily: "Inter_400Regular", fontSize: 12 }}>
              Next milestone: {next.days} day{next.days === 1 ? "" : "s"}
            </Text>
            <Text style={{ color: c.textMuted, fontFamily: "Inter_400Regular", fontSize: 12 }}>
              {next.at.toLocaleDateString("en-GB", { day: "numeric", month: "short" })}
            </Text>
          </View>
          <View className="h-1 rounded-full overflow-hidden" style={{ backgroundColor: c.progressTrack }}>
            <View className="h-full rounded-full" style={{ width: `${Math.round(progress * 100)}%`, backgroundColor: accent.lime }} />
          </View>
        </View>
      ) : null}

      {timer.notes ? (
        <Text style={{ color: c.textSecondary, fontFamily: "Inter_400Regular", fontSize: 13, marginTop: 12 }}>{timer.notes}</Text>
      ) : null}

      <View className="flex-row items-center gap-5" style={{ marginTop: 16, paddingTop: 14, borderTopWidth: 1, borderTopColor: c.divider }}>
        {archived ? (
          <>
            {onRestore ? actionText("Restore", accent.lime, () => onRestore(timer)) : null}
            {actionText("Delete", accent.rose, () => onDelete(timer))}
          </>
        ) : (
          <>
            {actionText("Edit", c.textSecondary, () => onEdit(timer))}
            {actionText("Reset", accent.amber, () => onReset(timer))}
            {actionText("Archive", c.textMuted, () => onArchive(timer))}
            {actionText("Delete", accent.rose, () => onDelete(timer))}
          </>
        )}
      </View>
    </GlassPanel>
  );
}
