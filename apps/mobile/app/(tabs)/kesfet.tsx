import { useEffect, useState } from "react";
import { Pressable, Text } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { collection, getDocs, limit, orderBy, query, where } from "firebase/firestore";
import { Field, Screen, styles } from "../../src/components";
import { db } from "../../src/lib/firebase";
import { formatPrice, matchesListing, type Listing } from "../../../web/src/lib/catalog";

export default function Discover() {
  const { q } = useLocalSearchParams<{ q?: string }>();
  return <Results key={q ?? ""} initial={q ?? ""} />;
}

function Results({ initial }: { initial: string }) {
  const router = useRouter();
  const [term, setTerm] = useState(initial);
  const [rows, setRows] = useState<Listing[]>([]);
  const [state, setState] = useState(db ? "loading" : "offline");
  useEffect(() => {
    if (!db) return;
    let alive = true;
    getDocs(query(collection(db, "listings"), where("status", "==", "active"), orderBy("createdAt", "desc"), limit(100))).then((snap) => {
      if (alive) { setRows(snap.docs.map((row) => ({ ...row.data(), id: row.id }) as Listing)); setState("ready"); }
    }).catch(() => { if (alive) setState("offline"); });
    return () => { alive = false; };
  }, []);
  const filtered = rows.filter((row) => matchesListing(row, term));
  return <Screen><Text style={styles.title}>Palet ilanları</Text><Field label="İlanlarda ara" value={term} onChangeText={setTerm} />
    {state === "loading" && <Text style={styles.text}>İlanlar yükleniyor…</Text>}
    {state === "offline" && <Text style={styles.error}>İlan bağlantısı kullanılamıyor.</Text>}
    {state === "ready" && !filtered.length && <Text style={styles.text}>Son 100 aktif ilanda eşleşme bulunmadı.</Text>}
    {filtered.map((row) => <Pressable accessibilityRole="link" key={row.id} style={styles.panel} onPress={() => router.push({ pathname: "/ilan/[id]", params: { id: row.id } })}>
      <Text style={styles.heading}>{row.title}</Text><Text style={styles.text}>{[row.city, row.dimensions, row.demo ? "Örnek ilan" : ""].filter(Boolean).join(" · ")}</Text>
      <Text style={styles.price}>{row.pricePerUnit ? formatPrice(row.pricePerUnit) + " / adet" : "Teklif usulü"}</Text>
    </Pressable>)}
  </Screen>;
}
