import React, { useEffect, useState } from "react";
import { Modal, Pressable, ScrollView, Text, TextInput, View } from "react-native";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { GlassSheet } from "@/components/GlassSheet";
import { useThemeStore } from "@/lib/theme-store";
import { getThemeColors, getAccentColors } from "@/lib/theme-colors";
import type { CessationTimer } from "@/lib/types";
import { CESSATION_ICONS, clampQuitAt } from "@/lib/cessation";
import type { CessationInput } from "@/hooks/useCessationTimers";

type Props = {
  visible: boolean;
  initial: CessationTimer | null;
  saving?: boolean;
  onClose: () => void;
  onSave: (input: CessationInput) => void;
};

function startOfDay(d: Date) {
  const x = new Date(d);
  x.setHours(0, 0, 0, 0);
  return x;
}

function parseAmount(value: string): number {
  const n = parseFloat(value.replace(",", "."));
  return Number.isFinite(n) && n >= 0 ? n : 0;
}

export function CessationFormModal({ visible, initial, saving, onClose, onSave }: Props) {
  const { theme } = useThemeStore();
  const c = getThemeColors(theme);
  const accent = getAccentColors(theme);

  const [name, setName] = useState("");
  const [iconName, setIconName] = useState("timer-off");
  const [unitLabel, setUnitLabel] = useState("units");
  const [dailyAmount, setDailyAmount] = useState("0");
  const [costPerUnit, setCostPerUnit] = useState("0");
  const [currency, setCurrency] = useState("£");
  const [notes, setNotes] = useState("");
  const [dayOffset, setDayOffset] = useState(0);
  const [hour, setHour] = useState(() => new Date().getHours());
  const [minute, setMinute] = useState(() => new Date().getMinutes());

  useEffect(() => {
    if (!visible) return;
    if (initial) {
      const q = new Date(initial.quit_at);
      const offset = Math.max(0, Math.round((startOfDay(new Date()).getTime() - startOfDay(q).getTime()) / 86400000));
      setName(initial.name);
      setIconName(initial.icon_name ?? "timer-off");
      setUnitLabel(initial.unit_label);
      setDailyAmount(String(initial.daily_amount ?? 0));
      setCostPerUnit(String(initial.cost_per_unit ?? 0));
      setCurrency(initial.currency_symbol ?? "£");
      setNotes(initial.notes ?? "");
      setDayOffset(offset);
      setHour(q.getHours());
      setMinute(q.getMinutes());
    } else {
      const now = new Date();
      setName("");
      setIconName("timer-off");
      setUnitLabel("units");
      setDailyAmount("0");
      setCostPerUnit("0");
      setCurrency("£");
      setNotes("");
      setDayOffset(0);
      setHour(now.getHours());
      setMinute(now.getMinutes());
    }
  }, [visible, initial]);

  const buildQuitDate = () => {
    const d = startOfDay(new Date());
    d.setDate(d.getDate() - dayOffset);
    d.setHours(hour, minute, 0, 0);
    return clampQuitAt(d);
  };

  const handleSave = () => {
    if (!name.trim() || !unitLabel.trim()) return;
    onSave({
      name: name.trim(),
      icon_name: iconName,
      unit_label: unitLabel.trim(),
      daily_amount: parseAmount(dailyAmount),
      cost_per_unit: parseAmount(costPerUnit),
      currency_symbol: currency.trim().slice(0, 3) || "£",
      quit_at: buildQuitDate().toISOString(),
      notes: notes.trim() || null,
    });
  };

  const inputStyle = {
    backgroundColor: c.inputBg,
    borderWidth: 1,
    borderColor: c.inputBorder,
    color: c.text,
    fontFamily: "Inter_400Regular" as const,
  };

  const label = (text: string) => (
    <Text style={{ color: c.textMuted, fontFamily: "SpaceGrotesk_700Bold", fontSize: 10, letterSpacing: 0.5, marginBottom: 8, textTransform: "uppercase" }}>
      {text}
    </Text>
  );

  const stepperButton = (title: string, onPress: () => void) => (
    <Pressable
      onPress={onPress}
      className="w-10 h-10 rounded-full items-center justify-center"
      style={{ backgroundColor: c.buttonBg }}
    >
      <Text style={{ color: c.text, fontFamily: "Inter_700Bold", fontSize: 18 }}>{title}</Text>
    </Pressable>
  );

  const presets: { label: string; offset: number; hour: number; minute: number }[] = [
    { label: "Now", offset: 0, hour: new Date().getHours(), minute: new Date().getMinutes() },
    { label: "Today 9:00", offset: 0, hour: 9, minute: 0 },
    { label: "Yesterday", offset: 1, hour: 9, minute: 0 },
    { label: "7 days ago", offset: 7, hour: 9, minute: 0 },
  ];

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <Pressable className="flex-1 justify-end" style={{ backgroundColor: c.overlay }} onPress={onClose}>
        <GlassSheet className="p-6" style={{ maxHeight: "92%" }}>
          <View className="flex-row justify-between items-center mb-1">
            <Pressable onPress={onClose} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
              <Text style={{ color: c.textSecondary, fontFamily: "Inter_400Regular", fontSize: 15 }}>Cancel</Text>
            </Pressable>
            <Text style={{ color: c.text, fontFamily: "Inter_700Bold", fontSize: 18 }}>
              {initial ? "Edit quit timer" : "New quit timer"}
            </Text>
            <View className="w-12" />
          </View>

          <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
            <View style={{ marginTop: 12 }}>
              {label("Habit name")}
              <TextInput
                value={name}
                onChangeText={setName}
                placeholder="e.g. Cigarettes, Alcohol, Vaping"
                placeholderTextColor={c.placeholder}
                className="rounded-xl px-4 py-3"
                style={inputStyle}
                returnKeyType="done"
              />
            </View>

            <View style={{ marginTop: 18 }}>
              {label("Icon")}
              <View className="flex-row flex-wrap gap-2">
                {CESSATION_ICONS.map((icon) => {
                  const selected = iconName === icon.name;
                  return (
                    <Pressable
                      key={icon.name}
                      onPress={() => setIconName(icon.name)}
                      className="items-center justify-center rounded-xl"
                      style={{
                        width: 56,
                        height: 56,
                        backgroundColor: selected ? accent.limeBg : c.cardBgAlt,
                        borderWidth: 1,
                        borderColor: selected ? accent.limeBorder : c.divider,
                      }}
                    >
                      <MaterialCommunityIcons name={icon.name as any} size={24} color={selected ? accent.lime : c.textMuted} />
                      <Text style={{ color: selected ? accent.lime : c.textMuted, fontFamily: "Inter_400Regular", fontSize: 9, marginTop: 2 }}>
                        {icon.label}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>

            <View style={{ marginTop: 18 }}>
              {label("Unit you used to count")}
              <TextInput
                value={unitLabel}
                onChangeText={setUnitLabel}
                placeholder="cigarettes, drinks, puffs..."
                placeholderTextColor={c.placeholder}
                className="rounded-xl px-4 py-3"
                style={inputStyle}
              />
            </View>

            <View style={{ marginTop: 18 }}>
              {label("Used per day")}
              <View className="flex-row items-center gap-2">
                {stepperButton("−", () => setDailyAmount(String(Math.max(0, parseAmount(dailyAmount) - 1))))}
                <TextInput
                  value={dailyAmount}
                  onChangeText={setDailyAmount}
                  keyboardType="decimal-pad"
                  className="rounded-xl px-2 py-3 flex-1 text-center"
                  style={inputStyle}
                />
                {stepperButton("+", () => setDailyAmount(String(parseAmount(dailyAmount) + 1)))}
              </View>
            </View>

            <View style={{ marginTop: 18 }}>
              {label("Cost per unit")}
              <View className="flex-row items-center gap-2">
                {stepperButton("−", () => setCostPerUnit(String(Math.max(0, Math.round((parseAmount(costPerUnit) - 0.5) * 100) / 100))))}
                <TextInput
                  value={costPerUnit}
                  onChangeText={setCostPerUnit}
                  keyboardType="decimal-pad"
                  className="rounded-xl px-2 py-3 flex-1 text-center"
                  style={inputStyle}
                />
                {stepperButton("+", () => setCostPerUnit(String(Math.round((parseAmount(costPerUnit) + 0.5) * 100) / 100)))}
              </View>
            </View>

            <View style={{ marginTop: 18, width: 120 }}>
              {label("Currency symbol")}
              <TextInput
                value={currency}
                onChangeText={(v) => setCurrency(v.slice(0, 3))}
                placeholder="£"
                placeholderTextColor={c.placeholder}
                className="rounded-xl px-4 py-3 text-center"
                style={inputStyle}
              />
            </View>

            <View style={{ marginTop: 18 }}>
              {label("Quit date and time")}
              <View className="flex-row flex-wrap gap-2 mb-3">
                {presets.map((preset) => {
                  const active = dayOffset === preset.offset && hour === preset.hour && minute === preset.minute;
                  return (
                    <Pressable
                      key={preset.label}
                      onPress={() => { setDayOffset(preset.offset); setHour(preset.hour); setMinute(preset.minute); }}
                      className="px-3 py-2 rounded-lg"
                      style={{ backgroundColor: active ? accent.lime : c.buttonBg }}
                    >
                      <Text style={{ color: active ? c.textOnAccent : c.textSecondary, fontFamily: "Inter_700Bold", fontSize: 13 }}>
                        {preset.label}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
              <View className="flex-row gap-3">
                <View className="flex-1 items-center">
                  <Text style={{ color: c.textMuted, fontFamily: "Inter_400Regular", fontSize: 12, marginBottom: 6 }}>
                    {dayOffset === 0 ? "Today" : dayOffset === 1 ? "Yesterday" : `${dayOffset} days ago`}
                  </Text>
                  <View className="flex-row items-center gap-2">
                    {stepperButton("−", () => setDayOffset((v) => Math.min(365, v + 1)))}
                    <Text style={{ color: c.text, fontFamily: "SpaceGrotesk_600SemiBold", fontSize: 16, minWidth: 110, textAlign: "center" }}>
                      {(() => {
                        const d = startOfDay(new Date());
                        d.setDate(d.getDate() - dayOffset);
                        return d.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
                      })()}
                    </Text>
                    {stepperButton("+", () => setDayOffset((v) => Math.max(0, v - 1)))}
                  </View>
                </View>
              </View>
              <View className="flex-row gap-3" style={{ marginTop: 10 }}>
                <View className="flex-1 items-center">
                  <Text style={{ color: c.textMuted, fontFamily: "Inter_400Regular", fontSize: 12, marginBottom: 6 }}>Hour</Text>
                  <View className="flex-row items-center gap-2">
                    {stepperButton("−", () => setHour((v) => (v + 23) % 24))}
                    <Text style={{ color: c.text, fontFamily: "SpaceGrotesk_600SemiBold", fontSize: 16, minWidth: 40, textAlign: "center" }}>
                      {String(hour).padStart(2, "0")}
                    </Text>
                    {stepperButton("+", () => setHour((v) => (v + 1) % 24))}
                  </View>
                </View>
                <View className="flex-1 items-center">
                  <Text style={{ color: c.textMuted, fontFamily: "Inter_400Regular", fontSize: 12, marginBottom: 6 }}>Minute</Text>
                  <View className="flex-row items-center gap-2">
                    {stepperButton("−", () => setMinute((v) => (v + 45) % 60))}
                    <Text style={{ color: c.text, fontFamily: "SpaceGrotesk_600SemiBold", fontSize: 16, minWidth: 40, textAlign: "center" }}>
                      {String(minute).padStart(2, "0")}
                    </Text>
                    {stepperButton("+", () => setMinute((v) => (v + 15) % 60))}
                  </View>
                </View>
              </View>
            </View>

            <View style={{ marginTop: 18, marginBottom: 8 }}>
              {label("Notes (optional)")}
              <TextInput
                value={notes}
                onChangeText={setNotes}
                placeholder="Anything worth remembering"
                placeholderTextColor={c.placeholder}
                className="rounded-xl px-4 py-3"
                style={[inputStyle, { minHeight: 64 }]}
                multiline
              />
            </View>
          </ScrollView>

          <View className="flex-row gap-3" style={{ marginTop: 10 }}>
            <Pressable onPress={onClose} className="flex-1 py-3 rounded-xl items-center" style={{ backgroundColor: c.buttonBg }}>
              <Text style={{ color: c.text, fontFamily: "Inter_700Bold" }}>Cancel</Text>
            </Pressable>
            <Pressable
              onPress={handleSave}
              disabled={saving || !name.trim() || !unitLabel.trim()}
              className="flex-1 py-3 rounded-xl items-center"
              style={{ backgroundColor: accent.lime, opacity: saving || !name.trim() || !unitLabel.trim() ? 0.55 : 1 }}
            >
              <Text style={{ color: c.textOnAccent, fontFamily: "Inter_700Bold" }}>{saving ? "Saving..." : "Save"}</Text>
            </Pressable>
          </View>
        </GlassSheet>
      </Pressable>
    </Modal>
  );
}
