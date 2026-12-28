// Phone par notification (🔔) — Firebase Cloud Messaging.
// Har student "all" topic aur apne batch ke topic se judta hai. Admin jab notice me
// "Phone par bhi bhejein" chunta hai, to server (functions/index.js → pushNotice) un topics par bhejta hai.
import { PermissionsAndroid, Platform } from "react-native";
import { getApp } from "@react-native-firebase/app";
import { getMessaging, requestPermission, subscribeToTopic, unsubscribeFromTopic } from "@react-native-firebase/messaging";

const KEY_TOPICS = new Set<string>();

export async function setupPush(batchId?: string, uid?: string, admin = false) {
  try {
    if (Platform.OS === "android" && Number(Platform.Version) >= 33) {
      await PermissionsAndroid.request("android.permission.POST_NOTIFICATIONS" as any);
    } else if (Platform.OS === "ios") {
      await requestPermission(getMessaging(getApp()));
    }
    const m = getMessaging(getApp());
    const want = admin
      ? ["admins"]
      : ["all", ...(batchId && batchId !== "all" ? [`batch_${batchId}`] : []), ...(uid ? [`user_${uid}`] : [])];
    for (const t of KEY_TOPICS) if (!want.includes(t)) await unsubscribeFromTopic(m, t).catch(() => {});
    for (const t of want) await subscribeToTopic(m, t);
    KEY_TOPICS.clear(); want.forEach((t) => KEY_TOPICS.add(t));
  } catch {
    // Notification na chale to bhi app chalta rahe.
  }
}
