export type FastingSession = {
  id: string;
  user_id: string;
  start_time: string;
  end_time: string | null;
  status: "fasting" | "eating" | "broken" | "completed";
  fasting_duration_minutes: number | null;
  fasting_schedule: string | null;
  created_at: string;
};

export type FoodLogEntry = {
  id: string;
  user_id: string;
  session_id: string | null;
  name: string;
  brand: string | null;
  serving_size: string | null;
  calories: number;
  protein_g: number | null;
  carbs_g: number | null;
  fat_g: number | null;
  meal_type: "breakfast" | "lunch" | "dinner" | "snack" | "other";
  logged_at: string;
};

export type WaterLog = {
  id: string;
  user_id: string;
  amount_ml: number;
  logged_at: string;
};

export type DailySummary = {
  id: string;
  user_id: string;
  summary_date: string;
  total_calories: number;
  total_protein_g: number;
  total_carbs_g: number;
  total_fat_g: number;
  water_ml: number;
  generated_at: string;
};

export type TrackerId = "fasting" | "workouts" | "food" | "period" | "cessation";

export type Profile = {
  id: string;
  email: string;
  display_name: string | null;
  avatar_url: string | null;
  timezone: string;
  weight_kg: number | null;
  gender: "male" | "female" | "other" | null;
  age: number | null;
  height_cm: number | null;
  bmi: number | null;
  notification_preferences: {
    fasting_reminders: boolean;
    eating_reminders: boolean;
    daily_digest: boolean;
    streak_reminders: boolean;
    water_reminders: boolean;
    checkin_reminders: boolean;
    reminder_time: string;
    water_interval_hours: number;
    checkin_mode?: "midway" | "custom";
    checkin_custom_time?: string;
    eat_window_reminder?: boolean;
    eat_window_reminder_minutes?: number;
    notification_days?: number[];
  };
  unit_preferences: {
    weight: "kg" | "lbs";
    height: "cm" | "ft";
    water: "ml" | "floz";
  };
  daily_calorie_goal: number;
  daily_protein_goal: number;
  daily_carbs_goal: number;
  daily_fat_goal: number;
  fasting_hours: number;
  eating_hours: number;
  goal_weight_kg: number | null;
  onboarding_completed: boolean | null;
  quick_add_foods: string[] | null;
  enabled_trackers?: Record<TrackerId, boolean>;
  created_at: string;
  updated_at: string;
};

export type FastCheckIn = {
  id: string;
  user_id: string;
  session_id: string;
  mood: number;
  note: string | null;
  phase: "fasting" | "eating";
  created_at: string;
};

export type WorkoutGoal = {
  id: string;
  user_id: string;
  exercise_type: string;
  daily_goal: number;
  calories_per_rep: number;
  enabled: boolean;
  icon_name?: string | null;
  sort_order: number;
};

export type WorkoutLogEntry = {
  id: string;
  user_id: string;
  exercise_type: string;
  reps: number;
  sets: number;
  calories_burned: number | null;
  logged_at: string;
};

export type WorkoutGroup = {
  id: string;
  user_id: string;
  name: string;
  sort_order: number;
  exercises: WorkoutGoal[];
};

export type MyMealItem = {
  id: string;
  meal_id: string;
  name: string;
  brand: string | null;
  serving_size: string | null;
  calories: number;
  protein_g: number | null;
  carbs_g: number | null;
  fat_g: number | null;
  sort_order: number;
};

export type MyMeal = {
  id: string;
  user_id: string;
  name: string;
  description: string | null;
  use_count: number;
  last_used_at: string | null;
  created_at: string;
  updated_at: string;
  items: MyMealItem[];
};

export type WeightLogEntry = {
  id: string;
  user_id: string;
  weight_kg: number;
  logged_at: string;
  created_at: string;
};

export type CessationTimer = {
  id: string;
  user_id: string;
  name: string;
  icon_name: string | null;
  unit_label: string;
  daily_amount: number;
  cost_per_unit: number;
  currency_symbol: string;
  quit_at: string;
  status: "active" | "archived";
  sort_order: number;
  notes: string | null;
  created_at: string;
  updated_at: string;
};

export type PeriodLogEntry = {
  id: string;
  user_id: string;
  log_date: string;
  flow_intensity: "spotting" | "light" | "medium" | "heavy" | null;
  cramps: "none" | "mild" | "moderate" | "severe" | null;
  mood: "happy" | "neutral" | "irritable" | "sad" | "anxious" | "energetic" | "fatigued" | null;
  energy: "high" | "normal" | "low" | null;
  headache: boolean;
  bloating: boolean;
  cravings: boolean;
  notes: string | null;
  created_at: string;
};

export type PeriodSettings = {
  cycle_length: number;
  period_duration: number;
  luteal_phase_length: number;
};

export type CyclePhase = "menstrual" | "follicular" | "ovulatory" | "luteal";

export type CycleInfo = {
  phase: CyclePhase;
  dayOfCycle: number;
  totalCycleDays: number;
  phaseDay: number;
  phaseTotalDays: number;
  nextPeriodDate: string | null;
  ovulationDate: string | null;
  fertileStart: string | null;
  fertileEnd: string | null;
  isFertile: boolean;
  confidence: number;
};
