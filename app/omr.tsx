import React, { useState } from "react";
import { ActivityIndicator, Dimensions, Text, View } from "react-native";
import { Stack } from "expo-router";
import Pdf from "react-native-pdf";
import ReactNativeBlobUtil from "react-native-blob-util";
import { Btn, notify } from "../components/ui";
import { C } from "../lib/theme";

export const OMR_URL = "https://rc-trivedi-coaching.web.app/omr-sheet.pdf";

// OMR sheet app ke andar hi khulti hai; "Download" se phone ke Downloads folder me save hoti hai.
export default function OmrSheet() {
  const [loaded, setLoaded] = useState(false);
  const [err, setErr] = useState(false);
  const [busy, setBusy] = useState(false);
  const { width } = Dimensions.get("window");

  const download = async () => {
    setBusy(true);
    try {
      const dir = ReactNativeBlobUtil.fs.dirs.LegacyDownloadDir ?? ReactNativeBlobUtil.fs.dirs.DownloadDir;
      await ReactNativeBlobUtil.config({
        addAndroidDownloads: {
          useDownloadManager: true, notification: true, mediaScannable: true, mime: "application/pdf",
          title: "RC Trivedi OMR Sheet", description: "OMR Sheet download ho rahi hai",
          path: `${dir}/RC_Trivedi_OMR_Sheet.pdf`,
        },
      }).fetch("GET", OMR_URL);
      notify("Download ho gaya ✓", "Phone ke Downloads folder me \"RC_Trivedi_OMR_Sheet.pdf\" dekhein. Print karke bharein.");
    } catch {
      notify("Download nahi hua", "Internet check karke dobara koshish karein.");
    } finally { setBusy(false); }
  };

  return (
    <View style={{ flex: 1, backgroundColor: "#e9edf3" }}>
      <Stack.Screen options={{ title: "OMR Sheet" }} />
      {err ? (
        <Text style={{ margin: 24, textAlign: "center", color: C.text }}>OMR sheet khul nahi payi. Internet check karein.</Text>
      ) : (
        <View style={{ flex: 1 }}>
          <Pdf source={{ uri: OMR_URL, cache: true }} style={{ flex: 1, width, backgroundColor: "#e9edf3" }}
            trustAllCerts={false} onLoadComplete={() => setLoaded(true)} onError={() => setErr(true)} />
          {!loaded ? (
            <View style={{ position: "absolute", top: 0, bottom: 0, left: 0, right: 0, alignItems: "center", justifyContent: "center" }}>
              <ActivityIndicator size="large" color={C.blue} />
              <Text style={{ marginTop: 10, color: C.sub }}>OMR sheet khul rahi hai…</Text>
            </View>
          ) : null}
        </View>
      )}
      <View style={{ padding: 12, backgroundColor: "#fff" }}>
        <Btn title="⬇️ Phone me Download karein" onPress={download} loading={busy} color={C.green} />
      </View>
    </View>
  );
}
