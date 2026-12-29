import React from "react";
import { Image, Linking, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { getCourses, getMyEnrollments, getNotices, getSettings, isActive } from "../lib/db";
import { useAuth } from "../lib/auth";
import { useLoad } from "../lib/useLoad";
import { BannerCarousel, CategoryGrid, CourseCard } from "./store";
import { Screen } from "./ui";
import { C } from "../lib/theme";
import { Disclaimer } from "./Disclaimer";
import { syncPendingPurchases } from "../lib/play";
import { setupPush } from "../lib/push";

const SOCIAL: { key: "youtubeUrl" | "whatsapp" | "instagramUrl" | "facebookUrl" | "telegramUrl"; label: string; icon: keyof typeof Ionicons.glyphMap; bg: string }[] = [
  { key: "youtubeUrl", label: "YouTube", icon: "logo-youtube", bg: "#FF0000" },
  { key: "whatsapp", label: "WhatsApp", icon: "logo-whatsapp", bg: "#25D366" },
  { key: "instagramUrl", label: "Instagram", icon: "logo-instagram", bg: "#E1306C" },
  { key: "facebookUrl", label: "Facebook", icon: "logo-facebook", bg: "#1877F2" },
  { key: "telegramUrl", label: "Telegram", icon: "paper-plane", bg: "#229ED9" },
];
function ConnectWithUs({ st }: { st: any }) {
  const items = SOCIAL.filter((x) => String(st[x.key] ?? "").trim());
  if (!items.length) return null;
  const open = (k: string, v: string) => {
    const url = k === "whatsapp" ? `https://wa.me/${v.replace(/\D/g, "")}` : /^https?:\/\//.test(v) ? v : `https://${v}`;
    Linking.openURL(url).catch(() => {});
  };
  return (
    <View style={s.social}>
      <Text style={s.socialH}>Connect With Us</Text>
      <View style={{ flexDirection: "row", flexWrap: "wrap", justifyContent: "space-around" }}>
        {items.map((x) => (
          <Pressable key={x.key} style={{ alignItems: "center", width: 72, marginVertical: 6 }} onPress={() => open(x.key, String(st[x.key]).trim())}>
            <View style={[s.socialIc, { backgroundColor: x.bg }]}><Ionicons name={x.icon} size={30} color="#fff" /></View>
            <Text style={s.socialT}>{x.label}</Text>
          </Pressable>
        ))}
      </View>
    </View>
  );
}

export default function StoreHome() {
  const { student } = useAuth();
  // Koi Google Play payment adhoori reh gayi ho to use pakka karke course khol do.
  React.useEffect(() => { if (student?.id) syncPendingPurchases().then(() => reload()).catch(() => {}); }, [student?.id]);
  // Phone par notification ke liye judo (sab + apna batch).
  React.useEffect(() => { if (student?.id) setupPush(student.batchId, student.id); }, [student?.id, student?.batchId]);
  const { data, loading, reload } = useLoad(async () => {
    const [settings, courses, enr, notices] = await Promise.all([
      getSettings(),
      getCourses().catch(() => []),
      student ? getMyEnrollments(student.id).catch(() => []) : Promise.resolve([]),
      student ? getNotices(student.batchId).catch(() => []) : Promise.resolve([]),
    ]);
    const owned = new Set(enr.filter(isActive).map((e) => e.courseId));
    return { settings, courses, owned, notices };
  }, [student?.id]);

  const st = data?.settings;
  const featured = (data?.courses ?? []).filter((c) => c.featured);
  const latest = data?.notices?.[0];

  return (
    <Screen onRefresh={reload} refreshing={loading}>
      {student ? (
        <Text style={s.hi}>Namaste, {student.name.split(" ")[0]} 👋</Text>
      ) : (
        <Pressable style={s.loginBar} onPress={() => router.push("/login")}>
          <Ionicons name="phone-portrait-outline" size={20} color="#fff" />
          <Text style={s.loginT}>Mobile number + OTP se Login karein</Text>
          <Ionicons name="chevron-forward" size={18} color="#fff" />
        </Pressable>
      )}

      {latest ? (
        <Pressable style={s.notice} onPress={() => router.push("/student/notices")}>
          <Text style={s.noticeT} numberOfLines={2}>📢 {latest.title}</Text>
        </Pressable>
      ) : null}

      <BannerCarousel banners={st?.banners ?? []} />

      <Pressable style={[s.doubt, { backgroundColor: "#fdf2f4", borderColor: "#f3c4cc" }]} onPress={() => Linking.openURL("https://rc-trivedi-coaching.web.app/omr-sheet.pdf")}>
        <Text style={{ fontSize: 26 }}>📝</Text>
        <View style={{ flex: 1 }}>
          <Text style={s.doubtT}>OMR Sheet Download (Free)</Text>
          <Text style={s.doubtS}>Model paper ke abhyas ke liye — print karke bharein</Text>
        </View>
        <Ionicons name="download-outline" size={20} color={C.maroon} />
      </Pressable>

      {student ? (
        <Pressable style={s.doubt} onPress={() => router.push("/student/doubts")}>
          <Text style={{ fontSize: 26 }}>❓</Text>
          <View style={{ flex: 1 }}>
            <Text style={s.doubtT}>Koi sawaal samajh nahi aaya?</Text>
            <Text style={s.doubtS}>Photo kheench kar Doubt poochhein — jawab app me milega</Text>
          </View>
          <Ionicons name="chevron-forward" size={20} color={C.maroon} />
        </Pressable>
      ) : null}

      <Text style={s.h}>Kya padhna hai?</Text>
      <CategoryGrid />

      {st?.ownerName ? (
        <View style={s.owner}>
          {st.ownerPhoto ? (
            <Image source={{ uri: st.ownerPhoto }} style={s.ownerImg} />
          ) : (
            <View style={[s.ownerImg, { backgroundColor: C.gold, alignItems: "center", justifyContent: "center" }]}>
              <Text style={{ fontSize: 34, fontWeight: "900", color: C.navy }}>{st.ownerName.charAt(0)}</Text>
            </View>
          )}
          <View style={{ flex: 1 }}>
            <Text style={s.ownerTag}>OWNER</Text>
            <Text style={s.ownerName}>{st.ownerName}</Text>
            {st.ownerTitle ? <Text style={s.ownerTitle}>{st.ownerTitle}</Text> : null}
            {st.ownerMessage ? <Text style={s.ownerMsg}>“{st.ownerMessage}”</Text> : null}
          </View>
        </View>
      ) : null}

      {st?.toppers?.filter((x) => x.name?.trim()).length ? (
        <>
          <Text style={s.h}>🏆 Hamare Toppers</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -16, paddingLeft: 16 }}>
            {st.toppers.filter((x) => x.name?.trim()).map((tp, i) => (
              <View key={i} style={s.topper}>
                {tp.photo ? <Image source={{ uri: tp.photo }} style={s.topperImg} /> : (
                  <View style={[s.topperImg, { backgroundColor: C.gold, alignItems: "center", justifyContent: "center" }]}>
                    <Text style={{ fontSize: 28, fontWeight: "900", color: C.navy }}>{tp.name.charAt(0)}</Text>
                  </View>
                )}
                <Text style={s.topperName} numberOfLines={1}>{tp.name}</Text>
                <Text style={s.topperRes} numberOfLines={2}>{tp.result}</Text>
                {tp.detail ? <Text style={s.topperDet} numberOfLines={1}>{tp.detail}</Text> : null}
                {tp.quote ? <Text style={s.topperQ} numberOfLines={3}>“{tp.quote}”</Text> : null}
              </View>
            ))}
            <View style={{ width: 24 }} />
          </ScrollView>
        </>
      ) : null}

      {featured.length ? (
        <>
          <Text style={s.h}>⭐ Featured Courses</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -16, paddingLeft: 16 }}>
            {featured.map((c) => <CourseCard key={c.id} course={c} owned={data?.owned.has(c.id)} wide />)}
            <View style={{ width: 20 }} />
          </ScrollView>
        </>
      ) : null}

      <Text style={s.h}>Sabhi Courses</Text>
      {(data?.courses ?? []).filter((c) => !c.featured).map((c) => <CourseCard key={c.id} course={c} owned={data?.owned.has(c.id)} />)}
      {data && data.courses.length === 0 ? <Text style={{ color: C.sub }}>Courses jaldi aa rahe hain…</Text> : null}

      {st ? <ConnectWithUs st={st} /> : null}
      {st ? (
        <View style={s.contact}>
          <Text style={s.cn}>{st.name}</Text>
          <Text style={s.ca}>{st.address}</Text>
          <View style={{ flexDirection: "row", gap: 10, marginTop: 10 }}>
            <Pressable style={s.cb} onPress={() => Linking.openURL(`tel:${st.phone}`)}><Ionicons name="call" size={18} color="#fff" /><Text style={s.cbT}>Call</Text></Pressable>
            <Pressable style={[s.cb, { backgroundColor: "#25D366" }]} onPress={() => Linking.openURL(`https://wa.me/${st.whatsapp}`)}><Ionicons name="logo-whatsapp" size={18} color="#fff" /><Text style={s.cbT}>WhatsApp</Text></Pressable>
          </View>
        </View>
      ) : null}
      <Disclaimer />
    </Screen>
  );
}

const s = StyleSheet.create({
  doubt: { flexDirection: "row", alignItems: "center", gap: 10, backgroundColor: "#fff7ed", borderRadius: 14, padding: 12, marginTop: 12, borderWidth: 1, borderColor: "#fed7aa" },
  doubtT: { fontWeight: "900", color: C.text, fontSize: 15 },
  doubtS: { color: C.sub, fontSize: 12, marginTop: 2 },
  topper: { width: 170, backgroundColor: "#fff", borderRadius: 16, padding: 12, marginRight: 12, alignItems: "center", borderWidth: 1, borderColor: C.border },
  topperImg: { width: 76, height: 76, borderRadius: 38, borderWidth: 3, borderColor: C.gold, marginBottom: 6 },
  topperName: { fontWeight: "900", color: C.text, fontSize: 15 },
  topperRes: { fontWeight: "900", color: C.green, fontSize: 14, textAlign: "center", marginTop: 2 },
  topperDet: { color: C.sub, fontSize: 11, marginTop: 2 },
  topperQ: { color: C.text, fontSize: 12, fontStyle: "italic", textAlign: "center", marginTop: 6 },
  social: { backgroundColor: "#fff", borderRadius: 16, padding: 14, marginTop: 14, borderWidth: 1, borderColor: C.border },
  socialH: { fontWeight: "900", fontSize: 17, color: C.text, marginBottom: 8 },
  socialIc: { width: 56, height: 56, borderRadius: 16, alignItems: "center", justifyContent: "center" },
  socialT: { fontSize: 12, fontWeight: "700", color: C.text, marginTop: 5 },
  hi: { fontSize: 20, fontWeight: "900", color: C.navy, marginBottom: 12 },
  loginBar: { flexDirection: "row", alignItems: "center", gap: 10, backgroundColor: C.blue, padding: 14, borderRadius: 14, marginBottom: 14 },
  loginT: { color: "#fff", fontWeight: "800", flex: 1 },
  notice: { backgroundColor: "#fff7dc", borderRadius: 12, padding: 12, marginBottom: 12 },
  noticeT: { color: "#7a5600", fontWeight: "800" },
  h: { fontSize: 19, fontWeight: "900", color: C.navy, marginTop: 8, marginBottom: 10 },
  owner: { flexDirection: "row", gap: 14, alignItems: "center", backgroundColor: C.navy, borderRadius: 18, padding: 14, marginTop: 4, marginBottom: 10 },
  ownerImg: { width: 92, height: 92, borderRadius: 46, borderWidth: 3, borderColor: C.gold },
  ownerTag: { color: C.navy, backgroundColor: C.gold, alignSelf: "flex-start", fontWeight: "900", fontSize: 10, paddingHorizontal: 8, paddingVertical: 2, borderRadius: 6, overflow: "hidden" },
  ownerName: { color: "#fff", fontWeight: "900", fontSize: 19, marginTop: 4 },
  ownerTitle: { color: "#c8d4e6", fontSize: 12 },
  ownerMsg: { color: "#f7df9a", fontSize: 13, marginTop: 6, fontStyle: "italic", lineHeight: 19 },
  contact: { backgroundColor: C.navy, borderRadius: 16, padding: 16, marginTop: 10 },
  cn: { color: C.gold, fontWeight: "900", fontSize: 17 },
  ca: { color: "#c8d4e6", fontSize: 12, marginTop: 2 },
  cb: { flexDirection: "row", gap: 6, backgroundColor: C.maroon, paddingVertical: 10, paddingHorizontal: 16, borderRadius: 10, alignItems: "center" },
  cbT: { color: "#fff", fontWeight: "800" },
  disc: { color: C.sub, fontSize: 12, lineHeight: 18, textAlign: "center", marginTop: 14, marginBottom: 6 },
});
