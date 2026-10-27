/**
 * @jest-environment node
 */
import { Platform } from "react-native";
import { applyTheme } from "../dark-mode";

function installFakeDocument() {
  const classList = {
    classes: new Set<string>(),
    add: jest.fn(function (cls: string) { classList.classes.add(cls); }),
    remove: jest.fn(function (cls: string) { classList.classes.delete(cls); }),
  };
  const fakeDocument = {
    documentElement: { classList, style: {} as Record<string, string> },
  };
  (globalThis as any).document = fakeDocument;
  return { classList, fakeDocument };
}

function uninstallFakeDocument() {
  delete (globalThis as any).document;
}

function setPlatform(os: typeof Platform.OS) {
  Object.defineProperty(Platform, "OS", { value: os, configurable: true, writable: false });
}

describe("applyTheme", () => {
  const originalOS = Platform.OS;

  afterEach(() => {
    setPlatform(originalOS);
    uninstallFakeDocument();
  });

  describe("on web", () => {
    beforeEach(() => {
      setPlatform("web");
    });

    test("adds the 'dark' class", () => {
      const { classList } = installFakeDocument();
      applyTheme();
      expect(classList.add).toHaveBeenCalledWith("dark");
    });

    test("never removes the 'dark' class", () => {
      const { classList } = installFakeDocument();
      applyTheme();
      expect(classList.remove).not.toHaveBeenCalled();
    });

    test("paints the document with the dark canvas colour", () => {
      const { fakeDocument } = installFakeDocument();
      applyTheme();
      expect(fakeDocument.documentElement.style.backgroundColor).toBe("#131313");
    });
  });

  describe("on native (iOS/Android)", () => {
    test("is a no-op on iOS even if document exists", () => {
      setPlatform("ios");
      const { classList } = installFakeDocument();
      applyTheme();
      expect(classList.add).not.toHaveBeenCalled();
    });

    test("is a no-op on Android even if document exists", () => {
      setPlatform("android");
      const { classList } = installFakeDocument();
      applyTheme();
      expect(classList.add).not.toHaveBeenCalled();
    });
  });
});
