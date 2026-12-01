import { useEffect, useState } from "react";
import { Text } from "react-native";
import { Stack, useLocalSearchParams, useRouter } from "expo-router";
import { doc, getDoc } from "firebase/firestore";
import { Button, Field, Screen, styles } from "../../src/components";
import { db, invoke, useAccount } from "../../src/lib/firebase";
import { formatPrice, type Listing } from "../../../web/src/lib/catalog";

export default function Detail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { user, paid } = useAccount();
  const [item, setItem] = useState<Listing>();
  const [state, setState] = useState(db ? "loading" : "error");
  const [body, setBody] = useState("");
  const [error, setError] = useState("");
  const [sending, setSending] = useState(false);
  useEffect(() => {
    if (!db || !id || !/^[A-Za-z0-9_-]{1,150}$/.test(id)) return;
    let alive = true;
    getDoc(doc(db, "listings", id)).then((snap) => {
      if (!alive) return;
      if (snap.exists() && snap.get("status") === "active") {
        setItem({ ...snap.data(), id: snap.id } as Listing);
        setState("ready");
      } else setState("error");
    }).catch(() => { if (alive) setState("error"); });
    return () => { alive = false; };
  }, [id]);
  async function send() {
    if (!body.trim() || sending) return;
    setSending(true);
    try {
      const result = await invoke<{ conversationId: string }>("startListingConversation", { listingId: id, body });
      setBody("");
      router.push({ pathname: "/mesajlar", params: { sohbet: result.conversationId } });
    } catch { setError("Mesaj gönderilemedi."); }
    finally { setSending(false); }
  }
  return <><Stack.Screen options={{ headerShown: true, title: "İlan", headerTintColor: "#F8FAFC", headerStyle: { backgroundColor: "#17221C" } }} />
    <Screen>{state === "loading" && <Text style={styles.text}>İlan yükleniyor…</Text>}
      {state === "error" && <Text style={styles.error}>Aktif ilan alınamadı.</Text>}
      {item && <><Text style={styles.title}>{item.title}</Text>{item.demo && <Text style={styles.text}>Örnek ilan</Text>}
        <Text style={styles.price}>{item.pricePerUnit ? formatPrice(item.pricePerUnit) + " / adet" : "Teklif usulü"}</Text>
        <Text style={styles.text}>{[item.city, item.district, item.dimensions, item.condition].filter(Boolean).join(" · ")}</Text>
        <Text style={styles.text}>{item.description}</Text>
        {!user && <Button label="Mesaj için giriş yap" onPress={() => router.navigate("/hesabim")} />}
        {user && !paid && <Text style={styles.text}>Mesajlaşma için doğrulanmış ve aktif üyelik gerekir.</Text>}
        {paid && Boolean(item.ownerUid ?? item.sellerUid) && (item.ownerUid ?? item.sellerUid) !== user?.uid && <>
          <Field label="Satıcıya mesaj" value={body} onChangeText={setBody} maxLength={5000} multiline />
          <Button label={sending ? "Gönderiliyor…" : "Mesaj gönder"} onPress={() => void send()} disabled={sending || !body.trim()} />
        </>}{error && <Text style={styles.error}>{error}</Text>}
      </>}
    </Screen></>;
}
