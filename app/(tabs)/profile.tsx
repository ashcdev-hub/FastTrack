import React, { useRef, useState } from "react";
import { View, Text, ScrollView, Pressable, Image } from "react-native";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { SafeAreaView } from "react-native-safe-area-context";
import Animated from "react-native-reanimated";
import { useTabBarAutoHide } from "@/hooks/useTabBarAutoHide";
import { TAB_CONTENT_BOTTOM } from "@/lib/tab-bar";
import { useAuth } from "@/hooks/useAuth";
import { useProfile } from "@/hooks/useProfile";
import { useMyMeals } from "@/hooks/useMyMeals";
import { MyMealsManagerModal } from "@/components/MyMealsManagerModal";
import { useTrackerStore } from "@/store/useTrackerStore";
import { useThemeStore } from "@/lib/theme-store";
import { getThemeColors, getAccentColors } from "@/lib/theme-colors";
import { useToast } from "@/hooks/useToast";
import { Toast } from "@/components/Toast";
import { SettingsPanel } from "@/components/SettingsPanel";
import { router, useLocalSearchParams } from "expo-router";
import { useScrollToTop } from "@react-navigation/native";
import { AmbientBackground } from "@/components/AmbientBackground";
import { FastTrackHeader } from "@/components/FastTrackHeader";

export default function ProfileScreen() {
  const { user, signOut } = useAuth();
  const { profile } = useProfile(user?.id ?? null);
  const { meals: myMeals } = useMyMeals(user?.id ?? undefined);
  const { isEnabled } = useTrackerStore();
  const { theme } = useThemeStore();
  const c = getThemeColors(theme);
  const accent = getAccentColors(theme);
  const { toast } = useToast();
  const { expand } = useLocalSearchParams<{ expand?: string }>();

  const [showMyMealsManager, setShowMyMealsManager] = useState(false);

  const getFirstName = (): string => {
    if (profile?.display_name) return profile.display_name.split(" ")[0];
    if (user?.email) return user.email.split("@")[0];
    return "User";
  };
  const scrollRef = useRef<ScrollView>(null);
  useScrollToTop(scrollRef as any);
  const { onScroll } = useTabBarAutoHide();

  return (
    <SafeAreaView className="flex-1" style={{ backgroundColor: c.bg }}>
      <AmbientBackground />
      <Toast visible={toast.visible} message={toast.message} type={toast.type} />

      <FastTrackHeader />

      <Animated.ScrollView
        ref={scrollRef as any}
        onScroll={onScroll}
        scrollEventThrottle={16}
        contentContainerStyle={{ paddingBottom: TAB_CONTENT_BOTTOM, paddingHorizontal: 20, paddingTop: 24 }}
        showsVerticalScrollIndicator={false}
      >
        {/* Greeting */}
        <Text style={{ color: c.text, fontFamily: "Inter_700Bold", fontSize: 28, letterSpacing: -0.3, marginBottom: 24 }}>
          {getFirstName()}
        </Text>

        <View className="pt-4">
          <Text style={{ color: c.textMuted, fontFamily: "SpaceGrotesk_700Bold", fontSize: 12, letterSpacing: 1, marginBottom: 16, textTransform: "uppercase" }}>
            SETTINGS
          </Text>
          <SettingsPanel key={expand ?? 'default'} userId={user?.id ?? null} initialExpand={expand} />
        </View>

        {isEnabled('food') && (
        <View className="mb-4">
          <Text style={{ color: c.textMuted, fontFamily: "SpaceGrotesk_700Bold", fontSize: 12, letterSpacing: 1, marginBottom: 12, textTransform: "uppercase" }}>
            MY DATA
          </Text>
          <Pressable onPress={() => setShowMyMealsManager(true)} className="rounded-xl p-5 flex-row items-center justify-between" style={{ backgroundColor: c.cardBgAlt }}>
            <View className="flex-row items-center gap-3">
              <View className="rounded-lg items-center justify-center" style={{ width: 36, height: 36, backgroundColor: accent.cyanBg }}>
                <MaterialCommunityIcons name="bookmark-outline" size={18} color={accent.cyan} />
              </View>
              <View>
                <Text style={{ color: c.text, fontFamily: "Inter_700Bold", fontSize: 15 }}>My Meals</Text>
                <Text style={{ color: c.textMuted, fontFamily: "Inter_400Regular", fontSize: 12 }}>{myMeals.length} saved</Text>
              </View>
            </View>
            <MaterialCommunityIcons name="chevron-right" size={20} color={c.textMuted} />
          </Pressable>
        </View>
        )}

        <Pressable
          onPress={async () => {
            await signOut();
            router.replace("/(auth)/login");
          }}
          className="rounded-xl py-4 mb-section-gap"
          style={{ backgroundColor: accent.roseBg, borderWidth: 1, borderColor: accent.roseBorder }}
        >
          <Text style={{ color: accent.rose, fontFamily: "Inter_700Bold", textAlign: "center" }}>
            Sign Out
          </Text>
        </Pressable>
      </Animated.ScrollView>

      <MyMealsManagerModal visible={showMyMealsManager} userId={user?.id ?? undefined} onClose={() => setShowMyMealsManager(false)} />
    </SafeAreaView>
  );
}
