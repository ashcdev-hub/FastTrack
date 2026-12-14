import AsyncStorage from "@react-native-async-storage/async-storage";
import { supabase } from "@/lib/supabase";
import type {
  FastingSession,
  FoodLogEntry,
  WeightLogEntry,
  WorkoutLogEntry,
} from "@/lib/types";

const WEBHOOK_URL = process.env.EXPO_PUBLIC_SHEET_WEBHOOK_URL ?? "";
const WEBHOOK_TOKEN = process.env.EXPO_PUBLIC_SHEET_TOKEN ?? "";
const LOOKBACK_DAYS = 14;
const MIN_GAP_MS = 2 * 60 * 1000;
const LAST_SYNC_KEY = "@fasttrack_sheet_last_sync";

function pad(value: number) {
  return value < 10 ? `0${value}` : String(value);
}

function localDate(input: string | Date) {
  const d = typeof input === "string" ? new Date(input) : input;
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

function localTime(input: string | Date) {
  const d = typeof input === "string" ? new Date(input) : input;
  return `${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function isSheetSyncConfigured() {
  return WEBHOOK_URL.length > 0 && WEBHOOK_TOKEN.length > 0;
}

export async function syncToSheet(userId: string, force = false) {
  if (!isSheetSyncConfigured()) return { ok: false, skipped: "not-configured" };

  if (!force) {
    const last = Number((await AsyncStorage.getItem(LAST_SYNC_KEY)) ?? 0);
    if (Date.now() - last < MIN_GAP_MS) return { ok: true, skipped: "throttled" };
  }

  const from = new Date();
  from.setDate(from.getDate() - (LOOKBACK_DAYS - 1));
  from.setHours(0, 0, 0, 0);
  const fromIso = from.toISOString();

  const [fastingRes, workoutRes, foodRes, weightRes] = await Promise.all([
    supabase
      .from("fasting_sessions")
      .select("*")
      .eq("user_id", userId)
      .gte("start_time", fromIso)
      .order("start_time", { ascending: true }),
    supabase
      .from("workout_log")
      .select("*")
      .eq("user_id", userId)
      .gte("logged_at", fromIso)
      .order("logged_at", { ascending: true }),
    supabase
      .from("food_log")
      .select("*")
      .eq("user_id", userId)
      .gte("logged_at", fromIso)
      .order("logged_at", { ascending: true }),
    supabase
      .from("weight_log")
      .select("*")
      .eq("user_id", userId)
      .gte("logged_at", fromIso)
      .order("logged_at", { ascending: true }),
  ]);

  const errors = [fastingRes.error, workoutRes.error, foodRes.error, weightRes.error]
    .filter(Boolean)
    .map((error) => error?.message);
  if (errors.length > 0) {
    return { ok: false, error: errors.join("; ") };
  }

  const fastByDate = new Map<
    string,
    {
      id: string;
      date: string;
      time: string;
      hours: number;
      adherence: string;
      schedule: string;
    }
  >();

  ((fastingRes.data ?? []) as FastingSession[]).forEach((session) => {
    if (!session.end_time) return;
    const start = new Date(session.start_time).getTime();
    const end = new Date(session.end_time).getTime();
    const minutes =
      session.fasting_duration_minutes ?? Math.round((end - start) / 60000);
    const record = {
      id: session.id,
      date: localDate(session.end_time),
      time: localTime(session.end_time),
      hours: Math.round((minutes / 60) * 10) / 10,
      adherence: session.status === "completed" ? "Y" : "N",
      schedule: session.fasting_schedule ?? "",
    };
    const current = fastByDate.get(record.date);
    if (!current || record.hours > current.hours) {
      fastByDate.set(record.date, record);
    }
  });

  const workouts = ((workoutRes.data ?? []) as WorkoutLogEntry[]).map((entry) => ({
    id: entry.id,
    date: localDate(entry.logged_at),
    time: localTime(entry.logged_at),
    exercise: entry.exercise_type,
    reps: entry.reps,
    sets: entry.sets,
    total: entry.reps * entry.sets,
    calories: entry.calories_burned ?? 0,
  }));

  const foods = ((foodRes.data ?? []) as FoodLogEntry[]).map((entry) => ({
    id: entry.id,
    date: localDate(entry.logged_at),
    time: localTime(entry.logged_at),
    meal: entry.meal_type,
    name: entry.name,
    brand: entry.brand ?? "",
    serving: entry.serving_size ?? "",
    calories: entry.calories,
    protein: entry.protein_g ?? 0,
    carbs: entry.carbs_g ?? 0,
    fat: entry.fat_g ?? 0,
  }));

  const weightByDate = new Map<string, { date: string; kg: number }>();
  ((weightRes.data ?? []) as WeightLogEntry[]).forEach((entry) => {
    const date = localDate(entry.logged_at);
    weightByDate.set(date, { date, kg: entry.weight_kg });
  });

  const payload = {
    token: WEBHOOK_TOKEN,
    type: "batch",
    from: localDate(from),
    fasting: Array.from(fastByDate.values()),
    workouts,
    foods,
    weights: Array.from(weightByDate.values()),
  };

  const response = await fetch(WEBHOOK_URL, {
    method: "POST",
    headers: { "Content-Type": "text/plain;charset=utf-8" },
    body: JSON.stringify(payload),
  });

  const text = await response.text();
  let result: Record<string, unknown>;
  try {
    result = JSON.parse(text) as Record<string, unknown>;
  } catch {
    result = { ok: response.ok, raw: text.slice(0, 200) };
  }

  if (result.ok) {
    await AsyncStorage.setItem(LAST_SYNC_KEY, String(Date.now()));
  }

  return result;
}
