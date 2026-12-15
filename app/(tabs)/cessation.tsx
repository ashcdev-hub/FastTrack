import React, { useEffect, useRef, useState } from "react";
import { AppState, Modal, Pressable, ScrollView, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import Animated from "react-native-reanimated";
import { useTabBarAutoHide } from "@/hooks/useTabBarAutoHide";
import { TAB_CONTENT_BOTTOM } from "@/lib/tab-bar";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useAuth } from "@/hooks/useAuth";
import { useCessationTimers } from "@/hooks/useCessationTimers";
import type { CessationInput } from "@/hooks/useCessationTimers";
import { useThemeStore } from "@/lib/theme-store";
import { getThemeColors, getAccentColors } from "@/lib/theme-colors";
import { GlassPanel } from "@/components/GlassPanel";
import { GlassSheet } from "@/components/GlassSheet";
import { CessationTimerCard } from "@/components/CessationTimerCard";
import { CessationFormModal } from "@/components/CessationFormModal";
import { AmbientBackground } from "@/components/AmbientBackground";
import { FastTrackHeader } from "@/components/FastTrackHeader";
import { cancelCessationMilestones, scheduleCessationMilestones } from "@/lib/notifications";
import { useScrollToTop } from "@react-navigation/native";
import type { CessationTimer } from "@/lib/types";

type ConfirmState = { kind: "reset" | "delete"; timer: CessationTimer } | null;

export default function CessationScreen() {
  const { user } = useAuth();
  const { activeTimers, archivedTimers, loading, createTimer, updateTimer, resetTimer, archiveTimer, deleteTimer, isSaving } =
    useCessationTimers(user?.id);
  const { theme } = useThemeStore();
  const c = getThemeColors(theme);
  const accent = getAccentColors(theme);
  const scrollRef = useRef<ScrollView>(null);
  useScrollToTop(scrollRef as any);
  const { onScroll } = useTabBarAutoHide();

  const [now, setNow] = useState(() => new Date());
  const [formVisible, setFormVisible] = useState(false);
  const [editing, setEditing] = useState<CessationTimer | null>(null);
  const [confirm, setConfirm] = useState<ConfirmState>(null);

  useEffect(() => {
    let interval: ReturnType<typeof setInterval> | null = null;
    const start = () => {
      if (interval) return;
      setNow(new Date());
      interval = setInterval(() => setNow(new Date()), 1000);
    };
    const stop = () => {
      if (interval) clearInterval(interval);
      interval = null;
    };
    start();
    const sub = AppState.addEventListener("change", (state) => {
      if (state === "active") start();
      else stop();
    });
    return () => {
      stop();
      sub.remove();
    };
  }, []);

  const openCreate = () => {
    setEditing(null);
    setFormVisible(true);
  };

  const openEdit = (timer: CessationTimer) => {
    setEditing(timer);
    setFormVisible(true);
  };

  const handleSave = async (input: CessationInput) => {
    if (editing) {
      await updateTimer({ id: editing.id, updates: { ...input } });
      await scheduleCessationMilestones(editing.id, input.name, input.quit_at);
    } else {
      const created = (await createTimer(input)) as CessationTimer | null;
      if (created) {
        await scheduleCessationMilestones(created.id, created.name, created.quit_at);
      }
    }
    setEditing(null);
    setFormVisible(false);
  };

  const handleConfirm = async () => {
    if (!confirm) return;
    const { kind, timer } = confirm;
    setConfirm(null);
    if (kind === "reset") {
      const result = (await resetTimer(timer.id)) as { id: string; quit_at: string } | null;
      await scheduleCessationMilestones(timer.id, timer.name, result?.quit_at ?? new Date().toISOString());
    } else {
      await deleteTimer(timer.id);
      await cancelCessationMilestones(timer.id);
    }
  };

  const handleArchive = async (timer: CessationTimer) => {
    await archiveTimer(timer.id);
    await cancelCessationMilestones(timer.id);
  };

  const handleRestore = async (timer: CessationTimer) => {
    await updateTimer({ id: timer.id, updates: { status: "active" } });
    await scheduleCessationMilestones(timer.id, timer.name, timer.quit_at);
  };

  return (
    <SafeAreaView className="flex-1" style={{ backgroundColor: c.bg }}>
      <AmbientBackground />
      <FastTrackHeader />

      <Animated.ScrollView
        ref={scrollRef as any}
        onScroll={onScroll}
        scrollEventThrottle={16}
        contentContainerStyle={{ paddingBottom: TAB_CONTENT_BOTTOM, paddingHorizontal: 20, paddingTop: 24 }}
        showsVerticalScrollIndicator={false}
      >
        <View className="flex-row items-center justify-between mb-section-gap">
          <View className="flex-1">
            <Text style={{ color: c.text, fontFamily: "Inter_700Bold", fontSize: 24 }}>Quit habits</Text>
            <Text style={{ color: c.textMuted, fontFamily: "Inter_400Regular", fontSize: 13, marginTop: 4 }}>
              Timers for quitting, and what you save along the way
            </Text>
          </View>
          <Pressable
            onPress={openCreate}
            className="flex-row items-center gap-1.5 rounded-xl px-3 py-2.5"
            style={{ backgroundColor: accent.lime }}
            accessibilityRole="button"
            accessibilityLabel="New quit timer"
          >
            <MaterialCommunityIcons name="plus" size={18} color={c.textOnAccent} />
            <Text style={{ color: c.textOnAccent, fontFamily: "Inter_700Bold", fontSize: 14 }}>New</Text>
          </Pressable>
        </View>

        {loading && activeTimers.length === 0 && archivedTimers.length === 0 ? (
          <GlassPanel className="p-5 mb-4">
            <Text style={{ color: c.textMuted, fontFamily: "Inter_400Regular" }}>Loading your timers...</Text>
          </GlassPanel>
        ) : null}

        {activeTimers.map((timer) => (
          <CessationTimerCard
            key={timer.id}
            timer={timer}
            now={now}
            onEdit={openEdit}
            onReset={(t) => setConfirm({ kind: "reset", timer: t })}
            onArchive={handleArchive}
            onDelete={(t) => setConfirm({ kind: "delete", timer: t })}
          />
        ))}

        {!loading && activeTimers.length === 0 && archivedTimers.length === 0 ? (
          <GlassPanel className="p-6 mb-4">
            <View className="items-center">
              <View
                className="items-center justify-center rounded-full mb-4"
                style={{ width: 64, height: 64, backgroundColor: accent.limeBg, borderWidth: 1, borderColor: accent.limeBorder }}
              >
                <MaterialCommunityIcons name="timer-off-outline" size={32} color={accent.lime} />
              </View>
              <Text style={{ color: c.text, fontFamily: "Inter_700Bold", fontSize: 18, textAlign: "center" }}>
                No quit timers yet
              </Text>
              <Text style={{ color: c.textMuted, fontFamily: "Inter_400Regular", fontSize: 14, textAlign: "center", marginTop: 8, lineHeight: 20 }}>
                Start a timer for smoking, vaping, alcohol, or any habit you want to leave behind. You can run several at once.
              </Text>
              <Pressable onPress={openCreate} className="rounded-xl px-5 py-3 mt-5" style={{ backgroundColor: accent.lime }}>
                <Text style={{ color: c.textOnAccent, fontFamily: "Inter_700Bold" }}>Start a quit timer</Text>
              </Pressable>
            </View>
          </GlassPanel>
        ) : null}

        {archivedTimers.length > 0 ? (
          <>
            <Text
              style={{
                color: c.textMuted,
                fontFamily: "SpaceGrotesk_700Bold",
                fontSize: 10,
                letterSpacing: 0.5,
                textTransform: "uppercase",
                marginTop: 8,
                marginBottom: 12,
              }}
            >
              Archived
            </Text>
            {archivedTimers.map((timer) => (
              <CessationTimerCard
                key={timer.id}
                timer={timer}
                now={now}
                onEdit={openEdit}
                onReset={(t) => setConfirm({ kind: "reset", timer: t })}
                onArchive={handleArchive}
                onDelete={(t) => setConfirm({ kind: "delete", timer: t })}
                onRestore={handleRestore}
              />
            ))}
          </>
        ) : null}

        <View className="p-5 mb-4" style={{ backgroundColor: c.cardBg, borderWidth: 1, borderColor: c.cardBorder, borderRadius: 16 }}>
          <Text style={{ color: c.textMuted, fontFamily: "SpaceGrotesk_700Bold", fontSize: 10, letterSpacing: 0.5, marginBottom: 6, textTransform: "uppercase" }}>
            How savings are counted
          </Text>
          <Text style={{ color: c.textMuted, fontFamily: "Inter_400Regular", fontSize: 12, lineHeight: 17 }}>
            Based on the daily amount and cost per unit you entered. Your timers and notes stay private to your account.
            If you slip, reset the timer and start again. Progress is progress.
          </Text>
        </View>
      </Animated.ScrollView>

      <CessationFormModal
        visible={formVisible}
        initial={editing}
        saving={isSaving}
        onClose={() => {
          setFormVisible(false);
          setEditing(null);
        }}
        onSave={handleSave}
      />

      <Modal visible={!!confirm} transparent animationType="fade" onRequestClose={() => setConfirm(null)}>
        <Pressable className="flex-1 justify-end" style={{ backgroundColor: c.overlay }} onPress={() => setConfirm(null)}>
          <GlassSheet className="p-6">
            <Text style={{ color: c.text, fontFamily: "Inter_700Bold", fontSize: 19, marginBottom: 8 }}>
              {confirm?.kind === "reset" ? `Reset ${confirm.timer.name}?` : `Delete ${confirm?.timer.name}?`}
            </Text>
            <Text style={{ color: c.textMuted, fontFamily: "Inter_400Regular", fontSize: 14, lineHeight: 20, marginBottom: 20 }}>
              {confirm?.kind === "reset"
                ? "This restarts the timer from now. A slip is information, not failure. You can keep going."
                : "This permanently deletes this timer and its history. This cannot be undone."}
            </Text>
            <View className="flex-row gap-3">
              <Pressable onPress={() => setConfirm(null)} className="flex-1 py-3 rounded-xl items-center" style={{ backgroundColor: c.buttonBg }}>
                <Text style={{ color: c.text, fontFamily: "Inter_700Bold" }}>Cancel</Text>
              </Pressable>
              <Pressable
                onPress={handleConfirm}
                className="flex-1 py-3 rounded-xl items-center"
                style={{ backgroundColor: confirm?.kind === "reset" ? accent.amber : accent.rose }}
              >
                <Text style={{ color: c.textOnAccent, fontFamily: "Inter_700Bold" }}>
                  {confirm?.kind === "reset" ? "Reset timer" : "Delete"}
                </Text>
              </Pressable>
            </View>
          </GlassSheet>
        </Pressable>
      </Modal>
    </SafeAreaView>
  );
}
