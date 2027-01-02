import React, { useState } from "react";
import { Image, Pressable, Text, View } from "react-native";
import * as ImagePicker from "expo-image-picker";
import { answerDoubt, deleteDoubt, Doubt, fmtDate, getAllDoubts, uploadImage } from "../../lib/db";
import { useLoad } from "../../lib/useLoad";
import { Badge, Btn, Card, Chip, Empty, Input, Loading, Screen, confirm, notify } from "../../components/ui";
import { C } from "../../lib/theme";

function Answer({ d, onDone }: { d: Doubt; onDone: () => void }) {
  const [text, setText] = useState(d.answer ?? "");
  const [img, setImg] = useState(d.answerImg ?? "");
  const [busy, setBusy] = useState(false);
  const pick = async () => {
    const r = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ["images"], quality: 0.7, allowsEditing: true });
    if (r.canceled || !r.assets?.[0]) return;
    setBusy(true);
    try { setImg(await uploadImage(r.assets[0].uri, "doubts")); } catch (e: any) { notify("Upload nahi hua", e?.message); } finally { setBusy(false); }
  };
  return (
    <View style={{ marginTop: 8 }}>
      <Input value={text} onChangeText={setText} multiline placeholder="Jawab likhein…" style={{ minHeight: 70 }} />
      {img ? (
        <Pressable onPress={() => setImg("")}>
          <Image source={{ uri: img }} style={{ width: "100%", height: 160, borderRadius: 8, backgroundColor: "#f1f5f9" }} resizeMode="contain" />
          <Text style={{ color: C.red, fontSize: 12, marginBottom: 6 }}>✕ hatane ke liye photo dabayein</Text>
        </Pressable>
      ) : <Btn small outline icon="image-outline" title="Jawab ki photo (optional)" loading={busy} onPress={pick} />}
      <Btn title={d.status === "answered" ? "Jawab badlein" : "Jawab Bhejein"} icon="send" color={C.green} loading={busy} onPress={async () => {
        if (!text.trim() && !img) return notify("Jawab likhein ya photo lagayein");
        setBusy(true);
        try { await answerDoubt(d.id, text.trim(), img); notify("Jawab bhej diya ✓", "Student ke phone par notification jayegi."); onDone(); }
        catch (e: any) { notify("Error", e?.message); } finally { setBusy(false); }
      }} />
    </View>
  );
}

export default function AdminDoubts() {
  const { data, loading, reload } = useLoad(getAllDoubts);
  const [f, setF] = useState<"open" | "answered">("open");
  const [openId, setOpenId] = useState<string | null>(null);
  if (!data) return <Loading />;
  const list = data.filter((d) => d.status === f);
  const pending = data.filter((d) => d.status === "open").length;
  return (
    <Screen onRefresh={reload} refreshing={loading}>
      <View style={{ flexDirection: "row" }}>
        <Chip label={`⏳ Baaki (${pending})`} active={f === "open"} onPress={() => setF("open")} />
        <Chip label="✓ Jawab diye" active={f === "answered"} onPress={() => setF("answered")} />
      </View>
      {list.length === 0 ? <Empty text={f === "open" ? "Koi naya sawaal nahi 🎉" : "Abhi koi jawab nahi diya."} /> : null}
      {list.map((d) => (
        <Card key={d.id}>
          <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
            <Text style={{ fontWeight: "900", color: C.text }}>{d.name}</Text>
            <Badge label={d.subject || "Doubt"} color={C.blue} />
          </View>
          <Text style={{ color: C.sub, fontSize: 11, marginBottom: 4 }}>{fmtDate(d.createdAt)}</Text>
          <Text style={{ color: C.text }}>{d.text}</Text>
          {d.img ? <Image source={{ uri: d.img }} style={{ width: "100%", height: 220, borderRadius: 8, marginTop: 6, backgroundColor: "#f1f5f9" }} resizeMode="contain" /> : null}
          {d.status === "answered" && openId !== d.id ? (
            <Text style={{ marginTop: 8, color: C.green }}>👨‍🏫 {d.answer || "(photo)"}</Text>
          ) : null}
          {openId === d.id || d.status === "open" ? (
            <Answer d={d} onDone={() => { setOpenId(null); reload(); }} />
          ) : (
            <View style={{ flexDirection: "row", gap: 8, marginTop: 6 }}>
              <View style={{ flex: 1 }}><Btn small outline title="Jawab badlein" onPress={() => setOpenId(d.id)} /></View>
              <View style={{ flex: 1 }}><Btn small outline color={C.red} title="Delete" onPress={() => confirm("Ye sawaal hatayein?", d.text.slice(0, 60), async () => { await deleteDoubt(d.id); reload(); })} /></View>
            </View>
          )}
        </Card>
      ))}
    </Screen>
  );
}
