import type { CessationTimer } from "@/lib/types";

export const CESSATION_MILESTONES_DAYS = [1, 3, 7, 14, 30, 90, 180, 365] as const;

export const CESSATION_ICONS: { name: string; label: string }[] = [
  { name: "timer-off", label: "Habit" },
  { name: "pill", label: "Pills" },
  { name: "glass-wine", label: "Wine" },
  { name: "beer", label: "Beer" },
  { name: "coffee-off", label: "Coffee" },
  { name: "cup-off", label: "Soda" },
  { name: "heart-pulse", label: "Health" },
  { name: "leaf", label: "Natural" },
  { name: "medical-bag", label: "Medical" },
  { name: "shield-check", label: "Shield" },
  { name: "sprout", label: "Growth" },
  { name: "water-off", label: "Water" },
  { name: "cancel", label: "Stop" },
];

export type ElapsedParts = {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  totalSeconds: number;
};

export function getElapsedParts(quitAt: string | Date, now: Date): ElapsedParts {
  const start = typeof quitAt === "string" ? new Date(quitAt).getTime() : quitAt.getTime();
  const totalSeconds = Math.max(0, Math.floor((now.getTime() - start) / 1000));
  const days = Math.floor(totalSeconds / 86400);
  const hours = Math.floor((totalSeconds % 86400) / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  return { days, hours, minutes, seconds, totalSeconds };
}

export function formatElapsed(parts: ElapsedParts): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  const clock = `${pad(parts.hours)}:${pad(parts.minutes)}:${pad(parts.seconds)}`;
  return parts.days > 0 ? `${parts.days}d ${clock}` : clock;
}

export function unitsAvoided(timer: Pick<CessationTimer, "quit_at" | "daily_amount">, now: Date): number {
  const { totalSeconds } = getElapsedParts(timer.quit_at, now);
  return (totalSeconds / 86400) * Number(timer.daily_amount ?? 0);
}

export function moneySaved(timer: Pick<CessationTimer, "quit_at" | "daily_amount" | "cost_per_unit">, now: Date): number {
  return unitsAvoided(timer, now) * Number(timer.cost_per_unit ?? 0);
}

export function formatMoney(amount: number, symbol = "£"): string {
  return `${symbol}${amount.toFixed(2)}`;
}

export type MilestoneInfo = {
  days: number;
  at: Date;
  previousDays: number;
};

export function nextMilestone(timer: Pick<CessationTimer, "quit_at">, now: Date): MilestoneInfo | null {
  const { totalSeconds } = getElapsedParts(timer.quit_at, now);
  const start = new Date(timer.quit_at).getTime();
  let previousDays = 0;
  for (const days of CESSATION_MILESTONES_DAYS) {
    if (totalSeconds < days * 86400) {
      return { days, at: new Date(start + days * 86400000), previousDays };
    }
    previousDays = days;
  }
  return null;
}

export function progressToNextMilestone(timer: Pick<CessationTimer, "quit_at">, now: Date): number {
  const next = nextMilestone(timer, now);
  if (!next) return 1;
  const { totalSeconds } = getElapsedParts(timer.quit_at, now);
  const span = (next.days - next.previousDays) * 86400;
  const done = totalSeconds - next.previousDays * 86400;
  if (span <= 0) return 1;
  return Math.min(1, Math.max(0, done / span));
}

export function clampQuitAt(date: Date, now: Date = new Date()): Date {
  return date.getTime() > now.getTime() ? now : date;
}
