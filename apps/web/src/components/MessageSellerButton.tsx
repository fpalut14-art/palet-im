"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { invoke, readableError, useMembership, useSession } from "@/lib/session";

export default function MessageSellerButton({ sellerUid, listingId }: { sellerUid: string; listingId: string }) {
  const { user, loading } = useSession();
  const membership = useMembership(user?.uid);
  const [open, setOpen] = useState(false);
  const [sending, setSending] = useState(false);
  const [note, setNote] = useState("");
  const [conversation, setConversation] = useState("");
  const [body, setBody] = useState("");

  if (!sellerUid || sellerUid === user?.uid) return null;
  if (loading || membership.checking) return <p role="status">Üyelik kontrol ediliyor…</p>;
  if (membership.error) return <p role="alert">{membership.error}</p>;
  if (!user) return <Link className="button outline full" href="/giris">Mesaj göndermek için giriş yap</Link>;
  if (!membership.active || !user.emailVerified) return <Link className="button outline full" href="/odeme">Mesajlaşma için üyeliği incele</Link>;

  async function send(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!body.trim() || sending) return;
    setSending(true);
    setNote("");
    try {
      const result = await invoke<{ conversationId: string }>("startListingConversation", { listingId, body: body.trim() });
      setConversation(result.conversationId);
      setBody("");
      setOpen(false);
    } catch (cause) {
      setNote(readableError(cause));
    } finally {
      setSending(false);
    }
  }

  return <div className="message-action">
    {conversation ? <Link className="button outline full" href={"/mesajlar?sohbet=" + conversation}>Gönderilen mesajı aç</Link> :
      !open ? <button className="button outline full" onClick={() => setOpen(true)}>Mesaj gönder</button> :
        <form className="message-box" onSubmit={send}>
          <label htmlFor="seller-message">Mesajınız</label>
          <textarea id="seller-message" required maxLength={5000} value={body} onChange={(e) => setBody(e.target.value)} />
          <div className="inline-actions"><button type="button" className="button outline" onClick={() => setBody("Ürün stokta mevcut mu?")}>Stok durumunu sor</button></div>
          <button className="button primary full" disabled={sending}>{sending ? "Gönderiliyor…" : "Mesajı gönder"}</button>
        </form>}
    {note && <p className="error" role="alert">{note}</p>}
  </div>;
}
