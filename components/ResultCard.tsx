import React, { useRef, useState } from "react";
import { Image, Modal, Pressable, ScrollView, Text, View } from "react-native";
import { captureRef } from "react-native-view-shot";
import * as Sharing from "expo-sharing";
import { Btn, notify } from "./ui";

// Test ke baad sundar Result Card — WhatsApp / family group me share karne ke liye.
// Har share hua card coaching ka muft prachar bhi hai (logo + Play Store naam + helpline).
type Props = {
  name: string; test: string; got: number | string; max: number | string; pct: number;
  right: number; wrong: number; skipped: number; rank?: { rank: number; of: number } | null;
};

const MAROON = "#7a1428", GOLD = "#ffc93c";

export function ResultCardButton(p: Props) {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const card = useRef<View>(null);

  const share = async () => {
    setBusy(true);
    try {
      const uri = await captureRef(card, { format: "png", quality: 1, result: "tmpfile" });
      if (!(await Sharing.isAvailableAsync())) throw new Error("Is phone me share nahi ho sakta");
      await Sharing.shareAsync(uri, { mimeType: "image/png", dialogTitle: "Result Card share karein" });
    } catch (e: any) { notify("Share nahi hua", e?.message); }
    finally { setBusy(false); }
  };

  const msg = p.pct >= 90 ? "🌟 शानदार प्रदर्शन!" : p.pct >= 75 ? "👏 बहुत बढ़िया!" : p.pct >= 50 ? "👍 अच्छा है, और मेहनत करें" : "💪 अभ्यास जारी रखें";
  const stars = p.pct >= 90 ? 5 : p.pct >= 75 ? 4 : p.pct >= 50 ? 3 : p.pct >= 30 ? 2 : 1;

  return (
    <>
      <Btn title="🏆 Result Card — WhatsApp par share karein" color="#25a244" onPress={() => setOpen(true)} />
      <Modal visible={open} animationType="slide" onRequestClose={() => setOpen(false)}>
        <ScrollView style={{ flex: 1, backgroundColor: "#1f2937" }} contentContainerStyle={{ padding: 16, alignItems: "center" }}>
          <View ref={card} collapsable={false} style={{ width: 340, backgroundColor: "#fff", borderRadius: 18, overflow: "hidden", borderWidth: 4, borderColor: GOLD }}>
            <View style={{ backgroundColor: MAROON, padding: 14, alignItems: "center" }}>
              <Image source={require("../assets/logo.png")} style={{ width: 64, height: 64, borderRadius: 14 }} />
              <Text style={{ color: GOLD, fontSize: 20, fontWeight: "900", marginTop: 6 }}>RC TRIVEDI COACHING CENTER</Text>
              <Text style={{ color: "#fff", fontWeight: "700", fontSize: 12 }}>By - अनुराग त्रिवेदी सर</Text>
            </View>
            <View style={{ backgroundColor: GOLD, paddingVertical: 6, alignItems: "center" }}>
              <Text style={{ color: MAROON, fontWeight: "900", fontSize: 16, letterSpacing: 2 }}>🏆 RESULT CARD 🏆</Text>
            </View>
            <View style={{ padding: 16, alignItems: "center" }}>
              <Text style={{ fontSize: 22, fontWeight: "900", color: "#111827", textAlign: "center" }}>{p.name}</Text>
              <Text style={{ color: "#6b7280", fontWeight: "700", marginTop: 2, textAlign: "center" }}>{p.test}</Text>
              <View style={{ flexDirection: "row", marginTop: 14, gap: 10 }}>
                <View style={box}><Text style={boxT}>अंक</Text><Text style={boxV}>{p.got}/{p.max}</Text></View>
                <View style={box}><Text style={boxT}>प्रतिशत</Text><Text style={boxV}>{p.pct}%</Text></View>
                {p.rank ? <View style={box}><Text style={boxT}>रैंक</Text><Text style={boxV}>{p.rank.rank}/{p.rank.of}</Text></View> : null}
              </View>
              <Text style={{ fontSize: 24, marginTop: 10 }}>{"⭐".repeat(stars)}</Text>
              <Text style={{ color: "#374151", marginTop: 6 }}>✅ सही {p.right}   ❌ गलत {p.wrong}   ⏭ छोड़े {p.skipped}</Text>
              <Text style={{ color: MAROON, fontWeight: "900", fontSize: 16, marginTop: 8 }}>{msg}</Text>
            </View>
            <View style={{ backgroundColor: "#1d4ed8", padding: 10, alignItems: "center" }}>
              <Text style={{ color: "#fff", fontWeight: "900", fontSize: 12 }}>नवोदय (JNVST) की तैयारी — मोबाइल पर</Text>
              <Text style={{ color: GOLD, fontWeight: "900", fontSize: 13, marginTop: 2 }}>📲 Play Store पर खोजें: RC Trivedi Coaching</Text>
              <Text style={{ color: "#fff", fontSize: 11, marginTop: 2 }}>📍 रघवपुर, बाराबंकी • 📞 9005167446</Text>
            </View>
          </View>
          <View style={{ width: 340, marginTop: 16 }}>
            <Btn title="📤 Share karein (WhatsApp)" color="#25a244" onPress={share} loading={busy} />
            <Pressable onPress={() => setOpen(false)} style={{ padding: 14, alignItems: "center" }}>
              <Text style={{ color: "#fff", fontWeight: "800" }}>✕ Band karein</Text>
            </Pressable>
          </View>
        </ScrollView>
      </Modal>
    </>
  );
}

const box = { flex: 1, backgroundColor: "#fef3c7", borderRadius: 12, paddingVertical: 8, alignItems: "center" as const, borderWidth: 1, borderColor: "#fcd34d" };
const boxT = { color: "#92400e", fontWeight: "800" as const, fontSize: 12 };
const boxV = { color: "#111827", fontWeight: "900" as const, fontSize: 20 };
