import { getThemeColors, getAccentColors, ACCENT, getMealColors } from "../theme-colors";

const EXPECTED_KEYS = [
  "bg",
  "surface",
  "elevated",
  "text",
  "textSecondary",
  "textMuted",
  "textFaint",
  "textOnAccent",
  "textOnDark",
  "cardBg",
  "cardBgAlt",
  "cardBorder",
  "inputBg",
  "inputBorder",
  "buttonBg",
  "divider",
  "tabBarBg",
  "tabBarBorder",
  "tabBarInactive",
  "placeholder",
  "overlay",
];

const luminance = (hex: string) => {
  const h = hex.replace("#", "");
  const channels = [0, 2, 4].map((i) => parseInt(h.substring(i, i + 2), 16) / 255);
  return channels.reduce((sum, c) => sum + (c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4)), 0) / 3;
};

describe("getThemeColors", () => {
  test("returns an object with all expected keys", () => {
    const colors = getThemeColors();
    for (const key of EXPECTED_KEYS) {
      expect(colors).toHaveProperty(key);
      expect(colors[key as keyof typeof colors]).toBeTruthy();
    }
  });

  test("is dark-only — the default is the dark palette", () => {
    expect(getThemeColors()).toEqual(getThemeColors("dark"));
  });

  test("background is dark", () => {
    expect(luminance(getThemeColors().bg)).toBeLessThan(0.05);
  });

  test("primary text is light", () => {
    expect(luminance(getThemeColors().text)).toBeGreaterThan(0.8);
  });
});

describe("getAccentColors", () => {
  test("returns the dark accent palette", () => {
    expect(getAccentColors()).toEqual(ACCENT);
  });
});

describe("ACCENT palette", () => {
  test("contains all expected accent colors", () => {
    expect(ACCENT).toHaveProperty("mint");
    expect(ACCENT).toHaveProperty("mintLight");
    expect(ACCENT).toHaveProperty("coral");
    expect(ACCENT).toHaveProperty("coralLight");
    expect(ACCENT).toHaveProperty("rose");
    expect(ACCENT).toHaveProperty("sky");
    expect(ACCENT).toHaveProperty("skyLight");
    expect(ACCENT).toHaveProperty("amber");
  });

  test("all accent values are non-empty strings", () => {
    for (const [, value] of Object.entries(ACCENT)) {
      expect(typeof value).toBe("string");
      expect(value).toBeTruthy();
    }
  });

  test("lime is the signature green (#c3f400)", () => {
    expect(ACCENT.lime.toLowerCase()).toBe("#c3f400");
  });

  test("coral is the signature warm tone (#FF6B52)", () => {
    expect(ACCENT.coral.toLowerCase()).toBe("#ff6b52");
  });
});

describe("getMealColors", () => {
  test("contains all 5 meal types", () => {
    const colors = getMealColors();
    expect(Object.keys(colors).sort()).toEqual(["breakfast", "dinner", "lunch", "other", "snack"]);
  });

  test("breakfast and dinner reuse accent colors", () => {
    expect(getMealColors().breakfast).toBe(ACCENT.coral);
    expect(getMealColors().dinner).toBe(ACCENT.sky);
  });
});
