"use client";

import { useEffect, useState } from "react";
import { collection, getDocs, limit, orderBy, query, where, type Timestamp } from "firebase/firestore";
import { db, localEmulator } from "@/lib/firebase";
import { invoke } from "@/lib/session";
import { categories, cities, formatPrice } from "@/lib/catalog";

type PriceRow = { pricePerUnit: number; category: string; city: string; createdAt: Timestamp; currency?: string; demo?: boolean; kind?: string; };
type Summary = { count: number; min: number; max: number; mean: number; median: number; since: number; updated: number };

function PriceSummary({ data }: { data?: Summary }) {
  if (!data || data.count < 5) return <p>Bu seçim için yeterli veri yok. İstatistikler için en az 5 kayıt gerekir.</p>;
  return <><p>{data.count} kayıt · {new Date(data.since).toLocaleDateString("tr-TR")} – {new Date(data.updated).toLocaleDateString("tr-TR")}</p>
    <dl className="form-grid">{[["En düşük", data.min], ["En yüksek", data.max], ["Ortalama", data.mean], ["Medyan", data.median]].map(([label, amount]) =>
      <div key={label}><dt>{label}</dt><dd>{formatPrice(Number(amount) / 100)}</dd></div>)}</dl></>;
}

export default function MarketPrices() {
  const [city, setCity] = useState("");
  const [category, setCategory] = useState("");
  const [list, setList] = useState<PriceRow[]>([]);
  const [state, setState] = useState(db ? "loading" : "offline");
  const [sales, setSales] = useState<{ filter: string; data?: Summary; failed?: boolean }>();
  const filter = JSON.stringify([city, category]);
  useEffect(() => {
    if (!db) return;
    let alive = true;
    getDocs(query(collection(db, "listings"), where("status", "==", "active"), orderBy("createdAt", "desc"), limit(250)))
      .then((snap) => {
        if (!alive) return;
        setList(snap.docs.map((doc) => doc.data() as PriceRow).filter((row) => !localEmulator && row.demo !== true &&
          (!row.currency || row.currency === "TRY") && (!row.kind || ["sale", "bulk_sale"].includes(row.kind)) &&
          Number.isFinite(row.pricePerUnit) && row.pricePerUnit > 0 && row.createdAt));
        setState("ready");
      }).catch(() => { if (alive) setState("offline"); });
    return () => { alive = false; };
  }, []);
  useEffect(() => {
    if (!db) return;
    let alive = true;
    invoke<Summary | null>("marketSaleStats", { city, category })
      .then((data) => { if (alive) setSales({ filter, data: data ?? undefined }); })
      .catch(() => { if (alive) setSales({ filter, failed: true }); });
    return () => { alive = false; };
  }, [city, category, filter]);

  const selected = list.filter((row) => (!city || row.city === city) && (!category || row.category === category));
  const values = selected.map((row) => Math.round(row.pricePerUnit * 100)).sort((a, b) => a - b);
  const count = values.length;
  const middle = Math.floor(count / 2);
  const listingStats = count >= 5 ? { count, min: values[0], max: values[count - 1], mean: values.reduce((s, v) => s + v, 0) / count,
    median: count % 2 ? values[middle] : (values[middle - 1] + values[middle]) / 2,
    since: selected.at(-1)!.createdAt.toMillis(), updated: selected[0].createdAt.toMillis() } : undefined;
  return <>
    <section className="workspace-panel form-stack"><div className="form-grid">
      <label>Şehir<select value={city} onChange={(e) => setCity(e.target.value)}><option value="">Türkiye geneli</option>{cities.map((v) => <option key={v}>{v}</option>)}</select></label>
      <label>Kategori<select value={category} onChange={(e) => setCategory(e.target.value)}><option value="">Tümü</option>{categories.map((v) => <option key={v}>{v}</option>)}</select></label>
    </div></section>
    <section className="workspace-panel"><h2>İlan fiyatları</h2><p>Son 250 aktif ilan içindeki satış ilanlarının birim fiyatları.</p>
      {state === "loading" ? <p role="status">İlan fiyatları yükleniyor…</p> : state === "offline" ? <p>İlan verisi şu anda alınamıyor.</p> : <PriceSummary data={listingStats} />}
    </section>
    <section className="workspace-panel"><h2>Tamamlanan satış fiyatları</h2><p>Platformda alıcı tarafından tamamlanan son 250 siparişin birim fiyatları.</p>
      {!db || sales?.filter === filter && sales.failed ? <p>Satış verisi şu anda alınamıyor.</p> :
        sales?.filter !== filter ? <p role="status">Satış fiyatları yükleniyor…</p> : <PriceSummary data={sales?.data} />}
    </section>
  </>;
}

