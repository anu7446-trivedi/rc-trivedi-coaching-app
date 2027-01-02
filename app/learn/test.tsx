import React, { useEffect, useRef, useState } from "react";
import { ActivityIndicator, Dimensions, Image, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { Paths } from "expo-file-system";
import Pdf from "react-native-pdf";
import { ref, writeToFile } from "@react-native-firebase/storage";
import ReactNativeBlobUtil from "react-native-blob-util";
import { ResultCardButton } from "../../components/ResultCard";
import { storage } from "../../lib/firebase";
import { Stack, useLocalSearchParams } from "expo-router";
import { usePreventScreenCapture } from "expo-screen-capture";
import { useAuth } from "../../lib/auth";
import { maybeAskForRating } from "../../lib/rate";
import { getItem, getLeaderboard, getMyResult, getTestKeyFull, Item, storagePathOf, Leaderboard, marksOf, rankOf, Result, score, submitResult } from "../../lib/db";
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
  const [paper, setPaper] = useState<string | null>(null); // OMR test: phone me aayi PDF
  const [paperErr, setPaperErr] = useState<string | null>(null);
  const [pct, setPct] = useState(0);
  const [view, setView] = useState<"paper" | "omr">("paper");
  const [started, setStarted] = useState(false);
  const [answers, setAnswers] = useState<(number | null)[]>([]);
  const [left, setLeft] = useState(0);
  const [busy, setBusy] = useState(false);
  const [ready, setReady] = useState(false);
  const submitted = useRef(false);

  const loadPaper = async (t: Item) => {
    try {
      const sp = storagePathOf(t.url);
      if (!sp) throw new Error("Paper nahi mila.");
      const dest = `${Paths.cache.uri.replace(/^file:\/\//, "").replace(/\/$/, "")}/paper_${iid}.pdf`;
      // Pehle khul chuka paper phone me rakha rehta hai — dobara download nahi hota.
      const have = await ReactNativeBlobUtil.fs.exists(dest).catch(() => false);
      if (!have) {
        const task = writeToFile(ref(storage, sp), dest);
        task.on("state_changed", (snap) => {
          if (snap.totalBytes > 0) setPct(Math.round((snap.bytesTransferred / snap.totalBytes) * 100));
        });
        await task;
      }
      setPaper(`file://${dest}`);
    } catch (e: any) { setPaperErr(e?.message ?? "Paper khul nahi paya"); }
  };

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
      if (t?.omr) loadPaper(t);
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
          {sc ? (() => {
            const mk = marksOf(sc.right, sc.total, test.marksPerQ ?? 1);
            return (
              <>
                <Text style={{ color: "#fff", fontSize: 18, fontWeight: "900" }}>Ank: {mk.got} / {mk.max}   •   {mk.pct}%</Text>
                <View style={{ width: "90%", height: 10, backgroundColor: "#ffffff33", borderRadius: 5, marginVertical: 8, overflow: "hidden" }}>
                  <View style={{ width: `${Math.min(100, mk.pct)}%`, height: 10, backgroundColor: mk.pct >= 75 ? "#22c55e" : mk.pct >= 50 ? C.gold : "#f87171" }} />
                </View>
                <Text style={{ color: "#fff" }}>✅ Sahi {sc.right}   ❌ Galat {sc.wrong}   ⏭ Chhoda {sc.skipped}</Text>
                <Text style={{ color: C.gold, marginTop: 4, fontWeight: "800" }}>{mk.pct >= 90 ? "🌟 Shandaar!" : mk.pct >= 75 ? "👏 Bahut badhiya!" : mk.pct >= 50 ? "👍 Achha hai, aur mehnat karein" : "💪 Abhyas jaari rakhein"}</Text>
              </>
            );
          })() : null}
          {lb && rankOf(lb, student.id) ? (
            <Text style={{ color: "#fff", fontSize: 18, fontWeight: "900", marginTop: 8 }}>
              🏆 Aapki Rank: {rankOf(lb, student.id)!.rank} / {rankOf(lb, student.id)!.of}
            </Text>
          ) : <Text style={{ color: "#c8d4e6", fontSize: 12, marginTop: 6 }}>Rank aa rahi hai…</Text>}
        </Card>
        {sc ? (() => {
          const mk = marksOf(sc.right, sc.total, test.marksPerQ ?? 1);
          return <ResultCardButton name={student.name} test={test.title} got={mk.got} max={mk.max} pct={mk.pct}
            right={sc.right} wrong={sc.wrong} skipped={sc.skipped} rank={lb ? rankOf(lb, student.id) : null} />;
        })() : null}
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
                  <Text style={{ fontWeight: "900", color: C.green }}>{(test.marksPerQ ?? 1) === 1 ? `${e.r}/${lb.total}` : `${marksOf(e.r, lb.total, test.marksPerQ).got} ank`} • {marksOf(e.r, lb.total).pct}%</Text>
                </View>
              );
            })}
          </Card>
        ) : null}
        {test.omr ? (
          <View style={{ marginBottom: 12 }}>
            <View style={s.omrHead}>
              <Text style={s.omrHeadT}>RC Trivedi Coaching Center</Text>
              <Text style={s.omrHeadS}>📋 OMR जाँच • {student.name}</Text>
            </View>
            <View style={{ flexDirection: "row", justifyContent: "center", flexWrap: "wrap", marginBottom: 4 }}>
              <Text style={s.legend}>🟢 सही</Text><Text style={s.legend}>🔴 गलत</Text><Text style={s.legend}>⭕ हरा घेरा = सही उत्तर</Text>
            </View>
            {questions.map((_, i) => {
              const mine = result.answers[i], right = key?.[i];
              return (
                <React.Fragment key={i}>
                  {i % 20 === 0 ? (
                    <Text style={s.omrSec}>
                      {questions.length === 80
                        ? ["खण्ड – I • मानसिक योग्यता", "खण्ड – II • पर्यावरण अध्ययन", "खण्ड – III • अंकगणित", "खण्ड – IV • भाषा"][i / 20]
                        : `प्रश्न ${i + 1} – ${Math.min(i + 20, questions.length)}`}
                    </Text>
                  ) : null}
                  <View style={[s.omrRow, { paddingVertical: 5 }]}>
                    <Text style={s.omrNo}>{i + 1}.</Text>
                    {[0, 1, 2, 3].map((j) => {
                      const isMine = mine === j, isRight = right === j;
                      const bg = isMine ? (isRight ? "#16a34a" : "#dc2626") : "#fff";
                      const border = isRight ? "#16a34a" : isMine ? "#dc2626" : "#d0217a";
                      return (
                        <View key={j} style={[s.bubble, { width: 34, height: 34, borderRadius: 17, backgroundColor: bg, borderColor: border, borderWidth: isRight && !isMine ? 3 : 2 }]}>
                          <Text style={[s.bubbleT, { color: isMine ? "#fff" : isRight ? "#16a34a" : "#d0217a" }]}>{String.fromCharCode(65 + j)}</Text>
                        </View>
                      );
                    })}
                    <Text style={{ marginLeft: "auto", fontSize: 16 }}>{mine == null ? "⏭" : mine === right ? "✅" : "❌"}</Text>
                  </View>
                </React.Fragment>
              );
            })}
            <Text style={{ textAlign: "center", color: "#9b1238", fontWeight: "900", marginTop: 6 }}>RC Trivedi Coaching Center • By Anurag Trivedi Sir</Text>
          </View>
        ) : null}
        {test.omr && paper ? (
          <View style={{ height: Dimensions.get("window").height * 0.7, borderRadius: 12, overflow: "hidden", marginBottom: 12 }}>
            <Pdf source={{ uri: paper }} style={{ flex: 1, backgroundColor: "#e9edf3" }} trustAllCerts={false} />
          </View>
        ) : null}
        {!test.omr && questions.map((q, i) => {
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
        {test.omr ? (
          <Card>
            <Text style={s.info}>📄 Upar paper dikhega, neeche "✏️ OMR" dabakar har prashn ka A/B/C/D gola bharein.</Text>
            <Text style={s.info}>🔁 Paper aur OMR ke beech kabhi bhi aa-ja sakte hain, ghadi chalti rahegi.</Text>
            {!paper && !paperErr ? <Text style={[s.info, { color: C.orange }]}>⏳ Paper khul raha hai… {pct > 0 ? `${pct}%` : ""}</Text> : null}
            {paperErr ? <Text style={[s.info, { color: C.red }]}>{paperErr}</Text> : null}
          </Card>
        ) : null}
        <Btn title="Test Shuru Karein" icon="play" disabled={!!test.omr && !paper}
          onPress={() => { setLeft((test.durationMin || 30) * 60); setStarted(true); setView("paper"); }} />
      </Screen>
    );
  }

  // ---- Taking test ----
  const mm = String(Math.floor(left / 60)).padStart(2, "0");
  const ss = String(left % 60).padStart(2, "0");
  const attempted = answers.filter((a) => a != null).length;
  if (test.omr) {
    return (
      <View style={{ flex: 1, backgroundColor: "#e9edf3" }}>
        <Stack.Screen options={{ title: `⏱ ${mm}:${ss}`, headerBackVisible: false, gestureEnabled: false }} />
        <View style={s.bar}>
          <Text style={s.barT}>Bhare: {attempted}/{questions.length}</Text>
          <Text style={[s.barT, left < 300 && { color: "#ffb4b4" }]}>⏱ {Math.floor(left / 3600) ? `${Math.floor(left / 3600)}:` : ""}{String(Math.floor((left % 3600) / 60)).padStart(2, "0")}:{ss}</Text>
        </View>
        <View style={s.tabs}>
          <Pressable style={[s.tab, view === "paper" && s.tabOn]} onPress={() => setView("paper")}><Text style={[s.tabT, view === "paper" && { color: "#fff" }]}>📄 Paper</Text></Pressable>
          <Pressable style={[s.tab, view === "omr" && s.tabOn]} onPress={() => setView("omr")}><Text style={[s.tabT, view === "omr" && { color: "#fff" }]}>✏️ OMR ({attempted}/{questions.length})</Text></Pressable>
        </View>
        <View style={{ flex: 1, display: view === "paper" ? "flex" : "none" }}>
          {paper ? <Pdf source={{ uri: paper }} style={{ flex: 1, backgroundColor: "#e9edf3" }} trustAllCerts={false} /> : <ActivityIndicator style={{ marginTop: 40 }} />}
        </View>
        <ScrollView style={{ flex: 1, display: view === "omr" ? "flex" : "none" }} contentContainerStyle={{ padding: 12, paddingBottom: 40 }}>
          <View style={s.omrHead}>
            <Text style={s.omrHeadT}>RC Trivedi Coaching Center</Text>
            <Text style={s.omrHeadS}>उत्तर पत्रिका / ANSWER SHEET • {student.name}</Text>
          </View>
          {questions.map((_, i) => (
            <React.Fragment key={i}>
            {i % 20 === 0 ? (
              <Text style={s.omrSec}>
                {questions.length === 80
                  ? ["खण्ड – I • मानसिक योग्यता", "खण्ड – II • पर्यावरण अध्ययन", "खण्ड – III • अंकगणित", "खण्ड – IV • भाषा"][i / 20]
                  : `प्रश्न ${i + 1} – ${Math.min(i + 20, questions.length)}`}
              </Text>
            ) : null}
            <View style={s.omrRow}>
              <Text style={s.omrNo}>{i + 1}.</Text>
              {[0, 1, 2, 3].map((j) => {
                const on = answers[i] === j;
                return (
                  <Pressable key={j} hitSlop={6} style={[s.bubble, on && s.bubbleOn]}
                    onPress={() => setAnswers((a) => a.map((v, k) => (k === i ? (v === j ? null : j) : v)))}>
                    <Text style={[s.bubbleT, on && { color: "#fff" }]}>{String.fromCharCode(65 + j)}</Text>
                  </Pressable>
                );
              })}
            </View>
            </React.Fragment>
          ))}
          <Btn title="Submit Paper" icon="checkmark-done" color={C.green} loading={busy}
            onPress={() => confirm("Paper submit karein?", `${attempted}/${questions.length} prashn bhare hain. Submit ke baad badal nahi sakte.`, doSubmit)} />
          <Text style={{ textAlign: "center", color: "#9b1238", fontWeight: "900", marginTop: 10 }}>RC Trivedi Coaching Center • By Anurag Trivedi Sir</Text>
        </ScrollView>
      </View>
    );
  }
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
  tabs: { flexDirection: "row", backgroundColor: "#fff" },
  tab: { flex: 1, paddingVertical: 10, alignItems: "center", borderBottomWidth: 3, borderBottomColor: "transparent" },
  tabOn: { backgroundColor: C.navy, borderBottomColor: C.gold },
  tabT: { fontWeight: "900", color: C.navy },
  omrRow: { flexDirection: "row", alignItems: "center", backgroundColor: "#fff", borderRadius: 10, paddingVertical: 8, paddingHorizontal: 10, marginBottom: 6 },
  omrNo: { width: 38, fontWeight: "900", color: C.navy },
  bubble: { width: 40, height: 40, borderRadius: 20, borderWidth: 2, borderColor: "#d0217a", alignItems: "center", justifyContent: "center", marginHorizontal: 8 },
  omrHead: { backgroundColor: "#9b1238", borderWidth: 2, borderColor: "#ffc93c", borderRadius: 12, padding: 12, marginBottom: 8, alignItems: "center" },
  omrHeadT: { color: "#ffc93c", fontWeight: "900", fontSize: 17 },
  omrHeadS: { color: "#fff", fontWeight: "700", marginTop: 2 },
  omrSec: { backgroundColor: "#fde4f0", color: "#d0217a", fontWeight: "900", textAlign: "center", borderRadius: 8, paddingVertical: 6, marginTop: 8, marginBottom: 6 },
  bubbleOn: { backgroundColor: "#111827", borderColor: "#111827" },
  bubbleT: { fontWeight: "900", color: "#d0217a" },
  legend: { backgroundColor: "#fff", borderRadius: 10, paddingHorizontal: 8, paddingVertical: 2, margin: 3, fontWeight: "800", color: C.text, fontSize: 12 },
  omrRes: { width: "19%", margin: "0.5%", borderRadius: 8, paddingVertical: 5, alignItems: "center" },
  qImg: { width: "100%", height: 200, borderRadius: 8, marginBottom: 10, backgroundColor: "#f8fafc" },
  oImg: { width: "100%", height: 90, marginTop: 6, borderRadius: 6, backgroundColor: "#fff" },
  sol: { backgroundColor: "#fff8e1", borderRadius: 10, padding: 10, marginTop: 4, borderLeftWidth: 4, borderLeftColor: C.gold },
  bar: { flexDirection: "row", justifyContent: "space-between", backgroundColor: C.blue, padding: 12 },
  barT: { color: "#fff", fontWeight: "900" },
});
