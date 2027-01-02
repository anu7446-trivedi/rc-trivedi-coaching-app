import React, { useState } from "react";
import { Image, Pressable, Text, View } from "react-native";
import * as ImagePicker from "expo-image-picker";
import { useAuth } from "../../lib/auth";
import { askDoubt, fmtDate, getMyDoubts, uploadDoubtPhoto } from "../../lib/db";
import { useLoad } from "../../lib/useLoad";
import { Badge, Btn, Card, Chip, Empty, Input, Label, Loading, Screen, Sub, notify } from "../../components/ui";
import { C } from "../../lib/theme";

const SUBJECTS = ["Ganit", "Reasoning", "Hindi", "EVS", "English", "Anya"];

export default function Doubts() {
  const { student } = useAuth();
  const { data, loading, reload } = useLoad(() => getMyDoubts(student!.id), [student?.id]);
  const [text, setText] = useState("");
  const [subject, setSubject] = useState("Ganit");
  const [img, setImg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  if (!data) return <Loading />;

  const pick = async (camera: boolean) => {
    const opts = { mediaTypes: ["images"] as ImagePicker.MediaType[], quality: 0.6, allowsEditing: true };
    if (camera) {
      const perm = await ImagePicker.requestCameraPermissionsAsync();
      if (!perm.granted) return notify("Camera ki anumati nahi mili", "Gallery se photo chunein.");
    }
    const r = camera ? await ImagePicker.launchCameraAsync(opts) : await ImagePicker.launchImageLibraryAsync(opts);
    if (!r.canceled && r.assets?.[0]) setImg(r.assets[0].uri);
  };

  const send = async () => {
    if (!text.trim() && !img) return notify("Sawaal likhein ya photo lagayein");
    setBusy(true);
    try {
      const url = img ? await uploadDoubtPhoto(student!.id, img) : "";
      await askDoubt({ uid: student!.id, name: student!.name, text: text.trim() || "(photo dekhein)", img: url, subject });
      setText(""); setImg(null); reload();
      notify("Sawaal bhej diya ✓", "Jawab aane par aapke phone par notification aayegi.");
    } catch (e: any) { notify("Bhej nahi paye", e?.message); }
    finally { setBusy(false); }
  };

  return (
    <Screen onRefresh={reload} refreshing={loading}>
      <Card>
        <Label>❓ Apna sawaal (doubt) poochhein</Label>
        <Sub>Kitab ya test ke sawaal ki photo kheench kar bhejein. Jawab aamtaur par 24 ghante me milega.</Sub>
        <View style={{ flexDirection: "row", flexWrap: "wrap" }}>
          {SUBJECTS.map((x) => <Chip key={x} label={x} active={subject === x} onPress={() => setSubject(x)} />)}
        </View>
        <Input value={text} onChangeText={setText} multiline placeholder="Apna sawaal likhein…" style={{ minHeight: 80 }} />
        {img ? (
          <View style={{ marginBottom: 10 }}>
            <Image source={{ uri: img }} style={{ width: "100%", height: 200, borderRadius: 10, backgroundColor: "#f1f5f9" }} resizeMode="contain" />
            <Pressable onPress={() => setImg(null)}><Text style={{ color: C.red, fontWeight: "800", marginTop: 4 }}>✕ Photo hatayein</Text></Pressable>
          </View>
        ) : (
          <View style={{ flexDirection: "row", gap: 8 }}>
            <View style={{ flex: 1 }}><Btn small outline icon="camera-outline" title="Photo kheenchein" onPress={() => pick(true)} /></View>
            <View style={{ flex: 1 }}><Btn small outline icon="image-outline" title="Gallery se" onPress={() => pick(false)} /></View>
          </View>
        )}
        <Btn title="Sawaal Bhejein" icon="send" color={C.green} loading={busy} onPress={send} />
      </Card>

      <Text style={{ fontWeight: "900", fontSize: 16, color: C.navy, marginVertical: 8 }}>Mere sawaal</Text>
      {data.length === 0 ? <Empty text="Abhi koi sawaal nahi poochha." /> : null}
      {data.map((d) => (
        <Card key={d.id}>
          <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 4 }}>
            <Text style={{ color: C.sub, fontSize: 12 }}>{d.subject ? `${d.subject} • ` : ""}{fmtDate(d.createdAt)}</Text>
            <Badge label={d.status === "answered" ? "Jawab aa gaya ✓" : "Intezaar…"} color={d.status === "answered" ? C.green : C.orange} />
          </View>
          <Text style={{ color: C.text, fontWeight: "700" }}>{d.text}</Text>
          {d.img ? <Image source={{ uri: d.img }} style={{ width: "100%", height: 180, borderRadius: 8, marginTop: 6, backgroundColor: "#f1f5f9" }} resizeMode="contain" /> : null}
          {d.status === "answered" ? (
            <View style={{ backgroundColor: "#e3f6ea", borderRadius: 10, padding: 10, marginTop: 8, borderLeftWidth: 4, borderLeftColor: C.green }}>
              <Text style={{ fontWeight: "900", color: C.green, marginBottom: 2 }}>👨‍🏫 Jawab</Text>
              {d.answer ? <Text style={{ color: C.text, lineHeight: 20 }}>{d.answer}</Text> : null}
              {d.answerImg ? <Image source={{ uri: d.answerImg }} style={{ width: "100%", height: 200, borderRadius: 8, marginTop: 6 }} resizeMode="contain" /> : null}
            </View>
          ) : null}
        </Card>
      ))}
    </Screen>
  );
}
