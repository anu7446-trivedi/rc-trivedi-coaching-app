// App rating: Google ka apna in-app review box (Play In-App Review API).
// Niyam: rating ke badle kuch nahi dena, aur "5 star do" nahi kehna.
import AsyncStorage from "@react-native-async-storage/async-storage";
import * as StoreReview from "expo-store-review";
import { Linking } from "react-native";

export const PLAY_URL = "https://play.google.com/store/apps/details?id=com.rctrivedi.coaching";
const K_TESTS = "rate_tests_done";
const K_ASKED = "rate_asked";

/** More menu ka "⭐ App ko Rate karein" — seedha Play Store ka rating page. */
export function openRatePage() {
  Linking.openURL("market://details?id=com.rctrivedi.coaching&showAllReviews=true").catch(() => Linking.openURL(PLAY_URL));
}

/** Har test submit ke baad bulao. 3 test ke baad ek hi baar Google ka chhota rating box dikhega. */
export async function maybeAskForRating() {
  try {
    if (await AsyncStorage.getItem(K_ASKED)) return;
    const n = Number((await AsyncStorage.getItem(K_TESTS)) ?? "0") + 1;
    await AsyncStorage.setItem(K_TESTS, String(n));
    if (n < 3 || !(await StoreReview.isAvailableAsync())) return;
    await AsyncStorage.setItem(K_ASKED, "1");
    setTimeout(() => { StoreReview.requestReview().catch(() => {}); }, 1500);
  } catch {}
}
