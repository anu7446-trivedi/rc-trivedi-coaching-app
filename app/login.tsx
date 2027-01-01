import React, { useEffect, useRef, useState } from "react";
import { Image, Pressable, Text, View } from "react-native";
import { router } from "expo-router";
import { authErrorHi, useAuth } from "../lib/auth";
import { Btn, Card, H, Input, Screen, Sub, notify } from "../components/ui";
import { C } from "../lib/theme";

export default function Login({ welcome = false }: { welcome?: boolean }) {
  const { sendOtp, confirmOtp, loginAdmin, user, isAdmin, student } = useAuth();
  const [mode, setMode] = useState<"student" | "admin">("student");
  const taps = useRef(0);
  const tapTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [mobile, setMobile] = useState("");
  const [otp, setOtp] = useState("");
  const [sent, setSent] = useState(false);
  const [wait, setWait] = useState(0);
  const [email, setEmail] = useState("");
  const [pw, setPw] = useState("");
  const [busy, setBusy] = useState(false);

  // Login hote hi (Android kabhi OTP apne aap padh leta hai) aage badho
  useEffect(() => {
    if (!user) return;
    if (isAdmin) router.replace("/admin");
    else if (student) router.replace("/student");
    else router.replace("/register");
  }, [user, isAdmin, student]);

  useEffect(() => {
    if (wait <= 0) return;
    const t = setTimeout(() => setWait(wait - 1), 1000);
    return () => clearTimeout(t);
  }, [wait]);

  const send = async () => {
    const m = mobile.replace(/\D/g, "").slice(-10);
    if (m.length !== 10) return notify("10 digit mobile number daalein");
    setBusy(true);
    try { await sendOtp(m); setSent(true); setWait(30); notify("OTP bhej diya ✓", `+91 ${m} par SMS aayega.`); }
    catch (e) { notify("OTP nahi gaya", authErrorHi(e)); }
    finally { setBusy(false); }
  };
  const verify = async () => {
    if (otp.length < 6) return notify("6 ank ka OTP daalein");
    setBusy(true);
    try { await confirmOtp(otp); }
    catch (e) { notify("Login nahi hua", authErrorHi(e)); }
    finally { setBusy(false); }
  };
  const admin = async () => {
    if (!email || !pw) return notify("Email aur password bharein");
    setBusy(true);
    try { await loginAdmin(email, pw); }
    catch (e) { notify("Login nahi hua", authErrorHi(e)); }
    finally { setBusy(false); }
  };

  return (
    <Screen>
      {welcome && (
        <View style={{ alignItems: "center", marginTop: 8, marginBottom: 14 }}>
          <Image source={require("../assets/logo.png")} style={{ width: 96, height: 96, borderRadius: 20 }} />
          <Text style={{ fontSize: 20, fontWeight: "900", color: C.navy, marginTop: 10, textAlign: "center" }}>RC Trivedi Coaching Center</Text>
          <Text style={{ color: C.sub, fontWeight: "700", marginTop: 2 }}>By Anurag Trivedi Sir</Text>
          <Text style={{ color: C.green, fontWeight: "800", marginTop: 8, textAlign: "center" }}>🎁 Login karte hi FREE course aur test dekhein</Text>
        </View>
      )}
      {/* Admin login chhupa hai: "Login" shabd par lagatar 7 baar dabane se khulta hai (sirf owner ko pata). */}
      <Pressable onPress={() => {
        taps.current += 1;
        if (tapTimer.current) clearTimeout(tapTimer.current);
        tapTimer.current = setTimeout(() => { taps.current = 0; }, 2500);
        if (taps.current >= 7) { taps.current = 0; setMode(mode === "admin" ? "student" : "admin"); }
      }}>
        <H>{mode === "admin" ? "Admin Login" : "Login"}</H>
      </Pressable>
      <Sub>{mode === "admin" ? "Sirf coaching owner ke liye." : "Apne mobile number par aaye OTP se login karein. Naye student ka account apne aap ban jayega."}</Sub>
      {mode === "student" ? (
        <Card>
          <Input label="Mobile Number" keyboardType="phone-pad" maxLength={10} value={mobile}
            onChangeText={(v) => { setMobile(v); setSent(false); setOtp(""); }} placeholder="10 digit mobile" />
          {!sent ? (
            <Btn title="OTP Bhejein" icon="send" onPress={send} loading={busy} />
          ) : (
            <>
              <Input label="OTP (6 ank)" keyboardType="number-pad" maxLength={6} value={otp} onChangeText={setOtp} placeholder="● ● ● ● ● ●" />
              <Btn title="Verify & Login" icon="checkmark-circle" onPress={verify} loading={busy} color={C.green} />
              <Btn title={wait > 0 ? `Dobara OTP (${wait}s)` : "Dobara OTP bhejein"} outline small disabled={wait > 0 || busy} onPress={send} />
            </>
          )}
        </Card>
      ) : (
        <Card>
          <Input label="Admin Email" keyboardType="email-address" autoCapitalize="none" value={email} onChangeText={setEmail} />
          <Input label="Password" secureTextEntry value={pw} onChangeText={setPw} />
          <Btn title="Admin LOGIN" onPress={admin} loading={busy} color={C.maroon} />
        </Card>
      )}
      <Text style={{ color: C.sub, fontSize: 11, textAlign: "center", marginTop: 8 }}>
        Login karke aap hamari Privacy Policy se sahmat hain.
      </Text>
    </Screen>
  );
}
