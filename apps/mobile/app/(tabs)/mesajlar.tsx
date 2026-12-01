import { useEffect, useState } from "react";
import { Text, View } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { collection, limit, onSnapshot, orderBy, query, where } from "firebase/firestore";
import { Button, Field, Screen, styles } from "../../src/components";
import { db, invoke, useAccount } from "../../src/lib/firebase";

type Thread = { id: string; listingId: string };
type Message = { id: string; body: string; senderUid: string };

export default function Inbox() {
  const { user, paid, checking } = useAccount();
  const { sohbet } = useLocalSearchParams<{ sohbet?: string }>();
  const router = useRouter();
  if (checking) return <Screen><Text style={styles.text}>Oturum kontrol ediliyor…</Text></Screen>;
  if (!user) return <Screen><Text style={styles.title}>Mesajlar</Text><Button label="Giriş yap" onPress={() => router.navigate("/hesabim")} /></Screen>;
  if (!paid) return <Screen><Text style={styles.title}>Mesajlar</Text><Text style={styles.text}>Mesajlaşma için aktif üyelik gerekir.</Text></Screen>;
  return <Threads uid={user.uid} initial={sohbet} key={user.uid + (sohbet ?? "")} />;
}

function Threads({ uid, initial }: { uid: string; initial?: string }) {
  const [rows, setRows] = useState<Thread[]>([]);
  const [selected, setSelected] = useState(initial);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    if (!db) return;
    return onSnapshot(query(collection(db, "conversations"), where("participantUids", "array-contains", uid), limit(100)),
      (snap) => { setRows(snap.docs.map((row) => ({ ...row.data(), id: row.id }) as Thread)); setLoading(false); },
      () => { setError("Sohbetler alınamadı."); setLoading(false); });
  }, [uid]);
  const active = rows.find((row) => row.id === selected) ?? rows[0];
  return <Screen><Text style={styles.title}>Mesajlar</Text>
    {loading && <Text style={styles.text}>Sohbetler yükleniyor…</Text>}
    {!loading && !error && !rows.length && <Text style={styles.text}>Bir ilan üzerinden sohbet başlatın.</Text>}
    {error && <Text style={styles.error}>{error}</Text>}
    {rows.map((row) => <Button key={row.id} label={"İlan " + row.listingId.slice(0, 12)} outline={row.id !== active?.id} onPress={() => setSelected(row.id)} />)}
    {active && <Messages uid={uid} conversationId={active.id} key={active.id} />}
  </Screen>;
}

function Messages({ uid, conversationId }: { uid: string; conversationId: string }) {
  const [rows, setRows] = useState<Message[]>([]);
  const [body, setBody] = useState("");
  const [error, setError] = useState("");
  const [sending, setSending] = useState(false);
  useEffect(() => {
    if (!db) return;
    return onSnapshot(query(collection(db, "conversations", conversationId, "messages"), orderBy("createdAt", "desc"), limit(50)),
      (snap) => setRows(snap.docs.map((row) => ({ ...row.data(), id: row.id }) as Message).reverse()),
      () => setError("Mesajlar alınamadı."));
  }, [conversationId]);

  async function send() {
    if (!db || !body.trim() || sending) return;
    setSending(true);
    try {
      await invoke("sendConversationMessage", { conversationId, body: body.trim() });
      setBody("");
      setError("");
    } catch { setError("Mesaj gönderilemedi."); }
    finally { setSending(false); }
  }
  return <><View style={styles.panel}>{rows.map((message) => <Text key={message.id} style={styles.text}>{message.senderUid === uid ? "Siz" : "Karşı taraf"} · {message.body}</Text>)}</View>
    <Field label="Mesaj" value={body} onChangeText={setBody} maxLength={5000} multiline />
    <Button label="Gönder" disabled={sending || !body.trim()} onPress={() => void send()} />
    {error && <Text style={styles.error}>{error}</Text>}
  </>;
}

