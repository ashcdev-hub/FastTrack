import {
  clampQuitAt,
  formatElapsed,
  formatMoney,
  getElapsedParts,
  moneySaved,
  nextMilestone,
  progressToNextMilestone,
  unitsAvoided,
} from "../cessation";

const START = new Date("2026-01-01T09:00:00.000Z");

describe("getElapsedParts", () => {
  test("zero before quit time", () => {
    const p = getElapsedParts(START, new Date(START.getTime() - 1000));
    expect(p.totalSeconds).toBe(0);
    expect(p.days).toBe(0);
  });

  test("splits days, hours, minutes, seconds", () => {
    const now = new Date(START.getTime() + (2 * 86400 + 3 * 3600 + 4 * 60 + 5) * 1000);
    const p = getElapsedParts(START, now);
    expect(p).toEqual({ days: 2, hours: 3, minutes: 4, seconds: 5, totalSeconds: 2 * 86400 + 3 * 3600 + 4 * 60 + 5 });
  });
});

describe("formatElapsed", () => {
  test("shows days when present", () => {
    const now = new Date(START.getTime() + (2 * 86400 + 3 * 3600 + 4 * 60 + 5) * 1000);
    expect(formatElapsed(getElapsedParts(START, now))).toBe("2d 03:04:05");
  });

  test("clock only under a day", () => {
    const now = new Date(START.getTime() + (3 * 3600 + 4 * 60 + 5) * 1000);
    expect(formatElapsed(getElapsedParts(START, now))).toBe("03:04:05");
  });
});

describe("units avoided and money saved", () => {
  const timer = { quit_at: START.toISOString(), daily_amount: 20, cost_per_unit: 0.5 };

  test("half a day at 20/day is 10 units", () => {
    const now = new Date(START.getTime() + 12 * 3600 * 1000);
    expect(unitsAvoided(timer, now)).toBeCloseTo(10);
    expect(moneySaved(timer, now)).toBeCloseTo(5);
  });

  test("zero daily amount avoids nothing", () => {
    const now = new Date(START.getTime() + 10 * 86400000);
    expect(unitsAvoided({ quit_at: START.toISOString(), daily_amount: 0 }, now)).toBe(0);
  });

  test("formatMoney prefixes the symbol with 2 decimals", () => {
    expect(formatMoney(12.5)).toBe("£12.50");
    expect(formatMoney(3, "$")).toBe("$3.00");
  });
});

describe("milestones", () => {
  const timer = { quit_at: START.toISOString() };

  test("next milestone after 2 days is 3 days", () => {
    const now = new Date(START.getTime() + 2 * 86400000);
    const next = nextMilestone(timer, now);
    expect(next?.days).toBe(3);
    expect(next?.previousDays).toBe(1);
    expect(next?.at.getTime()).toBe(START.getTime() + 3 * 86400000);
  });

  test("null after the final milestone", () => {
    const now = new Date(START.getTime() + 400 * 86400000);
    expect(nextMilestone(timer, now)).toBeNull();
    expect(progressToNextMilestone(timer, now)).toBe(1);
  });

  test("progress is halfway between 1 and 3 days at day 2", () => {
    const now = new Date(START.getTime() + 2 * 86400000);
    expect(progressToNextMilestone(timer, now)).toBeCloseTo(0.5);
  });
});

describe("clampQuitAt", () => {
  test("future dates clamp to now", () => {
    const now = new Date("2026-01-02T00:00:00.000Z");
    expect(clampQuitAt(new Date("2026-01-03T00:00:00.000Z"), now)).toEqual(now);
  });

  test("past dates pass through", () => {
    const now = new Date("2026-01-02T00:00:00.000Z");
    const past = new Date("2026-01-01T00:00:00.000Z");
    expect(clampQuitAt(past, now)).toEqual(past);
  });
});
