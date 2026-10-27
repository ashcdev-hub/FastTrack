import React, { useEffect } from "react";
import { router, Tabs } from "expo-router";
import { useAuth } from "@/hooks/useAuth";
import { useTrackerStore } from "@/store/useTrackerStore";
import { TAB_CONFIG, TAB_ORDER, TAB_TRACKER } from "@/lib/tab-config";
import { FloatingTabBar } from "@/components/FloatingTabBar";

export default function TabLayout() {
  const { session, loading } = useAuth();
  const { isEnabled, loaded: trackersLoaded } = useTrackerStore();

  useEffect(() => {
    if (!loading && !session) {
      router.replace("/(auth)/login");
    }
  }, [session, loading]);

  return (
    <Tabs
      tabBar={(props) => <FloatingTabBar {...props} />}
      screenOptions={{ headerShown: false }}
    >
      {TAB_ORDER.map((name) => {
        const config = TAB_CONFIG[name];
        const tracker = TAB_TRACKER[name];
        const visible = tracker === null || !trackersLoaded || isEnabled(tracker);
        return (
          <Tabs.Screen
            key={name}
            name={name}
            options={{
              href: visible ? undefined : null,
              title: config.label,
            }}
          />
        );
      })}
    </Tabs>
  );
}
