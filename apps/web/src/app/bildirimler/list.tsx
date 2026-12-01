"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { collection, doc, limit, onSnapshot, orderBy, query, updateDoc, type Timestamp } from "firebase/firestore";
import MemberGate from "@/components/MemberGate";
import { db } from "@/lib/firebase";

type Item = { id: string; title: string; target: string; read: boolean; createdAt?: Timestamp };

export default function NotificationList() {
  return <MemberGate paid={false}>{(uid) => <Notices key={uid} uid={uid} />}</MemberGate>;
}

function Notices({ uid }: { uid: string }) {
  const [rows, setRows] = useState<Item[]>([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    if (!db) return;
    return onSnapshot(query(collection(db, "users", uid, "notifications"), orderBy("createdAt", "desc"), limit(50)),
      (snap) => { setRows(snap.docs.map((item) => ({ ...item.data(), id: item.id }) as Item)); setLoading(false); },
      () => { setError("Bildirimler yüklenemedi."); setLoading(false); });
  }, [uid]);
  async function markRead(id: string) {
    if (!db) return;
    try { await updateDoc(doc(db, "users", uid, "notifications", id), { read: true }); }
    catch { setError("Bildirim güncellenemedi."); }
  }
  return <section className="workspace-panel">
    {loading && <p role="status">Bildirimler yükleniyor…</p>}
    {error && <p className="error" role="alert">{error}</p>}
    {!loading && !error && !rows.length && <p>Henüz bildiriminiz yok.</p>}
    <ol className="record-list">{rows.map((row) => <li key={row.id}>
      <strong><Link href={row.target} className="text-link">{row.title}</Link></strong><p>{row.createdAt?.toDate().toLocaleString("tr-TR")}</p>
      {!row.read && <button type="button" className="button outline" onClick={() => void markRead(row.id)}>Okundu olarak işaretle</button>}
    </li>)}</ol>
  </section>;
}
