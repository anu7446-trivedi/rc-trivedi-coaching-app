# RC Trivedi Coaching App: Zaroori Jaankari (Important Notes)

> Is file me app se judi saari zaroori baatein likhi hain. Purani chat gayab ho jaye to
> Claude (ya koi bhi developer) ko bas ye bolein: **"ZAROORI_JAANKARI.md padho"**.
> Yahan koi password ya secret key nahi likhi hai. Wo aapke paas hi surakshit rahein.

Aakhri update: 6 December 2026

---

## 1. Coaching ki jaankari
| Cheez | Jaankari |
|---|---|
| Naam | RC Trivedi Coaching Center |
| Malik | Anurag Trivedi (Anurag Kumar) |
| Phone / WhatsApp | 9005167446 |
| Pata (Maps/Website) | Raghavpur, Barabanki (UP), PIN 225126 |
| Kaam | Navodaya (JNVST) class 6 pravesh pariksha ki taiyari |

---

## 2. Saare accounts (kaunsa kaam kahan)
| Service | Kya hai | Login / Link |
|---|---|---|
| **Admin (app ke andar)** | Course, PDF, test, student, fees sab control | Email: `rct.anurag.2015@gmail.com` (app me Admin login) |
| **Google Play Console** | Play Store par app | https://play.google.com/console. ⚠️ Login us Gmail se karein jisse developer account bana tha ($25 wala). **rct.anurag.2015 se NAHI** (us par purana khali account hai). Account ID: 5292971115754906151, naam "RC Trivedi Coaching Center", Personal account |
| **Firebase** | Database, OTP login, files, payment server | https://console.firebase.google.com, project `rc-trivedi-coaching` (Blaze plan, budget alert ₹500) |
| **Razorpay** | Online payment (LIVE) | https://dashboard.razorpay.com. Key ID: `rzp_live_TyxPcSAyfb7GXQ` (Secret key Firebase Secret Manager me hai, kahin share na karein) |
| **Expo (EAS)** | App ki file (AAB/APK) banana | https://expo.dev, account `anudiv7446s-team`, project ID `b2a9aa60-7a73-4f91-875d-5390a89967d0` |
| **GitHub** | App ka pura code | https://github.com/anu7446-trivedi/rc-trivedi-coaching-app (branch `claude/coaching-app-development-504es2`) |
| **Website** | rc-trivedi-coaching.web.app | Firebase Hosting (folder `website/`) |
| **Google Business Profile (Maps)** | Google Maps par coaching | Video verification baaki tha |

---

## 3. App ki jaankari
| Cheez | Jaankari |
|---|---|
| App ka naam (Play Store) | RC Trivedi coaching-Navodaya |
| Package name | `com.rctrivedi.coaching` |
| Version | 5.0.0 (version code 12), yahi Play par hai |
| Play Store link | https://play.google.com/store/apps/details?id=com.rctrivedi.coaching |
| Tester link | https://play.google.com/apps/testing/com.rctrivedi.coaching |
| Website | https://rc-trivedi-coaching.web.app |
| Privacy policy | https://rc-trivedi-coaching.web.app/privacy.html |
| Account delete page | https://rc-trivedi-coaching.web.app/delete-account.html |

### Courses aur keemat (sab par 40% OFF dikhta hai)
| Course | Keemat |
|---|---|
| Maths | ₹599 |
| Reasoning | ₹299 |
| Hindi | ₹299 |
| EVS | ₹299 |
| Topic-wise Test | ₹399 |
| 50 Model Test Paper | ₹499 |
| **Sampoorn Course** (sab khul jata hai) | **₹1,999** (MRP ₹3,332) |

Keemat, banner, owner photo, "Buy Now" chalu/band: **Admin → Settings / Courses** se badal sakte hain. Naya app banane ki zarurat nahi.

### Test account (Google review ke liye)
- Mobile: **9999999999**, OTP: **123456** (Firebase me test number), student naam "Div"
- Iske paas **Sampoorn Course** hai, taaki Google jaanch kar sake.
- ⚠️ App **live hone ke baad** Admin → Students → Div → Sampoorn **"Hatayein"** karna hai.
- Number Firebase se mat hatana. Google ko aage bhi login ke liye chahiye ho sakta hai.

### Admin kya-kya kar sakta hai (app me)
Course banana/badalna, video (YouTube) / PDF (phone se upload) / test (MCQ paste) daalna,
student dekhna/block karna/course dena-hatana, orders, batch, notice, attendance, fees,
enquiry, settings (banner, owner card, UPI, Buy Now switch).

---

## 4. Payment kaise chalta hai
1. Student "Buy Now" dabata hai, aur Razorpay ka page khulta hai.
2. Paisa Razorpay me aata hai. Razorpay lagbhag 2% fees kaatkar bank me bhejta hai (settlement).
3. Server (Firebase Functions) payment ki jaanch karke course apne aap khol deta hai.
4. Kisi ka paisa kat gaya aur course na khula: Admin → Orders dekhein, ya Admin → Student → course "Do".

- **UPI (GPay/PhonePe/Paytm) abhi checkout me nahi dikh raha.** Razorpay Dashboard → Account & Settings → Payment methods → UPI → Activate karna hai (ya Razorpay support ko ticket). App me kuch badalna nahi hai.
- Pehla live payment: ₹299 (Hindi course).

---

## 5. Abhi ke baaki kaam (Pending)
| Kaam | Kab tak | Status |
|---|---|---|
| Play Store **production review** | 30 Nov bheja, 6 Dec ko "Metadata policy" (description me keyword list) ke kaaran reject hua. Description theek karke 6 Dec ko dobara bheja | ⏳ "Changes in review" |
| **Expo Starter plan cancel** ($19/month) | **10 December 2026 se pehle** | https://expo.dev/accounts/anudiv7446s-team/settings/billing |
| Razorpay me **UPI chalu** | Jaldi | ⏳ |
| App live hone par: Div ka Sampoorn course hatana | Live ke baad | |
| Website par "Get it on Google Play" button | Live ke baad | |
| Google Maps (Business Profile) video verification | Jab ho sake | |
| Play warning "DEX optimization / obfuscation" theek karna (R8 chalu karna) | **Feb 2027 se pehle** (agle update me) | |
| 2 tester Gmail galat the (Aryan, Lalji) | Optional | |

---

## 6. App me badlav / naya update kaise hoga (developer/Claude ke liye)
- Code GitHub par hai. Expo SDK 54, React Native, Firebase (React Native Firebase), Razorpay.
- **Naya Play update:**
  1. `app.json` me `version` badhayein (jaise 5.0.1). versionCode apne aap badhta hai (EAS remote).
  2. `eas build -p android --profile production`, jisse AAB file banti hai.
  3. Play Console → Production → Create new release → AAB upload → Save → Publishing overview → Submit.
- Expo free plan me har mahine kuch builds muft milte hain. Plan cancel hone ke baad bhi update ho sakta hai.
- **Sirf server/database badlav:** `firebase deploy --only functions` / `firestore:rules` / `storage` / `hosting`.
- Firebase Android app me Play App Signing ki SHA keys judi hain. Inke bina OTP login nahi chalega, inhe mat hataiye.
- SMS (OTP) sirf India (+91) ke liye chalu hai.

---

## 7. Zaroori savdhaniyan
- Play Store description me **keywords ki list** (jaise "Navodaya coaching, JNVST class 6, …") kabhi mat likhiye. Isi wajah se 6 Dec ko app reject hua tha. Naya description `store/PlayStore_Listing.txt` me hai.
- App icon ChatGPT se bana hai. Play Console me "AI asset" ke roop me label kiya gaya hai (icon + feature graphic).
- Koi password, OTP, Razorpay **secret** key kisi ko na bhejein.
- "Google Ads Rs 20,000" jaise offer sirf vigyapan hain. Inme paisa lag sakta hai, zarurat nahi.
- Play Console me **"Remove changes"** ya app **"Unpublish"** galti se na dabayein.
- Firebase budget alert email aaye to dekh lein (abhi kharcha lagbhag ₹0 hai).

## 12 Dec 2026: Impersonation rejection aur naya logo
- Play ne app ko "Impersonation / Misleading Title" policy me reject kiya (naam me "Navodaya", icon me sarkari jaisa logo).
- Fix: naya logo (maroon background, RC + topi + kitab, koi sarkari nishaan nahi). Naam: "RC Trivedi Coaching Center".
- Kabhi bhi naam, icon ya screenshot me "Navodaya", "JNV", NVS, sarkari logo, jhanda ya imaarat mat lagana.
- Naya build: v5.0.1, versionCode 14 (EAS build cbd4997e-a77b-42aa-af67-ec83d41f74eb).
- Naya logo AI se nahi bana, isliye Play me "Don't label assets" chunna hai.
- 12 Dec: Poori jaanch ke baad: app me disclaimer joda (Home aur More screen par: "niji app, NVS ya sarkari vibhag se koi sambandh nahi"). Naya build versionCode 15 (EAS ef9490c0-36f8-4cbc-8222-4c202363c727). Version 14 upload NAHI karna.
- App ke andar ki photo (Firestore) me JNV building + tiranga tha: home banner, Sampoorn course, JNV English course, 50 Model Test Paper. Nayi saaf photo `store/in-app/` me hain; Admin panel se badalni hain.
- Naye Play Store screenshots: `store/Screenshot_*.png`.
- Website: `website/logo.png` repo me naye maroon logo se badal diya (12 Dec). 13 Dec ko laptop se deploy ho gaya (anu7446@gmail.com se `npx.cmd firebase-tools login`, phir `deploy --only hosting`). Laptop par Node.js aur Git ab installed hain.
- 12 Dec 2026 raat: 8 changes review me bheje (v15 (5.0.1) production + naam, short/full description, icon, screenshots, feature graphic). Admin panel se banner, 3 course photo, owner message, About badle (ab app me kahin JNV building/jhanda nahi). Review me 1-7 din.

### 19 Dec 2026 — Misleading Claims rejection (sarkari jaankari ka source link)
- Google ne Full description me "नवोदय (JNVST)" ka zikr dekh kar kaha: sarkari website ka link aur "sarkari nahi" disclaimer upar chahiye.
- Fix: naya Full description (`store/PlayStore_Listing.txt`) — disclaimer sabse upar + navodaya.gov.in aur exams.nta.ac.in/AISSEE links.
- App me bhi `components/Disclaimer.tsx` se official links (tap karke khulte hain). Build 16 (5.0.1): https://expo.dev/artifacts/eas/QnRRcttsbQ_ZQNk17up5FcVwldYBwwYx--AbhRkHCDg.aab
- Aage se: description/app me kisi sarkari pariksha ka naam likhein to uska official .gov link bhi saath me dein.
- 19 Dec: naya description + build 16 + listing (8 changes) review ke liye bheje. Status: Changes in review.

### 22 Dec 2026 — APP LIVE ✅
- Version 16 (5.0.1) approve hokar Production me publish ho gaya. Policy tasks: 0.
- Play Store link: https://play.google.com/store/apps/details?id=com.rctrivedi.coaching
- Aage ke kaam: (1) Play Console me India "alternative billing" form (Razorpay ke liye), (2) test student 9999999999 ka course hatana — lekin test number Google review ke liye rehne dein, (3) website par "Get it on Google Play" button, (4) Expo Starter plan cancel check.

### 23 Dec 2026 — Google Play Billing (Razorpay ki jagah)
- Merchant account bana (payments profile "Anurag kumar"). Account group "RC Trivedi Coaching Center" bana. 15% fee ke terms accept karna BAAKI (Associated developer accounts page par "Review and enroll" banner aane par).
- Code: `lib/play.ts` (expo-iap). Har course ka Play product ID = `course_` + courseId lowercase. Server: `verifyPlayPurchase` (functions/index.js) Google se check karke course kholta hai aur consume karta hai.
- Zaroori setup: (1) Google Cloud me "Google Play Android Developer API" chalu (project rc-trivedi-coaching), (2) Play Console > Users and permissions me `2257172402-compute@developer.gserviceaccount.com` ko invite — "View financial data" + "Manage orders and subscriptions", (3) functions deploy (laptop): `npx.cmd firebase-tools deploy --only functions --project rc-trivedi-coaching`, (4) build 17 pehle Closed testing par, products banakar test, phir Production.
- 23 Dec: API chalu ✅, service account Play Console me joda ✅ (4 permissions), build 17 Closed testing (alpha) review me ✅, 8 products Active ✅ (prices `store/Play_Products.txt`), admin panel price match ✅, `verifyPlayPurchase` laptop se deploy ✅ (asia-south1).
- Laptop deploy tip: project folder ke path me space hai, isliye Firebase deploy "cannot find the path" deta hai; laptop Claude ne temporary drive (subst R:) se deploy kiya.
- Baaki: License tester add karna, test purchase, phir build 17 Production me.
- 23 Dec: TEST PURCHASE SAFAL ✅ (license tester anu7446, test card) — English Medium course test student 9999999999 ke liye khul gaya. Play ne 2499 ko 2,500.00 dikhaya (rounding).
- 23 Dec: License tester list "Owner test" (sirf anu7446@gmail.com) — "RC Testers" ko license tester NAHI banaya (warna muft course). Div ka test English course hataya. Build 17 Production review me bheja.
- Test order (GPA.3311-5111-2592-30810) Firebase console se delete kar diya ✅.
- Baaki: 15% service fee terms accept (Associated developer accounts page par "Review and enroll" banner).
- 25 Dec 2026: Build 17 PRODUCTION me LIVE ✅ (Google Play Billing chalu). 15% service fee ENROLLED ✅ (account group me "Start" → dono sawaal "No" → Save → Review and enroll → Accept).
- 25 Dec: Website bhi deploy ho gayi ✅ (naye price, English Medium course, Google Play payment text).

### Google Play payout setup (24-25 Dec 2026)
- Pehli asli bikri: Rishika, EVS ₹399 (GPA.3352-5475-3999-60729) → earnings ₹340.
- Bank account (Savings ••591, Anurag kumar) jod diya — payments.google.com / Play Console > Payments profile > India only account.
- Tax: India (Unregistered individual, PAN) = in review (7 din, abhi 5% TDS); US W-8BEN = Approved (Services 0%, Royalties 15%, valid till 31 Dec 2029); Singapore = Accepted; Taiwan = zaroori nahi.
- Paisa: har mahine ~15 tarikh ko (pichhle mahine ki kamai, ₹100 se zyada ho to).
- "Start verification" (PA-CB/BillDesk) sirf videsh me bechne ke liye — abhi nahi kiya.

### Agle app update (January 2027) me jaana hai
- R8/DEX optimization (Google, Feb 2027 se pehle).
- Admin "Kamai" page ka Google Play wala text (ho chuka, code me).
- Content ginti asli items se (50 Model Test −32 bug) (ho chuka, code me).
- Course/content screen tez: sab data ek saath, test results ek hi query me (ho chuka, code me).
- Course page: "Course Kholein" → "▶ Open", neeche ka button phone ke buttons ke upar (ho chuka, code me).
- Home par "Connect With Us" (YouTube, WhatsApp, Instagram, Facebook, Telegram) — links Admin → Settings me (ho chuka, code me).
- 🔔 Phone notification: Admin → Notices me "phone par bhi bhejein" tick; server function pushNotice (laptop se deploy karna hai) (ho chuka, code me).
- ⭐ Rating: More menu me "App ko Rate karein" + 3 test ke baad Google ka rating box (ek hi baar); Share me Play Store link (ho chuka, code me).
- Buttons: "▶ Open" aur "Buy Now" har jagah (ho chuka, code me).
- Test me figure photo (prashn + option) aur Hal/Solution (ho chuka, code me).
- Test Rank + Toppers list (server function rankResult) (ho chuka, code me).
- Ek account ek phone (sessions) (ho chuka, code me).
- Home par "Hamare Toppers" — Admin → Settings (ho chuka, code me).
- ❓ Doubt poochhna: student (More + home) photo/likh kar, admin "Students ke Doubts" me jawab; dono taraf 🔔 (functions doubtAsked, doubtAnswered; storage + firestore rules) (ho chuka, code me).
- 🔒 Admin login chhupa: login page par "Login" shabd par 7 baar lagatar dabayein → Admin Login khulega (ho chuka, code me).
- 📄 "PDF Paper + OMR" test: admin PDF + uttar kunji (BCAD…) daale; student paper + OMR, 2 ghante ghadi, auto submit, rank (ho chuka, code me).
- Har test me "Har prashn ke ank" (jaise 1.25) + result me Ank, % aur progress bar (ho chuka, code me).
- 📝 OMR sheet PDF (website/omr-sheet.pdf, branded, 80 prashn 4 khand): home + More me "OMR Sheet Download"; app ki OMR bhi isi jaisi (khand ke naam) (ho chuka, code me; website deploy se link chalega).
- OMR test ke result me "OMR जाँच" sheet jaisi: hara = sahi, laal = galat, hara ghera = sahi uttar (ho chuka, code me).
- Topic-wise Test Series hataya: website se hata diya; owner ko app me Draft + Sampoorn se hatana + Play product Inactive.

### Suraksha kaam (29 Dec 2026)
- Admin password badla (Firebase → Reset password link). Password sirf owner ke paas.
- Topic-wise: app me Draft, Sampoorn ke includes/description se hataya, Play product "buy" option Inactive.
- Naya Google reviewer test account "Google Test" (5 se shuru wala test number; number + OTP owner ki diary me), saare course diye. Play Console → App content → Sign in details me update kiya.
- Purana 9999999999 (Div) abhi chalu — version 18 approve hone ke BAAD Firebase se hatana hai.

### Version 18 (5.1.0) — 29 Dec 2026
- Laptop deploy ho gaya: pushNotice, rankResult, doubtAsked, doubtAnswered (asia-south1), firestore + storage rules, website (omr-sheet.pdf live).
- Build 18: EAS 695844a2-ee2a-4825-a81f-99896f533b3c, AAB https://expo.dev/artifacts/eas/mbzDDSQER3t7hrZPBMmaIg_QrjiYZFLN23qjAOBnm1o.aab (bundle me naye features verify kiye).
- Upload: Play Console → Production → Create new release.
- 29 Dec: Version 18 (5.1.0) Production me "Changes in review" ✅ (Sign in details wala badlav approve ho chuka).
- Approve hone ke BAAD: (1) Firebase se purana 9999999999 test number hatana, (2) 50 Model Test me ek PDF khol kar Save (ginti theek), (3) Settings me YouTube/Insta/FB links + Toppers, (4) advertising.
- 31 Dec 2026: ✅ Version 18 (5.1.0) PUBLISHED (Play Console notification "App update published").
- 11 model paper (A–K) + uttar kunji taiyaar (owner ke paas; kunji GitHub me NAHI rakhi). App me "PDF Paper + OMR" se daalne hain.
- Version 19 (taiyaar, build baaki): pehle Login page; test Edit crash fix; "PDF + OMR" naam; Kram 0 fix; OMR sheet app ke andar + Download; paper % aur cache; student DOB (register + profile + admin).
- ⚠️ Version 19 bhejne se PEHLE laptop se `firebase deploy --only firestore:rules` zaroor karein (DOB field ka niyam). Warna naye student ka register fail hoga.
- Version 20 ka plan (owner ne haan kaha, 2 Jan 2027): (1) Result Card WhatsApp share (logo, naam, ank, rank, Play link), (2) Abhibhavak Report (vishay-war %), (3) Har Ravivar Mega Mock Test + Top 10, (4) Navodaya eligibility checker (tareekhein sarkari notification se milakar hi).
- Owner ke kaam (bina update): Toppers bharna, abhibhavakon se Play rating/review, Sir ka 1-2 min intro video.
- 2 Jan 2027: Firestore rules (DOB) laptop se deploy ✅. Build 20 (5.2.0, version 19 wale sudhar + Result Card): EAS 2b41a6fa-a69b-423c-a263-d867929fcc1b, AAB https://expo.dev/artifacts/eas/dxQXqPI0bA4UVPKQZM5M30dOO0GCB7nGpfX9dmXgHuA.aab (bundle me features verify). Build 19 (cb78dd9d) istemal nahi hua.
- 2 Jan 2027: Build 20 (5.2.0) Production me submit ✅ — 'Changes in review'.
