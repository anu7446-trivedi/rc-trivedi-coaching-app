// Google Play Billing: course khareedne ka asli rasta (Play policy ke hisaab se).
// Har course ka Play Console me ek "one-time product" hota hai, jiska ID = playSku(course.id).
// Payment ke baad server (verifyPlayPurchase) Google se purchase pakka karta hai, course kholta hai,
// aur purchase ko "consume" karta hai taaki validity khatam hone par dobara khareeda ja sake.
import {
  endConnection, fetchProducts, finishTransaction, getAvailablePurchases, initConnection,
  purchaseErrorListener, purchaseUpdatedListener, requestPurchase,
} from "expo-iap";
import type { Purchase } from "expo-iap";
import { httpsCallable } from "@react-native-firebase/functions";
import { functions } from "./firebase";

/** Play Console product ID for a course (lowercase, Play ke niyam ke hisaab se). */
export const playSku = (courseId: string) => `course_${courseId.toLowerCase()}`;

let connected: Promise<boolean> | null = null;
async function connect() {
  if (!connected) connected = initConnection().then(() => true).catch(() => { connected = null; return false; });
  return connected;
}

/** Play Store par dikhne wala price (jaise "₹599.00"). Product na mile to null. */
export async function getPlayPrice(courseId: string): Promise<string | null> {
  if (!(await connect())) return null;
  try {
    const list: any[] = (await fetchProducts({ skus: [playSku(courseId)], type: "in-app" })) as any[] ?? [];
    return list[0]?.displayPrice ?? null;
  } catch { return null; }
}

async function verifyOnServer(p: Purchase) {
  if (!p.purchaseToken) return false;
  const res = await httpsCallable<{ productId: string; purchaseToken: string }, { ok: boolean }>(
    functions, "verifyPlayPurchase",
  )({ productId: p.productId, purchaseToken: p.purchaseToken });
  if (res.data?.ok) await finishTransaction({ purchase: p as any, isConsumable: true }).catch(() => {});
  return !!res.data?.ok;
}

export type BuyResult = "ok" | "cancelled" | "pending" | "unavailable" | "failed";

/** Course khareedo. uid Google ko jaata hai taaki server pakka kar sake ki purchase isi student ki hai. */
export async function buyWithPlay(courseId: string, uid: string): Promise<BuyResult> {
  if (!(await connect())) return "unavailable";
  const sku = playSku(courseId);
  try {
    const products: any[] = (await fetchProducts({ skus: [sku], type: "in-app" })) as any[] ?? [];
    if (!products.length) return "unavailable";
  } catch { return "unavailable"; }

  return new Promise<BuyResult>((resolve) => {
    let done = false;
    const finish = (r: BuyResult) => { if (done) return; done = true; okSub.remove(); errSub.remove(); resolve(r); };
    const okSub = purchaseUpdatedListener(async (p) => {
      if (p.productId !== sku) return;
      if (p.purchaseState === "pending") { finish("pending"); return; }
      try { finish((await verifyOnServer(p)) ? "ok" : "failed"); } catch { finish("failed"); }
    });
    const errSub = purchaseErrorListener((e: any) => {
      finish(String(e?.code) === "user-cancelled" ? "cancelled" : "failed");
    });
    requestPurchase({ type: "in-app", request: { google: { skus: [sku], obfuscatedAccountId: uid } } })
      .catch((e: any) => finish(String(e?.code) === "user-cancelled" ? "cancelled" : "failed"));
  });
}

/** App khulne par: koi payment adhoori reh gayi ho (net band, app band) to use pakka karke course kholo. */
export async function syncPendingPurchases() {
  if (!(await connect())) return;
  try {
    const list = (await getAvailablePurchases()) ?? [];
    for (const p of list) {
      if (p.purchaseState === "purchased" && p.productId?.startsWith("course_")) await verifyOnServer(p).catch(() => {});
    }
  } catch { /* chup-chaap, agli baar phir koshish */ }
}

export const closePlay = () => { connected = null; return endConnection().catch(() => {}); };
