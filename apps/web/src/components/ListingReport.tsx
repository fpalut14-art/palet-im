"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { invoke, readableError, useSession } from "@/lib/session";

export default function ListingReport({ listingId }: { listingId: string }) {
  const { user } = useSession();
  const [open, setOpen] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setBusy(true);
    setError("");
    try {
      await invoke("submitListingReport", { listingId, reason: form.get("reason"), details: form.get("details") });
      setSuccess(true);
    } catch (cause) { setError(readableError(cause)); }
    finally { setBusy(false); }
  }
  if (success) return <p role="status">İlan bildiriminiz kaydedildi.</p>;
  if (!open) return <button type="button" className="button outline" onClick={() => setOpen(true)}>İlanı bildir</button>;
  if (!user?.emailVerified) return <Link className="text-link" href={user ? "/hesabim" : "/giris"}>{user ? "E-postanızı doğrulayın" : "İlan bildirmek için giriş yap"}</Link>;
  return <form className="form-stack" onSubmit={submit}>
    <label>Bildirim nedeni<select name="reason"><option value="fake">Sahte ilan</option><option value="inaccurate">Yanlış ürün bilgisi</option>
      <option value="fraud">Dolandırıcılık şüphesi</option><option value="other">Diğer</option></select></label>
    <label>Açıklama<textarea name="details" maxLength={1000} /></label>
    {error && <p role="alert" className="error">{error}</p>}
    <div className="inline-actions"><button className="button primary" disabled={busy}>Bildirimi gönder</button>
      <button type="button" className="button outline" disabled={busy} onClick={() => setOpen(false)}>Vazgeç</button></div>
  </form>;
}
