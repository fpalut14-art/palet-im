"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { deleteDoc, doc, getDoc, onSnapshot, serverTimestamp, setDoc } from "firebase/firestore";
import SiteHeader from "@/components/SiteHeader";
import MessageSellerButton from "@/components/MessageSellerButton";
import OfferForm from "@/components/OfferForm";
import ListingReport from "@/components/ListingReport";
import { db, localEmulator } from "@/lib/firebase";
import { sampleCatalog, useSampleCatalog } from "@/lib/demo-catalog";
import { formatPrice, kinds, type Listing } from "@/lib/catalog";
import { useSession } from "@/lib/session";

function Favorites({ listingId }: { listingId: string }) {
  const { user } = useSession();
  const uid = user?.uid;
  const [selected, setSelected] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    if (!uid || !db) return;
    return onSnapshot(doc(db, "users", uid, "favorites", listingId), (snap) => setSelected(snap.exists()), () => setError("Favori durumu alınamadı."));
  }, [uid, listingId]);
  if (!uid) return <Link className="button outline full" href="/giris">Favoriler için giriş yap</Link>;
  async function change() {
    if (!db || !uid) return;
    setBusy(true);
    setError("");
    try {
      const favorite = doc(db, "users", uid, "favorites", listingId);
      if (selected) await deleteDoc(favorite);
      else await setDoc(favorite, { createdAt: serverTimestamp() });
    } catch { setError("Favori güncellenemedi."); }
    finally { setBusy(false); }
  }
  return <div><button type="button" className="button outline full" aria-pressed={selected} disabled={busy} onClick={change}>{selected ? "Favoriden çıkar" : "Favoriye ekle"}</button>
    {error && <p role="alert" className="error">{error}</p>}</div>;
}

function photoUrl(value: unknown): value is string {
  return typeof value === "string" && (value.startsWith("https://") || (localEmulator && value.startsWith("http://127.0.0.1:9199/")));
}

export default function ListingDetail({ id }: { id: string }) {
  const [item, setItem] = useState<Listing | null>(useSampleCatalog ? sampleCatalog.find((row) => row.id === id) ?? null : null);
  const [state, setState] = useState(db && !useSampleCatalog ? "loading" : "ready");
  const [amount, setAmount] = useState<number>();
  const [activePhoto, setActivePhoto] = useState(0);
  useEffect(() => {
    if (!db || useSampleCatalog || !/^[A-Za-z0-9_-]{1,150}$/.test(id)) return;
    let alive = true;
    getDoc(doc(db, "listings", id)).then((snap) => {
      if (!alive) return;
      const found = snap.data() as Listing | undefined;
      setItem(found ? { ...found, id } : null);
      setState("ready");
    }).catch(() => { if (alive) setState("error"); });
    return () => { alive = false; };
  }, [id]);

  const photos = item?.photos?.filter(photoUrl) ?? [];
  const seller = item?.sellerUid ?? item?.ownerUid;
  const available = Math.max(0, (item?.quantity ?? 0) - (item?.reservedQuantity ?? 0));
  const unitPrice = item?.pricePerUnit ?? 0;
  const orderAmount = amount ?? item?.minimumOrder ?? 1;
  const validId = /^[A-Za-z0-9_-]{1,150}$/.test(id);
  const shown = Boolean(item?.status === "active" && validId);
  return <><SiteHeader /><main className="container detail-page">
    <Link className="back-link" href="/ilanlar">İlanlara dön</Link>
    {state === "loading" && validId ? <p className="listing-empty" role="status">İlan yükleniyor…</p> :
      !shown || !item ? <p className="listing-empty">{state === "error" ? "İlan alınamadı veya yayından kaldırıldı." : "Aktif ilan bulunamadı."}</p> :
        <div className="detail-grid"><div>
          <div className={"detail-photo" + (item.demo && !photos.length ? " demo-listing-image" : "")}>
            {photos.length > 0 ? (
              // eslint-disable-next-line @next/next/no-img-element -- Seller images are runtime uploads.
              <img src={photos[activePhoto]} alt={item.title + " ürün fotoğrafı"} referrerPolicy="no-referrer" />
            ) : !item.demo && <span aria-hidden="true">▤</span>}
            {item.demo && <span className="sample-badge">Örnek ilan</span>}
          </div>
          {photos.length > 1 && <div className="inline-actions" aria-label="Ürün fotoğrafları">{photos.map((url, index) =>
            <button className="button outline" type="button" key={index} aria-pressed={index === activePhoto} onClick={() => setActivePhoto(index)}>Fotoğraf {index + 1}</button>)}</div>}
          <section className="detail-description"><p className="card-kind">{kinds[item.kind ?? "sale"]} · {item.category}</p><h1>{item.title}</h1><p>{item.description || "Ürün açıklaması eklenmemiş."}</p></section>
        </div><aside className="detail-card">
          <h2>{item.title}</h2>
          <div className="detail-price">{unitPrice > 0 ? formatPrice(unitPrice, item.currency) + " / adet" : "Teklif usulü"}</div>
          <div className="detail-rows">{[
            ["Ölçü", item.dimensions], ["Durum", item.condition], ["Kalite", item.quality],
            ["Kullanılabilir adet", typeof item.quantity === "number" ? available.toLocaleString("tr-TR") : undefined],
            ["Minimum sipariş", item.minimumOrder], ["Konum", [item.city, item.district].filter(Boolean).join(", ")],
            ["Teslimat", item.delivery], ["KDV", item.vatIncluded === true ? "Dahil" : item.vatIncluded === false ? "Hariç" : undefined],
          ].map(([label, value]) => <div key={label}><span>{label}</span><b>{value || (value === 0 ? 0 : "Belirtilmemiş")}</b></div>)}</div>
          {unitPrice > 0 && available >= (item.minimumOrder ?? 1) && <div className="form-stack">
            <label>Adet<input type="number" min={item.minimumOrder ?? 1} max={available} value={orderAmount || ""} onChange={(e) => setAmount(e.target.valueAsNumber || 0)} /></label>
            {orderAmount >= (item.minimumOrder ?? 1) && orderAmount <= available && <output>Tahmini ürün bedeli {formatPrice(Math.round(unitPrice * 100) * orderAmount / 100, item.currency)}</output>}
            <p className="small-note">Nakliye ücreti teslimat koşullarına göre belirlenir.</p>
          </div>}
          {(!item.demo || localEmulator) && <div className="form-stack">
            <OfferForm listing={item} /><MessageSellerButton sellerUid={seller ?? ""} listingId={id} /><Favorites listingId={id} />
            <ListingReport listingId={id} />
            {seller && <Link className="profile-link" href={"/satici/" + encodeURIComponent(seller)}>Satıcı profili</Link>}
          </div>}
        </aside></div>}
  </main></>;
}

