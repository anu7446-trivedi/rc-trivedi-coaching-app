import React from "react";
import { Linking, Text, View } from "react-native";
import { C, DISCLAIMER, OFFICIAL_SOURCES } from "../lib/theme";

// Private-app disclaimer plus links to the official government sources.
export function Disclaimer() {
  return (
    <View style={{ marginTop: 18, marginBottom: 6, paddingHorizontal: 4 }}>
      <Text style={{ color: C.sub, fontSize: 12, lineHeight: 18, textAlign: "center" }}>{DISCLAIMER}</Text>
      <Text style={{ color: C.sub, fontSize: 12, lineHeight: 18, textAlign: "center", marginTop: 8 }}>
        Pariksha ki aadhikarik (official) jaankari ke liye sarkari website dekhein:
      </Text>
      {OFFICIAL_SOURCES.map((o) => (
        <Text key={o.url} onPress={() => Linking.openURL(o.url)}
          style={{ color: C.blue, fontSize: 12, lineHeight: 20, textAlign: "center", textDecorationLine: "underline" }}>
          {o.label}: {o.url}
        </Text>
      ))}
    </View>
  );
}
