"use client";

import { useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { formatPrice, type Listing } from "@/lib/catalog";
import { invoke, readableError, useMembership, useSession } from "@/lib/session";

export function OfferTerms({ quantity = 1, price = 0, city = "", note = "" }: {
  quantity?: number; price?: number; city?: string; note?: string;
}) {
  return <>
    <div className="form-grid">
      <label>Adet<input type="number" name="quantity" min={1} max={1000000} defaultValue={quantity} required /></label>
      <label>Birim fiyat (TL)<input type="number" name="price" min=".01" max={1000000} step=".01" defaultValue={price || undefined} required /></label>
    </div>
    <label>Teslimat şehri<input name="deliveryCity" maxLength={80} defaultValue={city} required /></label>
    <label>Açıklama<textarea name="note" maxLength={1000} defaultValue={note} /></label>
  </>;
}

export function readOfferTerms(form: HTMLFormElement) {
  const data = new FormData(form);
  return {
    quantity: Number(data.get("quantity")), unitPriceKurus: Math.round(Number(data.get("price")) * 100),
    deliveryCity: String(data.get("deliveryCity")), note: String(data.get("note")),
  };
}

export default function OfferForm({ listing }: { listing: Listing }) {
  const { user } = useSession();
  const membership = useMembership(user?.uid);
  const [open, setOpen] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const operation = useRef<{ id: string; payload: string }>(null);
  const seller = listing.ownerUid ?? listing.sellerUid;
  if (!seller || user?.uid === seller) return null;
  if (!user || !user.emailVerified || !membership.active) return null;

  async function send(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const terms = readOfferTerms(event.currentTarget);
    const payload = JSON.stringify(terms);
    if (operation.current?.payload !== payload) operation.current = { id: crypto.randomUUID(), payload };
    setBusy(true);
    setError("");
    try {
      await invoke("createOffer", { listingId: listing.id, operationId: operation.current.id, ...terms });
      setSubmitted(true);
    } catch (cause) { setError(readableError(cause)); }
    finally { setBusy(false); }
  }

  if (submitted) return <Link className="button primary full" href="/ticaret">Gönderilen teklifi aç</Link>;
  if (!open) return <button type="button" className="button primary full" onClick={() => setOpen(true)}>Teklif ver</button>;
  return <form className="form-stack" onSubmit={send}>
    <OfferTerms quantity={listing.minimumOrder} price={listing.pricePerUnit} city={listing.city} />
    <p className="small-note">Teklif 7 gün boyunca geçerlidir. İlan fiyatı {formatPrice(listing.pricePerUnit ?? 0)}.</p>
    {error && <p role="alert" className="error">{error}</p>}
    <button className="button primary full" disabled={busy}>{busy ? "Gönderiliyor…" : "Teklifi gönder"}</button>
  </form>;
}
