import React, { useEffect, useRef, useState } from "react";
import { Image, Pressable, StyleSheet, Text, View } from "react-native";
import { Stack, useLocalSearchParams } from "expo-router";
import { usePreventScreenCapture } from "expo-screen-capture";
import { useAuth } from "../../lib/auth";
import { maybeAskForRating } from "../../lib/rate";
import { getItem, getLeaderboard, getMyResult, getTestKeyFull, Item, Leaderboard, rankOf, Result, score, submitResult } from "../../lib/db";
import { Btn, Card, Loading, Screen, confirm, notify } from "../../components/ui";
import { C } from "../../lib/theme";

export default function TakeTest() {
  const { cid, iid } = useLocalSearchParams<{ cid: string; iid: string }>();
  usePreventScreenCapture();
  const { student } = useAuth();
  const [test, setTest] = useState<Item | null>(null);
  const [result, setResult] = useState<Result | null>(null);
  const [key, setKey] = useState<number[] | null>(null);
  const [sols, setSols] = useState<string[]>([]);
  const [lb, setLb] = useState<Leaderboard | null>(null);
  const [started, setStarted] = useState(false);
  const [answers, setAnswers] = useState<(number | null)[]>([]);
  const [left, setLeft] = useState(0);
  const [busy, setBusy] = useState(false);
  const [ready, setReady] = useState(false);
  const submitted = useRef(false);

  const loadResult = async () => {
    if (!student) return;
    const r = await getMyResult(iid, student.id);
    setResult(r);
    if (r) {
      const k = await getTestKeyFull(cid, iid); setKey(k?.answers ?? null); setSols(k?.sols ?? []);
      // Rank server par banti hai — abhi submit kiya ho to 2-3 second lag sakte hain.
      const me = student.id;
      for (let i = 0; i < 4; i++) {
        const l = await getLeaderboard(iid);
        if (l && l.entries.some((e) => e.u === me)) { setLb(l); break; }
        await new Promise((res) => setTimeout(res, 2500));
      }
    }
  };

  useEffect(() => {
    (async () => {
      const t = await getItem(cid, iid).catch(() => null);
      setTest(t);
      if (t) setAnswers((t.questions ?? []).map(() => null));
      await loadResult();
      setReady(true);
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cid, iid]);

  useEffect(() => {
    if (!started) return;
    const timer = setInterval(() => setLeft((l) => Math.max(0, l - 1)), 1000);
    return () => clearInterval(timer);
  }, [started]);

  useEffect(() => {
    if (started && left === 0 && !submitted.current) doSubmit();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [left, started]);

  const doSubmit = async () => {
    if (!test || submitted.current) return;
    submitted.current = true;
    setBusy(true);
    try {
      await submitResult({ courseId: cid, itemId: iid, testTitle: test.title, studentId: student!.id, studentName: student!.name, answers });
      setStarted(false);
      await loadResult();
      maybeAskForRating();
    } catch (e: any) {
      submitted.current = false;
      notify("Submit nahi hua", e?.message);
    } finally {
      setBusy(false);
    }
  };

  if (!ready) return <Loading />;
  if (!test || !test.questions) return <Screen><Text>🔒 Test nahi mila (course khareedein).</Text></Screen>;
  if (!student) return <Screen><Text>Test dene ke liye login karein.</Text></Screen>;
  const questions = test.questions;

  // ---- Result view ----
  if (result) {
    const sc = key ? score(result.answers, key) : null;
    return (
      <Screen>
        <Stack.Screen options={{ title: test.title }} />
        <Card style={{ backgroundColor: C.navy, alignItems: "center" }}>
          <Text style={{ color: "#c8d4e6" }}>Aapka Score</Text>
          <Text style={{ color: C.gold, fontSize: 44, fontWeight: "900" }}>{sc ? `${sc.right}/${sc.total}` : "—"}</Text>
          {sc ? <Text style={{ color: "#fff" }}>✅ Sahi {sc.right}   ❌ Galat {sc.wrong}   ⏭ Chhoda {sc.skipped}</Text> : null}
          {lb && rankOf(lb, student.id) ? (
            <Text style={{ color: "#fff", fontSize: 18, fontWeight: "900", marginTop: 8 }}>
              🏆 Aapki Rank: {rankOf(lb, student.id)!.rank} / {rankOf(lb, student.id)!.of}
            </Text>
          ) : <Text style={{ color: "#c8d4e6", fontSize: 12, marginTop: 6 }}>Rank aa rahi hai…</Text>}
        </Card>
        {lb && lb.entries.length > 1 ? (
          <Card>
            <Text style={{ fontWeight: "900", fontSize: 16, color: C.navy, marginBottom: 6 }}>🥇 Toppers</Text>
            {lb.entries.slice(0, 10).map((e) => {
              const rk = lb.entries.filter((x) => x.r > e.r).length + 1;
              const me = e.u === student.id;
              return (
                <View key={e.u} style={[s.lbRow, me && { backgroundColor: "#fff3cd" }]}>
                  <Text style={s.lbRk}>{rk === 1 ? "🥇" : rk === 2 ? "🥈" : rk === 3 ? "🥉" : `#${rk}`}</Text>
                  <Text style={{ flex: 1, color: C.text, fontWeight: me ? "900" : "600" }}>{me ? "Aap" : e.n}</Text>
                  <Text style={{ fontWeight: "900", color: C.green }}>{e.r}/{lb.total}</Text>
                </View>
              );
            })}
          </Card>
        ) : null}
        {questions.map((q, i) => {
          const mine = result.answers[i];
          const right = key?.[i];
          return (
            <Card key={i}>
              <Text style={s.q}>Q{i + 1}. {q.q}</Text>
              {q.img ? <Image source={{ uri: q.img }} style={s.qImg} resizeMode="contain" /> : null}
              {q.options.map((o, j) => {
                const isRight = j === right, isMine = j === mine;
                return (
                  <View key={j} style={[s.opt, isRight && s.optRight, isMine && !isRight && s.optWrong]}>
                    <Text style={s.optT}>{String.fromCharCode(65 + j)}. {o} {isRight ? "✅" : isMine ? "❌" : ""}</Text>
                    {q.optImgs?.[j] ? <Image source={{ uri: q.optImgs[j] }} style={s.oImg} resizeMode="contain" /> : null}
                  </View>
                );
              })}
              {mine == null ? <Text style={{ color: C.sub, fontSize: 12 }}>⏭ Aapne ye prashn chhoda</Text> : null}
              {sols[i] ? (
                <View style={s.sol}>
                  <Text style={{ fontWeight: "900", color: C.navy, marginBottom: 2 }}>💡 Hal / Vyakhya</Text>
                  <Text style={{ color: C.text, lineHeight: 20 }}>{sols[i]}</Text>
                </View>
              ) : null}
            </Card>
          );
        })}
      </Screen>
    );
  }

  // ---- Instructions ----
  if (!started) {
    return (
      <Screen>
        <Stack.Screen options={{ title: test.title }} />
        <Card>
          <Text style={s.title}>{test.title}</Text>
          <Text style={s.info}>📝 Kul prashn: {questions.length}</Text>
          <Text style={s.info}>⏱ Samay: {test.durationMin || 30} minute</Text>
          <Text style={s.info}>⚠️ Test sirf ek baar diya ja sakta hai.</Text>
          <Text style={s.info}>⚠️ Time khatam hone par apne aap submit hoga.</Text>
        </Card>
        <Btn title="Test Shuru Karein" icon="play" onPress={() => { setLeft((test.durationMin || 30) * 60); setStarted(true); }} />
      </Screen>
    );
  }

  // ---- Taking test ----
  const mm = String(Math.floor(left / 60)).padStart(2, "0");
  const ss = String(left % 60).padStart(2, "0");
  const attempted = answers.filter((a) => a != null).length;
  return (
    <View style={{ flex: 1 }}>
      <Stack.Screen options={{ title: `⏱ ${mm}:${ss}`, headerBackVisible: false, gestureEnabled: false }} />
      <View style={s.bar}>
        <Text style={s.barT}>Attempted: {attempted}/{questions.length}</Text>
        <Text style={[s.barT, left < 60 && { color: "#ffb4b4" }]}>⏱ {mm}:{ss}</Text>
      </View>
      <Screen>
        {questions.map((q, i) => (
          <Card key={i}>
            <Text style={s.q}>Q{i + 1}. {q.q}</Text>
            {q.img ? <Image source={{ uri: q.img }} style={s.qImg} resizeMode="contain" /> : null}
            {q.options.map((o, j) => (
              <Pressable
                key={j}
                style={[s.opt, answers[i] === j && s.optSel]}
                onPress={() => setAnswers((a) => a.map((v, k) => (k === i ? (v === j ? null : j) : v)))}
              >
                <Text style={[s.optT, answers[i] === j && { color: "#fff" }]}>{String.fromCharCode(65 + j)}. {o}</Text>
                {q.optImgs?.[j] ? <Image source={{ uri: q.optImgs[j] }} style={s.oImg} resizeMode="contain" /> : null}
              </Pressable>
            ))}
          </Card>
        ))}
        <Btn
          title="Submit Test"
          icon="checkmark-done"
          color={C.green}
          loading={busy}
          onPress={() => confirm("Submit karein?", `${attempted}/${questions.length} prashn attempt kiye hain.`, doSubmit)}
        />
      </Screen>
    </View>
  );
}

const s = StyleSheet.create({
  title: { fontSize: 20, fontWeight: "900", color: C.navy, marginBottom: 10 },
  info: { fontSize: 15, color: C.text, marginBottom: 6 },
  q: { fontWeight: "800", fontSize: 15, color: C.text, marginBottom: 10, lineHeight: 22 },
  opt: { borderWidth: 1.5, borderColor: C.border, borderRadius: 10, padding: 12, marginBottom: 8 },
  optSel: { backgroundColor: C.blue, borderColor: C.blue },
  optRight: { backgroundColor: "#e3f6ea", borderColor: C.green },
  optWrong: { backgroundColor: "#fdecea", borderColor: C.red },
  optT: { color: C.text, fontSize: 14 },
  lbRow: { flexDirection: "row", alignItems: "center", paddingVertical: 8, paddingHorizontal: 6, borderRadius: 8 },
  lbRk: { width: 40, fontWeight: "900", fontSize: 15, color: C.navy },
  qImg: { width: "100%", height: 200, borderRadius: 8, marginBottom: 10, backgroundColor: "#f8fafc" },
  oImg: { width: "100%", height: 90, marginTop: 6, borderRadius: 6, backgroundColor: "#fff" },
  sol: { backgroundColor: "#fff8e1", borderRadius: 10, padding: 10, marginTop: 4, borderLeftWidth: 4, borderLeftColor: C.gold },
  bar: { flexDirection: "row", justifyContent: "space-between", backgroundColor: C.blue, padding: 12 },
  barT: { color: "#fff", fontWeight: "900" },
});
