import React from "react";
import { Linking, Text, View } from "react-native";
import { Stack, useLocalSearchParams } from "expo-router";
import { deleteResult, fmtDate, getItem, getResultsForTest, getStudent, getTestKey, marksOf, score } from "../../lib/db";
import { useLoad } from "../../lib/useLoad";
import { Btn, Card, Empty, Loading, Screen, Sub, confirm } from "../../components/ui";
import { C } from "../../lib/theme";

export default function TestResults() {
  const { cid, iid } = useLocalSearchParams<{ cid: string; iid: string }>();
  const { data, loading, reload } = useLoad(async () => {
    const [test, key, results] = await Promise.all([getItem(cid, iid), getTestKey(cid, iid), getResultsForTest(iid)]);
    const rows = results
      .map((r) => ({ ...r, sc: score(r.answers, key ?? []) }))
      .sort((a, b) => b.sc.right - a.sc.right);
    // Har student ka mobile number — seedha Call / WhatsApp ke liye
    const ids = [...new Set(rows.map((r) => r.studentId))];
    const studs = await Promise.all(ids.map((id) => getStudent(id).catch(() => null)));
    const phones: Record<string, string> = {};
    studs.forEach((s) => { if (s) phones[s.id] = s.phone.replace("+91", ""); });
    return { test, rows, phones };
  }, [cid, iid]);
  if (!data) return <Loading />;
  const avg = data.rows.length ? (data.rows.reduce((t, r) => t + r.sc.right, 0) / data.rows.length).toFixed(1) : "–";
  return (
    <Screen onRefresh={reload} refreshing={loading}>
      <Stack.Screen options={{ title: data.test?.title ?? "Results" }} />
      <Card style={{ backgroundColor: C.navy }}>
        <Text style={{ color: "#c8d4e6" }}>{data.rows.length} students ne test diya</Text>
        <Text style={{ color: C.gold, fontSize: 24, fontWeight: "900" }}>Average: {avg} / {data.test?.questions?.length ?? 0}</Text>
      </Card>
      <Sub>Merit list (sabse zyada number upar). "Dobara" dabane se student fir se test de payega.</Sub>
      {data.rows.length === 0 ? <Empty text="Abhi kisi ne test nahi diya." /> : null}
      {data.rows.map((r, i) => (
        <View key={r.id} style={{ backgroundColor: "#fff", borderRadius: 12, padding: 12, marginBottom: 8 }}>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
          <Text style={{ fontWeight: "900", color: i < 3 ? C.orange : C.sub, width: 30 }}>#{i + 1}</Text>
          <View style={{ flex: 1 }}>
            <Text style={{ fontWeight: "800", color: C.text }}>{r.studentName}</Text>
            <Text style={{ color: C.sub, fontSize: 11 }}>✅{r.sc.right} ❌{r.sc.wrong} ⏭{r.sc.skipped} • {fmtDate(r.submittedAt)}</Text>
          </View>
          <Text style={{ fontWeight: "900", fontSize: 16, color: C.green, textAlign: "right" }}>{marksOf(r.sc.right, r.sc.total, data.test?.marksPerQ ?? 1).got}/{marksOf(r.sc.right, r.sc.total, data.test?.marksPerQ ?? 1).max}{"\n"}{marksOf(r.sc.right, r.sc.total).pct}%</Text>
          <Btn small outline color={C.red} title="Dobara" onPress={() => confirm("Dobara test dene dein?", `${r.studentName} ka result hat jayega.`, async () => { await deleteResult(r.id); reload(); })} />
        </View>
        {data.phones[r.studentId] ? (
          <View style={{ flexDirection: "row", gap: 8, marginTop: 8, marginLeft: 40, alignItems: "center" }}>
            <Text style={{ color: C.sub, fontSize: 12, flex: 1 }}>📞 {data.phones[r.studentId]}</Text>
            <Btn small title="Call" icon="call" color={C.green} onPress={() => Linking.openURL(`tel:${data.phones[r.studentId]}`)} />
            <Btn small title="WhatsApp" icon="logo-whatsapp" color="#25D366" onPress={() => Linking.openURL(`https://wa.me/91${data.phones[r.studentId]}`)} />
          </View>
        ) : null}
        </View>
      ))}
    </Screen>
  );
}
