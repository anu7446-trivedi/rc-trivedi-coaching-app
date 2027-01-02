// =====================================================================
//  RC Trivedi Coaching — Payment server (Firebase Cloud Functions)
//  1) createOrder   : app "Buy Now" dabane par Razorpay order banata hai
//  2) verifyPayment : payment ke baad signature jaanch kar course kholta hai
//  3) razorpayWebhook: agar app band ho jaye to bhi Razorpay se seedha
//                      khabar aane par course khol deta hai (backup)
//  Price hamesha server par database se liya jata hai — app se nahi.
// =====================================================================
const crypto = require("crypto");
const { onCall, onRequest, HttpsError } = require("firebase-functions/v2/https");
const { defineSecret, defineString } = require("firebase-functions/params");
const { setGlobalOptions } = require("firebase-functions/v2");
const admin = require("firebase-admin");
const Razorpay = require("razorpay");

admin.initializeApp();
const db = admin.firestore();
setGlobalOptions({ region: "asia-south1", maxInstances: 10 });

const RAZORPAY_KEY_ID = defineString("RAZORPAY_KEY_ID");
const RAZORPAY_KEY_SECRET = defineSecret("RAZORPAY_KEY_SECRET");
const RAZORPAY_WEBHOOK_SECRET = defineSecret("RAZORPAY_WEBHOOK_SECRET");

const rzp = () => new Razorpay({ key_id: RAZORPAY_KEY_ID.value(), key_secret: RAZORPAY_KEY_SECRET.value() });
const safeEqual = (a, b) => {
  const x = Buffer.from(String(a)), y = Buffer.from(String(b));
  return x.length === y.length && crypto.timingSafeEqual(x, y);
};

/** Course (aur bundle ke andar ke sab course) student ke liye khol do. Dobara chalne par bhi safe. */
async function grant(orderId, paymentId, source = "razorpay") {
  const orderRef = db.collection("orders").doc(orderId);
  await db.runTransaction(async (tx) => {
    const snap = await tx.get(orderRef);
    if (!snap.exists) throw new Error("order not found: " + orderId);
    const o = snap.data();
    if (o.status === "paid") return;
    const course = (await tx.get(db.collection("courses").doc(o.courseId))).data() || {};
    const days = Number(course.validityDays) || 365;
    const ids = [o.courseId, ...(course.includes || [])];
    const refs = ids.map((cid) => db.collection("enrollments").doc(`${o.uid}_${cid}`));
    const existing = await Promise.all(refs.map((r) => tx.get(r)));
    const now = Date.now();
    refs.forEach((r, i) => {
      // Pehle se active ho to validity aage badhao
      const cur = existing[i].exists ? existing[i].data().expiresAt.toMillis() : 0;
      const base = Math.max(now, cur);
      tx.set(r, {
        uid: o.uid, courseId: ids[i], source, amount: o.amount, paymentId, orderId,
        expiresAt: admin.firestore.Timestamp.fromMillis(base + days * 86400000),
        createdAt: admin.firestore.FieldValue.serverTimestamp(),
      });
    });
    tx.update(orderRef, { status: "paid", paymentId, paidAt: admin.firestore.FieldValue.serverTimestamp() });
  });
}

exports.createOrder = onCall({ secrets: [RAZORPAY_KEY_SECRET] }, async (req) => {
  const uid = req.auth?.uid;
  if (!uid) throw new HttpsError("unauthenticated", "Pehle login karein.");
  const courseId = String(req.data?.courseId || "");
  const cSnap = await db.collection("courses").doc(courseId).get();
  const c = cSnap.data();
  if (!cSnap.exists || !c.published) throw new HttpsError("not-found", "Course nahi mila.");
  const price = Number(c.price) || 0;
  if (price < 1) throw new HttpsError("failed-precondition", "Ye course free hai.");
  const st = (await db.collection("students").doc(uid).get()).data();
  if (!st || st.active === false) throw new HttpsError("permission-denied", "Pehle apni profile bharein.");

  const amount = Math.round(price * 100); // paise me
  const order = await rzp().orders.create({
    amount, currency: "INR", receipt: `${courseId.slice(0, 12)}_${Date.now()}`,
    notes: { uid, courseId },
  });
  await db.collection("orders").doc(order.id).set({
    uid, courseId, courseTitle: c.title, amount: price, status: "created",
    studentName: st.name || "", phone: st.phone || "",
    createdAt: admin.firestore.FieldValue.serverTimestamp(),
  });
  return { orderId: order.id, amount, keyId: RAZORPAY_KEY_ID.value(), courseTitle: c.title };
});

exports.verifyPayment = onCall({ secrets: [RAZORPAY_KEY_SECRET] }, async (req) => {
  const uid = req.auth?.uid;
  if (!uid) throw new HttpsError("unauthenticated", "Pehle login karein.");
  const { orderId, paymentId, signature } = req.data || {};
  if (!orderId || !paymentId || !signature) throw new HttpsError("invalid-argument", "Payment details adhoori hain.");
  const expected = crypto.createHmac("sha256", RAZORPAY_KEY_SECRET.value()).update(`${orderId}|${paymentId}`).digest("hex");
  if (!safeEqual(expected, signature)) throw new HttpsError("permission-denied", "Payment verify nahi hua.");
  const o = (await db.collection("orders").doc(orderId).get()).data();
  if (!o || o.uid !== uid) throw new HttpsError("permission-denied", "Ye order aapka nahi hai.");
  await grant(orderId, paymentId);
  return { ok: true };
});

// Razorpay Dashboard > Settings > Webhooks me is function ka URL daalein,
// events: payment.captured, order.paid
exports.razorpayWebhook = onRequest({ secrets: [RAZORPAY_WEBHOOK_SECRET] }, async (req, res) => {
  const sig = req.get("x-razorpay-signature") || "";
  const expected = crypto.createHmac("sha256", RAZORPAY_WEBHOOK_SECRET.value()).update(req.rawBody).digest("hex");
  if (!safeEqual(expected, sig)) { res.status(400).send("bad signature"); return; }
  const ev = req.body || {};
  const pay = ev.payload?.payment?.entity;
  const orderId = pay?.order_id || ev.payload?.order?.entity?.id;
  if ((ev.event === "payment.captured" || ev.event === "order.paid") && orderId) {
    try { await grant(orderId, pay?.id || ""); }
    catch (e) { console.error("webhook grant failed", orderId, e); }
  }
  res.status(200).send("ok");
});

// =====================================================================
//  Google Play Billing
//  verifyPlayPurchase: app se purchaseToken aata hai. Server Google Play se pakka karta hai
//  ki payment hui hai aur isi student (uid) ki hai, phir course kholta hai aur purchase ko
//  "consume" karta hai (taaki validity khatam hone par dobara khareeda ja sake).
//  Zaroori: Play Console > Users and permissions me is project ka service account
//  (<project-number>-compute@developer.gserviceaccount.com) "View financial data" +
//  "Manage orders" permission ke saath joda ho, aur Google Play Android Developer API chalu ho.
// =====================================================================
const { GoogleAuth } = require("google-auth-library");
const PACKAGE = "com.rctrivedi.coaching";
const playAuth = new GoogleAuth({ scopes: ["https://www.googleapis.com/auth/androidpublisher"] });
const playApi = async (path, method = "GET") => {
  const client = await playAuth.getClient();
  const url = `https://androidpublisher.googleapis.com/androidpublisher/v3/applications/${PACKAGE}/purchases/products/${path}`;
  const res = await client.request({ url, method });
  return res.data;
};

exports.verifyPlayPurchase = onCall(async (req) => {
  const uid = req.auth?.uid;
  if (!uid) throw new HttpsError("unauthenticated", "Pehle login karein.");
  const productId = String(req.data?.productId || "");
  const token = String(req.data?.purchaseToken || "");
  if (!/^course_[a-z0-9]+$/.test(productId) || !token) throw new HttpsError("invalid-argument", "Payment details adhoori hain.");

  // Course dhoondo: product ID = "course_" + courseId (lowercase)
  const courses = await db.collection("courses").get();
  const cDoc = courses.docs.find((d) => `course_${d.id.toLowerCase()}` === productId);
  if (!cDoc) throw new HttpsError("not-found", "Course nahi mila.");

  let p;
  try { p = await playApi(`${productId}/tokens/${encodeURIComponent(token)}`); }
  catch (e) { console.error("play get failed", e?.response?.data || e?.message); throw new HttpsError("unavailable", "Google se payment check nahi ho payi. Thodi der baad app dobara kholein."); }
  if (p.purchaseState !== 0) throw new HttpsError("failed-precondition", p.purchaseState === 2 ? "Payment abhi pending hai." : "Payment cancel hui hai.");
  if (p.obfuscatedExternalAccountId && p.obfuscatedExternalAccountId !== uid) throw new HttpsError("permission-denied", "Ye payment kisi aur account ki hai.");

  const orderId = p.orderId || `play_${crypto.createHash("sha256").update(token).digest("hex").slice(0, 32)}`;
  const st = (await db.collection("students").doc(uid).get()).data() || {};
  const c = cDoc.data();
  const orderRef = db.collection("orders").doc(orderId);
  await db.runTransaction(async (tx) => {
    const snap = await tx.get(orderRef);
    if (snap.exists && snap.data().status === "paid") return; // pehle hi khul chuka
    tx.set(orderRef, {
      uid, courseId: cDoc.id, courseTitle: c.title || "", amount: Number(c.price) || 0, status: "created",
      source: "play", productId, studentName: st.name || "", phone: st.phone || "",
      createdAt: admin.firestore.FieldValue.serverTimestamp(),
    }, { merge: true });
  });
  await grant(orderId, orderId, "play");

  // Consume: purchase khatam, taaki dobara khareed sake. consumptionState 1 = pehle hi consume ho chuka.
  if (p.consumptionState !== 1) {
    await playApi(`${productId}/tokens/${encodeURIComponent(token)}:consume`, "POST")
      .catch((e) => console.error("play consume failed", e?.response?.data || e?.message));
  }
  return { ok: true };
});

// =====================================================================
//  pushNotice: admin naya notice banaye aur "phone par bhi bhejein" chune,
//  to students ke phone par notification (🔔) bhejo.
//  Sirf admin hi notice bana sakta hai (firestore.rules), isliye ye safe hai.
// =====================================================================
const { onDocumentCreated } = require("firebase-functions/v2/firestore");
exports.pushNotice = onDocumentCreated("notices/{id}", async (event) => {
  const n = event.data && event.data.data();
  if (!n || !n.push) return;
  const topic = !n.batchId || n.batchId === "all" ? "all" : `batch_${n.batchId}`;
  const title = String(n.title || "RC Trivedi Coaching").slice(0, 100);
  const body = String(n.body || "").slice(0, 300);
  try {
    await admin.messaging().send({
      topic,
      notification: { title: `📢 ${title}`, body },
      android: { priority: "high", notification: { color: "#7a1428", sound: "default" } },
      data: { noticeId: event.params.id },
    });
    await event.data.ref.update({ pushedAt: admin.firestore.FieldValue.serverTimestamp(), pushTopic: topic });
  } catch (e) {
    console.error("pushNotice failed", e);
    await event.data.ref.update({ pushError: String(e && e.message || e) }).catch(() => {});
  }
});

// =====================================================================
//  rankResult: student test submit kare to server number ginta hai aur
//  "leaderboards/{itemId}" me sabke number rakhta hai — usi se Rank dikhti hai.
//  Number server par ginte hain, isliye koi apna score badal nahi sakta.
// =====================================================================
const firstName = (n) => {
  const p = String(n || "Student").trim().split(/\s+/);
  return (p[0] + (p[1] ? " " + p[1][0] + "." : "")).slice(0, 24);
};
const countRight = (answers, key) => (key || []).reduce((s, k, i) => s + (answers && answers[i] === k ? 1 : 0), 0);

exports.rankResult = onDocumentCreated("results/{id}", async (event) => {
  const r = event.data && event.data.data();
  if (!r || !r.itemId || !r.courseId) return;
  const keySnap = await db.doc(`courses/${r.courseId}/keys/${r.itemId}`).get();
  const key = keySnap.exists ? keySnap.data().answers || [] : [];
  const lbRef = db.doc(`leaderboards/${r.itemId}`);
  await db.runTransaction(async (tx) => {
    const lb = await tx.get(lbRef);
    let entries = lb.exists ? lb.data().entries || [] : null;
    if (!entries) {
      // Pehli baar: is test ke purane sab results se leaderboard bana do.
      const all = await tx.get(db.collection("results").where("itemId", "==", r.itemId));
      entries = all.docs.map((d) => {
        const x = d.data();
        return { u: x.studentId, n: firstName(x.studentName), r: countRight(x.answers, key) };
      });
    }
    entries = entries.filter((e) => e.u !== r.studentId);
    entries.push({ u: r.studentId, n: firstName(r.studentName), r: countRight(r.answers, key) });
    entries.sort((a, b) => b.r - a.r);
    tx.set(lbRef, { itemId: r.itemId, courseId: r.courseId, total: key.length, entries, updatedAt: admin.firestore.FieldValue.serverTimestamp() });
  });
});

// =====================================================================
//  Doubts: naya sawaal aaye to admin ko, jawab aaye to us student ko 🔔
// =====================================================================
const { onDocumentUpdated } = require("firebase-functions/v2/firestore");
const sendTopic = (topic, title, body, data = {}) =>
  admin.messaging().send({
    topic,
    notification: { title, body: String(body || "").slice(0, 200) },
    android: { priority: "high", notification: { color: "#7a1428", sound: "default" } },
    data,
  }).catch((e) => console.error("push failed", topic, e));

exports.doubtAsked = onDocumentCreated("doubts/{id}", async (event) => {
  const d = event.data && event.data.data();
  if (!d) return;
  await sendTopic("admins", `❓ Naya doubt — ${d.name || "Student"}`, `${d.subject ? d.subject + ": " : ""}${d.text}`, { doubtId: event.params.id });
});

exports.doubtAnswered = onDocumentUpdated("doubts/{id}", async (event) => {
  const before = event.data.before.data(), after = event.data.after.data();
  if (!after || after.status !== "answered" || !after.uid) return;
  if (before && before.status === "answered" && before.answer === after.answer && before.answerImg === after.answerImg) return;
  await sendTopic(`user_${after.uid}`, "👨‍🏫 Aapke sawaal ka jawab aa gaya", after.answer || "Jawab dekhne ke liye app kholein", { doubtId: event.params.id });
});
