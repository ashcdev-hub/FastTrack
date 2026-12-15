import { Platform } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { CESSATION_MILESTONES_DAYS } from "@/lib/cessation";

// expo-notifications is unsupported on Android Expo Go (SDK 53+).
// The native module crashes during load, so we skip it entirely on Android.
// When moving to a development build, change this to allow Android too.
const NOTIFICATIONS_SUPPORTED = Platform.OS === "ios";

let Notifications: typeof import("expo-notifications") | null = null;
let initPromise: Promise<void> | null = null;

async function ensureNotificationsLoaded() {
  if (!NOTIFICATIONS_SUPPORTED) return;
  if (Notifications) return;
  if (initPromise) return initPromise;
  initPromise = (async () => {
    try {
      const N = await import("expo-notifications");
      Notifications = N;
      N.setNotificationHandler({
        handleNotification: async () => ({
          shouldShowAlert: true,
          shouldPlaySound: true,
          shouldSetBadge: false,
          shouldShowBanner: true,
          shouldShowList: true,
        }),
      });
    } catch {
      // expo-notifications unavailable
    }
  })();
  return initPromise;
}

export async function setupNotifications() {
  await ensureNotificationsLoaded();
  if (!Notifications) return;

  const { status: existingStatus } = await Notifications.getPermissionsAsync();
  let finalStatus = existingStatus;

  if (existingStatus !== "granted") {
    const { status } = await Notifications.requestPermissionsAsync();
    finalStatus = status;
  }

  if (finalStatus !== "granted") {
    console.log("Notification permissions not granted");
    return;
  }

  Notifications.addNotificationResponseReceivedListener((response) => {
    const data = response.notification.request.content.data;
    if (data?.screen) {
      console.log("Notification tapped:", data.screen);
    }
  });

  if (Platform.OS === "android") {
    await Notifications.setNotificationChannelAsync("fasting", {
      name: "Fasting Reminders",
      importance: Notifications.AndroidImportance.HIGH,
    });
    await Notifications.setNotificationChannelAsync("water", {
      name: "Water Reminders",
      importance: Notifications.AndroidImportance.DEFAULT,
    });
    await Notifications.setNotificationChannelAsync("streaks", {
      name: "Streak Milestones",
      importance: Notifications.AndroidImportance.HIGH,
    });
  }
}

// --- Existing ---

export async function scheduleFastingReminder(
  title: string,
  body: string,
  seconds: number
) {
  await ensureNotificationsLoaded();
  if (!Notifications) return;

  await Notifications.scheduleNotificationAsync({
    content: { title, body, sound: true },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
      seconds,
    },
  });
}

export async function cancelAllNotifications() {
  await ensureNotificationsLoaded();
  if (!Notifications) return;
  await Notifications.cancelAllScheduledNotificationsAsync();
}

// --- Daily fast reminder ---

export async function scheduleDailyFastReminder(hour: number, minute: number) {
  await ensureNotificationsLoaded();
  if (!Notifications) return;

  await Notifications.scheduleNotificationAsync({
    content: {
      title: "Time to fast",
      body: "Ready to start your fasting window? Tap to begin.",
      sound: true,
    },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.DAILY,
      hour,
      minute,
    },
  });
}

// --- Check-in reminder ---

export async function scheduleCheckInReminder(hoursUntilMidpoint: number) {
  await ensureNotificationsLoaded();
  if (!Notifications) return;
  if (hoursUntilMidpoint <= 0) return;

  const seconds = Math.round(hoursUntilMidpoint * 3600);

  await Notifications.scheduleNotificationAsync({
    content: {
      title: "Halfway there",
      body: "How are you feeling? Check in to track your fast.",
      sound: true,
    },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
      seconds,
    },
  });
}

// --- Water reminders ---

export async function scheduleWaterReminders(intervalHours: number) {
  await ensureNotificationsLoaded();
  if (!Notifications) return;
  if (intervalHours <= 0 || intervalHours > 6) return;

  const seconds = intervalHours * 3600;

  await Notifications.scheduleNotificationAsync({
    content: {
      title: "Stay hydrated",
      body: "Time for a glass of water. Your body will thank you.",
      sound: true,
    },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
      seconds,
      repeats: true,
    },
  });
}

// --- Eating window reminder ---

export async function scheduleEatingWindowReminder(fastingSeconds: number, minutesBefore: number) {
  await ensureNotificationsLoaded();
  if (!Notifications) return;
  const seconds = Math.max(fastingSeconds - minutesBefore * 60, 0);
  await Notifications.scheduleNotificationAsync({
    content: {
      title: "Eating window opening soon",
      body: `Your fast ends in ${minutesBefore} minutes. Get ready to eat!`,
      sound: true,
    },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
      seconds,
    },
  });
}

export async function scheduleDailyNotification(title: string, body: string, hour: number, minute: number) {
  await ensureNotificationsLoaded();
  if (!Notifications) return;
  await Notifications.scheduleNotificationAsync({
    content: { title, body, sound: true },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.DAILY,
      hour,
      minute,
    },
  });
}

// --- Streak milestone check ---

const STREAK_MILESTONES = [3, 7, 14, 30, 50, 100];

export async function checkAndNotifyStreakMilestone(completedFasts: number) {
  await ensureNotificationsLoaded();
  if (!Notifications) return;
  if (!STREAK_MILESTONES.includes(completedFasts)) return;

  const messages: Record<number, string> = {
    3: "3 fasts completed! You're building momentum.",
    7: "7 fasts done! One full week of consistency.",
    14: "14 fasts! Two weeks strong.",
    30: "30 fasts! A full month of dedication.",
    50: "50 fasts! Halfway to the century club.",
    100: "100 fasts! You've reached the Century Club.",
  };

  await Notifications.scheduleNotificationAsync({
    content: {
      title: "Milestone reached",
      body: messages[completedFasts] ?? `${completedFasts} fasts completed!`,
      sound: true,
    },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
      seconds: 2,
    },
  });
}

// --- Cessation milestone notifications ---

function cessationKey(timerId: string) {
  return `@fasttrack_cessation_notifs_${timerId}`;
}

export async function cancelCessationMilestones(timerId: string) {
  await ensureNotificationsLoaded();
  if (!Notifications) return;
  try {
    const raw = await AsyncStorage.getItem(cessationKey(timerId));
    if (!raw) return;
    const ids: string[] = JSON.parse(raw);
    for (const id of ids) {
      await Notifications.cancelScheduledNotificationAsync(id);
    }
    await AsyncStorage.removeItem(cessationKey(timerId));
  } catch {
    // best effort
  }
}

export async function scheduleCessationMilestones(timerId: string, habitName: string, quitAtIso: string) {
  await ensureNotificationsLoaded();
  if (!Notifications) return;

  await cancelCessationMilestones(timerId);

  const start = new Date(quitAtIso).getTime();
  if (Number.isNaN(start)) return;
  const now = Date.now();
  const ids: string[] = [];

  for (const days of CESSATION_MILESTONES_DAYS) {
    const at = start + days * 86400000;
    const seconds = Math.floor((at - now) / 1000);
    if (seconds <= 0) continue;
    const id = await Notifications.scheduleNotificationAsync({
      content: {
        title: `${days} day${days === 1 ? "" : "s"} free from ${habitName}`,
        body: "Keep going. Your quit timer is still running.",
        sound: true,
        data: { screen: "cessation" },
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
        seconds,
      },
    });
    ids.push(id);
  }

  try {
    await AsyncStorage.setItem(cessationKey(timerId), JSON.stringify(ids));
  } catch {
    // best effort
  }
}
