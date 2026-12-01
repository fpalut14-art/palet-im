import { useEffect, useState } from "react";
import { Text, View } from "react-native";
import { useRouter } from "expo-router";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { Button, Field, Screen, styles } from "../../src/components";
import { localEmulator } from "../../src/lib/firebase";

const onboarding = ["Türkiye genelinde palet al ve sat.", "Güvenilir firmalarla ticaret yap.", "Tekliflerini, siparişlerini ve işini yönet."];

export default function Home() {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [step, setStep] = useState<number>();
  useEffect(() => {
    let active = true;
    AsyncStorage.getItem("paletcim-onboarding").then((value) => { if (active && value !== "complete") setStep(0); }).catch(() => {});
    return () => { active = false; };
  }, []);
  function finish() {
    setStep(undefined);
    void AsyncStorage.setItem("paletcim-onboarding", "complete").catch(() => {});
  }
  if (step !== undefined) return <Screen>
    <Text style={styles.heading}>PALETÇİM</Text><Text style={styles.text}>{step + 1} / {onboarding.length}</Text>
    <Text style={styles.title}>{onboarding[step]}</Text>
    <Button label={step === onboarding.length - 1 ? "Başla" : "Devam et"} onPress={() => step === onboarding.length - 1 ? finish() : setStep(step + 1)} />
    <Button label="Atla" onPress={finish} outline />
  </Screen>;
  return <Screen>
    {localEmulator && <Text style={styles.text}>Yerel demo · Örnek veriler</Text>}
    <Text style={styles.title}>Palet ticaretinin dijital merkezi.</Text>
    <Text style={styles.text}>Palet ilanlarını keşfedin ve tedarikçilerle iletişime geçin.</Text>
    <Field label="Palet türü, ölçü veya şehir" value={query} onChangeText={setQuery} placeholder="80×120, EPAL, Gebze" />
    <Button label="İlan ara" onPress={() => router.push({ pathname: "/kesfet", params: { q: query } })} />
    <View style={styles.panel}><Text style={styles.heading}>Kategoriler</Text>
      {["Sıfır ahşap palet", "İkinci el ahşap palet", "EPAL", "Nakliye"].map((category) =>
        <Button key={category} outline label={category} onPress={() => router.push({ pathname: "/kesfet", params: { q: category } })} />)}
    </View>
  </Screen>;
}
