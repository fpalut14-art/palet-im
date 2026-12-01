"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { collection, getDocs, limit, onSnapshot, orderBy, query, where, type Timestamp } from "firebase/firestore";
import MemberGate from "@/components/MemberGate";
import { OfferTerms, readOfferTerms } from "@/components/OfferForm";
import { formatPrice } from "@/lib/catalog";
import { db } from "@/lib/firebase";
import { invoke, readableError, useClock } from "@/lib/session";

type RecordItem = { id: string; title: string; status: string; listingId: string; buyerUid: string; sellerUid: string;
  quantity: number; unitPriceKurus: number; totalKurus: number; deliveryCity: string; note?: string; updatedAt?: Timestamp; reviewedAt?: Timestamp };
type Offer = RecordItem & { revision: number; proposedBy: string; orderId?: string; expiresAt: Timestamp };
const labels: Record<string, string> = { pending: "Bekliyor", accepted: "Kabul edildi", rejected: "Reddedildi", cancelled: "İptal edildi", expired: "Süresi doldu",
  requested: "Satıcı onayı bekliyor", confirmed: "Onaylandı", preparing: "Hazırlanıyor", shipped: "Yola çıktı", delivered: "Teslim edildi", completed: "Tamamlandı" };
const sellerSteps: Record<string, string> = { requested: "confirmed", confirmed: "preparing", preparing: "shipped", shipped: "delivered" };
const reviewFields = { product: "Ürün kalitesi", communication: "İletişim", delivery: "Teslimat", price: "Fiyat tutarlılığı", overall: "Genel memnuniyet" };

export default function Trade() {
  return <MemberGate>{(uid) => <Records key={uid} uid={uid} />}</MemberGate>;
}

function Records({ uid }: { uid: string }) {
  const now = useClock();
  const [offers, setOffers] = useState<Offer[]>([]);
  const [orders, setOrders] = useState<RecordItem[]>([]);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState("");
  const [counter, setCounter] = useState("");
  const [listingFilter, setListingFilter] = useState("");
  const [priceSort, setPriceSort] = useState(false);
  const [reviewing, setReviewing] = useState("");
  const [history, setHistory] = useState<{ id: string; rows: string[] }>();
  useEffect(() => {
    if (!db) return;
    const database = db;
    const failed = () => setError("Ticari kayıtlar alınamadı.");
    const listen = (path: string, receive: (items: RecordItem[]) => void) =>
      onSnapshot(query(collection(database, path), where("participantUids", "array-contains", uid), limit(100)), (snap) =>
        receive(snap.docs.map((item) => ({ ...item.data(), id: item.id }) as RecordItem)
          .sort((a, b) => (b.updatedAt?.toMillis() ?? 0) - (a.updatedAt?.toMillis() ?? 0))), failed);
    const unsubOffers = listen("offers", (items) => setOffers(items as Offer[]));
    const unsubOrders = listen("orders", setOrders);
    return () => { unsubOffers(); unsubOrders(); };
  }, [uid]);

  async function run(name: string, id: string, data: Record<string, unknown>) {
    setBusy(id);
    setError("");
    try { await invoke(name, data); setCounter(""); setReviewing(""); }
    catch (cause) { setError(readableError(cause)); }
    finally { setBusy(""); }
  }
  function respond(offer: Offer, action: string, terms: Record<string, unknown> = {}) {
    return run("respondToOffer", offer.id, { offerId: offer.id, revision: offer.revision, action, ...terms });
  }
  async function showHistory(id: string, path: "offers" | "orders") {
    if (!db) return;
    setError("");
    try {
      const data = await getDocs(query(collection(db, path, id, path === "offers" ? "revisions" : "history"), orderBy("createdAt", "asc"), limit(100)));
      setHistory({ id, rows: data.docs.map((item) => {
        const row = item.data();
        return path === "offers" ? row.quantity + " adet · " + formatPrice(row.unitPriceKurus / 100) + " / adet" : labels[row.status] ?? row.status;
      }) });
    } catch { setError("İşlem geçmişi alınamadı."); }
  }
  function describe(item: RecordItem, status: string) {
    return <><h3><Link href={"/ilan/" + item.listingId}>{item.title}</Link></h3>
      <p>{labels[status] ?? status} · {item.quantity} adet · {formatPrice(item.totalKurus / 100)} · {item.deliveryCity}</p><p>{item.note}</p></>;
  }
  const visibleOffers = offers.filter((offer) => !listingFilter || offer.listingId === listingFilter);
  if (priceSort) visibleOffers.sort((a, b) => a.unitPriceKurus - b.unitPriceKurus);
  const relatedListings = [...new Map(offers.map((offer) => [offer.listingId, offer.title]))];
  return <>
    {error && <p role="alert" className="error">{error}</p>}
    <section className="workspace-panel"><h2>Teklifler</h2>
      {!offers.length && <p>Teklif bulunmuyor.</p>}
      {offers.length > 0 && <div className="form-stack inline-actions">
        <label>İlana göre karşılaştır<select value={listingFilter} onChange={(e) => setListingFilter(e.target.value)}>
          <option value="">Tüm ilanlar</option>{relatedListings.map(([id, title]) => <option key={id} value={id}>{title}</option>)}
        </select></label>
        <label className="checkbox-line"><input type="checkbox" checked={priceSort} onChange={(e) => setPriceSort(e.target.checked)} /> Birim fiyata göre sırala</label>
      </div>}
      <ul className="record-list">{visibleOffers.map((offer) => {
        const expired = offer.status === "pending" && offer.expiresAt.toMillis() <= now;
        return <li key={offer.id}>{describe(offer, expired ? "expired" : offer.status)}
          <p>Birim fiyat {formatPrice(offer.unitPriceKurus / 100)}</p>
          <div className="inline-actions">
            <button className="button outline" onClick={() => void showHistory(offer.id, "offers")}>Pazarlık geçmişi</button>
            {!expired && offer.status === "pending" && offer.proposedBy !== uid && <>
              <button className="button primary" disabled={Boolean(busy)} onClick={() => void respond(offer, "accept")}>Kabul et</button>
              <button className="button outline" disabled={Boolean(busy)} onClick={() => setCounter(offer.id)}>Karşı teklif</button>
              <button className="button outline" disabled={Boolean(busy)} onClick={() => void respond(offer, "reject")}>Reddet</button>
            </>}
            {!expired && offer.status === "pending" && offer.proposedBy === uid && <button className="button outline" disabled={Boolean(busy)} onClick={() => void respond(offer, "cancel")}>Teklifi iptal et</button>}
            {offer.status === "accepted" && !offer.orderId && offer.buyerUid === uid && <button className="button primary" disabled={Boolean(busy)} onClick={() => void run("createOrderFromOffer", offer.id, { offerId: offer.id })}>Sipariş talebi oluştur</button>}
          </div>
          {counter === offer.id && <form className="form-stack" onSubmit={(event: FormEvent<HTMLFormElement>) => { event.preventDefault(); void respond(offer, "counter", readOfferTerms(event.currentTarget)); }}>
            <OfferTerms quantity={offer.quantity} price={offer.unitPriceKurus / 100} city={offer.deliveryCity} note={offer.note} />
            <button className="button primary" disabled={Boolean(busy)}>Karşı teklifi gönder</button>
          </form>}
          {history?.id === offer.id && history.rows.map((row, i) => <p key={i}>{row}</p>)}
        </li>;
      })}</ul>
    </section>
    <section className="workspace-panel"><h2>Siparişler</h2>
      {!orders.length && <p>Sipariş bulunmuyor.</p>}
      <ul className="record-list">{orders.map((order) => {
        const next = order.sellerUid === uid ? sellerSteps[order.status] : order.status === "delivered" ? "completed" : undefined;
        return <li key={order.id}>{describe(order, order.status)}<p>Sipariş no. {order.id.slice(0, 16).toUpperCase()}</p><div className="inline-actions">
          <button className="button outline" onClick={() => void showHistory(order.id, "orders")}>İşlem geçmişi</button>
          {next && <button className="button primary" disabled={Boolean(busy)} onClick={() => void run("updateOrder", order.id, { orderId: order.id, status: next })}>{labels[next]} olarak işaretle</button>}
          {["requested", "confirmed", "preparing"].includes(order.status) && <button className="button outline" disabled={Boolean(busy)} onClick={() => void run("updateOrder", order.id, { orderId: order.id, status: "cancelled" })}>Siparişi iptal et</button>}
          {order.buyerUid === uid && order.status === "completed" && !order.reviewedAt && <button className="button outline" type="button" onClick={() => setReviewing(order.id)}>Siparişi değerlendir</button>}
          {order.buyerUid === uid && order.reviewedAt && <span>Sipariş değerlendirildi.</span>}
        </div>
          {reviewing === order.id && !order.reviewedAt && <form className="form-stack" onSubmit={(e) => {
            e.preventDefault();
            const data = new FormData(e.currentTarget);
            const ratings = Object.fromEntries(Object.keys(reviewFields).map((field) => [field, Number(data.get(field))]));
            void run("reviewOrder", order.id, { orderId: order.id, ...ratings });
          }}>
            <div className="form-grid">{Object.entries(reviewFields).map(([key, title]) => <label key={key}>{title}<select name={key} required defaultValue="">
              <option value="">Puan seçin</option>{[1, 2, 3, 4, 5].map((score) => <option key={score}>{score}</option>)}
            </select></label>)}</div><button className="button primary" disabled={Boolean(busy)}>Değerlendirmeyi kaydet</button>
          </form>}
          {history?.id === order.id && history.rows.map((row, i) => <p key={i}>{row}</p>)}</li>;
      })}</ul>
    </section>
  </>;
}

