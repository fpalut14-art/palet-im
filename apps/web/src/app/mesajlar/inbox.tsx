"use client";

import { useEffect, useState, type FormEvent } from "react";
import { collection, limit, onSnapshot, orderBy, query, where, type Timestamp } from "firebase/firestore";
import MemberGate from "@/components/MemberGate";
import { db } from "@/lib/firebase";
import { invoke, readableError } from "@/lib/session";

type Conversation = { id: string; listingId: string; createdAt?: Timestamp };
type Message = { id: string; body: string; senderUid: string; createdAt?: Timestamp };

export default function Inbox({ selected }: { selected?: string }) {
  return <MemberGate>{(uid) => <Threads key={uid} uid={uid} initial={selected} />}</MemberGate>;
}

function Threads({ uid, initial }: { uid: string; initial?: string }) {
  const [rows, setRows] = useState<Conversation[]>([]);
  const [selected, setSelected] = useState(initial);
  const [state, setState] = useState("loading");
  useEffect(() => {
    if (!db) return;
    return onSnapshot(query(collection(db, "conversations"), where("participantUids", "array-contains", uid), limit(100)), (snap) => {
      setRows(snap.docs.map((item) => ({ ...item.data(), id: item.id }) as Conversation)
        .sort((a, b) => (b.createdAt?.toMillis() ?? 0) - (a.createdAt?.toMillis() ?? 0)));
      setState("ready");
    }, () => setState("error"));
  }, [uid]);
  const active = rows.find((row) => row.id === selected) ?? rows[0];
  return <div className="workspace-grid">
    <section className="workspace-panel"><h2>Sohbetler</h2>
      {state === "loading" && <p role="status">Sohbetler yükleniyor…</p>}
      {state === "error" && <p role="alert">Sohbetler alınamadı.</p>}
      {state === "ready" && rows.length === 0 && <p>Bir ilan üzerinden satıcıya mesaj göndererek başlayın.</p>}
      <ul className="record-list">{rows.map((row) => <li key={row.id}>
        <button type="button" className="text-link" aria-pressed={active?.id === row.id} onClick={() => setSelected(row.id)}>
          İlan {row.listingId.slice(0, 12)} · {row.createdAt?.toDate().toLocaleDateString("tr-TR")}
        </button>
      </li>)}</ul>
    </section>
    {active && <Thread uid={uid} id={active.id} key={active.id} />}
  </div>;
}

function Thread({ uid, id }: { uid: string; id: string }) {
  const [items, setItems] = useState<Message[]>([]);
  const [text, setText] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    if (!db) return;
    return onSnapshot(query(collection(db, "conversations", id, "messages"), orderBy("createdAt", "desc"), limit(100)),
      (snap) => setItems(snap.docs.map((item) => ({ ...item.data(), id: item.id }) as Message).reverse()),
      () => setError("Mesajlar yüklenemedi."));
  }, [id]);

  async function send(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!db || !text.trim() || busy) return;
    setBusy(true);
    setError("");
    try {
      await invoke("sendConversationMessage", { conversationId: id, body: text.trim() });
      setText("");
    } catch (cause) { setError(readableError(cause)); }
    finally { setBusy(false); }
  }
  return <section className="workspace-panel">
    <h2>Mesajlar</h2><ol className="record-list" aria-live="polite">{items.map((item) => <li key={item.id} className={item.senderUid === uid ? "message-mine" : ""}>
      <small>{item.senderUid === uid ? "Siz" : "Karşı taraf"} · {item.createdAt?.toDate().toLocaleTimeString("tr-TR", { hour: "2-digit", minute: "2-digit" })}</small><p>{item.body}</p>
    </li>)}</ol>
    <form className="form-stack" onSubmit={send}><label>Mesaj<textarea rows={3} maxLength={5000} required value={text} onChange={(event) => setText(event.target.value)} /></label>
      {error && <p role="alert" className="error">{error}</p>}<button className="button primary" disabled={busy}>{busy ? "Gönderiliyor…" : "Gönder"}</button></form>
  </section>;
}
