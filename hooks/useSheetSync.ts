import { useEffect, useRef } from "react";
import { AppState } from "react-native";
import { isSheetSyncConfigured, syncToSheet } from "@/lib/sheet-sync";

export function useSheetSync(userId: string | null | undefined) {
  const running = useRef(false);

  useEffect(() => {
    if (!userId || !isSheetSyncConfigured()) return;

    const run = async () => {
      if (running.current) return;
      running.current = true;
      try {
        await syncToSheet(userId);
      } catch (error) {
        console.log("[sheet-sync] failed:", error);
      } finally {
        running.current = false;
      }
    };

    run();

    const subscription = AppState.addEventListener("change", (state) => {
      if (state === "active") run();
    });
    const interval = setInterval(run, 5 * 60 * 1000);

    return () => {
      subscription.remove();
      clearInterval(interval);
    };
  }, [userId]);
}
