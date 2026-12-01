"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { collection, getDocs, limit, orderBy, query, startAfter, where, type QueryDocumentSnapshot } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { categories, cities, kinds, matchesListing, type Listing } from "@/lib/catalog";
import { sampleCatalog, useSampleCatalog } from "@/lib/demo-catalog";
import ListingCard from "@/components/ListingCard";
import SiteHeader from "@/components/SiteHeader";

const pageSize = 50;
async function loadPage(cursor?: QueryDocumentSnapshot) {
  if (!db) return [];
  const base = query(collection(db, "listings"), where("status", "==", "active"), orderBy("createdAt", "desc"), limit(pageSize));
  return (await getDocs(cursor ? query(base, startAfter(cursor)) : base)).docs;
}

export default function ListingsPage() {
  const params = useSearchParams();
  return <SearchResults key={params.toString()} term={params.get("q") ?? ""} initialCity={params.get("sehir") ?? ""}
    initialCategory={params.get("kategori") ?? ""} initialKind={params.get("tur") ?? ""} />;
}

function SearchResults({ term, initialCity, initialCategory, initialKind }: {
  term: string; initialCity: string; initialCategory: string; initialKind: string;
}) {
  const [items, setItems] = useState<Listing[]>(useSampleCatalog ? sampleCatalog : []);
  const [cursor, setCursor] = useState<QueryDocumentSnapshot>();
  const [loading, setLoading] = useState(Boolean(db && !useSampleCatalog));
  const [error, setError] = useState("");
  const [city, setCity] = useState(initialCity);
  const [category, setCategory] = useState(initialCategory);
  const [kind, setKind] = useState(initialKind);
  const [sort, setSort] = useState("newest");
  const [dimensions, setDimensions] = useState("");
  const [minimum, setMinimum] = useState("");
  const [budget, setBudget] = useState("");
  useEffect(() => {
    if (!db || useSampleCatalog) return;
    let mounted = true;
    loadPage().then((docs) => {
      if (!mounted) return;
      setItems(docs.map((doc) => ({ ...doc.data(), id: doc.id }) as Listing));
      setCursor(docs.length === pageSize ? docs.at(-1) : undefined);
    }).catch(() => { if (mounted) setError("İlanlar yüklenemedi."); })
      .finally(() => { if (mounted) setLoading(false); });
    return () => { mounted = false; };
  }, []);

  async function loadMore() {
    setLoading(true);
    setError("");
    try {
      const docs = await loadPage(cursor);
      setItems((previous) => [...previous, ...docs.map((doc) => ({ ...doc.data(), id: doc.id }) as Listing)]);
      setCursor(docs.length === pageSize ? docs.at(-1) : undefined);
    } catch {
      setError("İlanlar yüklenemedi.");
    } finally {
      setLoading(false);
    }
  }

  const filtered = useMemo(() => {
    const rows = items.filter((item) => (!category || item.category === category) && (!city || item.city === city) &&
      (!kind || (item.kind ?? "sale") === kind) && matchesListing(item, term) &&
      (!dimensions || matchesListing({ ...item, title: "", category: "", city: "", district: "", description: "" }, dimensions)) &&
      (!minimum || (item.quantity ?? 0) >= Number(minimum)) &&
      (!budget || (item.pricePerUnit ?? Infinity) <= Number(budget)));
    if (sort === "price-asc") rows.sort((a, b) => (a.pricePerUnit ?? Infinity) - (b.pricePerUnit ?? Infinity));
    if (sort === "price-desc") rows.sort((a, b) => (b.pricePerUnit ?? -1) - (a.pricePerUnit ?? -1));
    if (term) rows.sort((a, b) => Number(Boolean(b.boostedUntil && b.boostedUntil.toDate() > new Date())) -
      Number(Boolean(a.boostedUntil && a.boostedUntil.toDate() > new Date())));
    return rows;
  }, [items, category, city, kind, sort, term, dimensions, minimum, budget]);

  return <><SiteHeader /><main>
    <section className="listing-top"><div className="container">
      <h1>Palet ilanları</h1><p className="muted">İlanları ürün, miktar ve teslimat konumuna göre karşılaştırın.</p>
      {category === "Nakliye" && <Link className="text-link" href="/ilan-ver?tur=transport_request">Nakliye talebi oluştur</Link>}
      <form className="listing-search" action="/ilanlar">
        <input name="q" type="search" defaultValue={term} placeholder="Palet türü, ölçü veya şehir" aria-label="İlanlarda ara" />
        <input type="hidden" name="sehir" value={city} /><input type="hidden" name="kategori" value={category} />
        <input type="hidden" name="tur" value={kind} /><button className="button primary">Ara</button>
      </form>
    </div></section>
    <section className="container listing-layout">
      <aside className="filters"><h2>Filtreler</h2>
        <label>Kategori<select value={category} onChange={(e) => setCategory(e.target.value)}><option value="">Tümü</option>{categories.map((v) => <option key={v}>{v}</option>)}</select></label>
        <label>Şehir<select value={city} onChange={(e) => setCity(e.target.value)}><option value="">Tüm Türkiye</option>{cities.map((v) => <option key={v}>{v}</option>)}</select></label>
        <label>İlan türü<select value={kind} onChange={(e) => setKind(e.target.value)}><option value="">Tümü</option>{Object.entries(kinds).map(([value, label]) => <option value={value} key={value}>{label}</option>)}</select></label>
        <label>Ölçü<input className="filter-input" value={dimensions} onChange={(e) => setDimensions(e.target.value)} placeholder="80×120" /></label>
        <label>Minimum adet<input className="filter-input" type="number" min="1" value={minimum} onChange={(e) => setMinimum(e.target.value)} /></label>
        <label>En yüksek birim fiyat (TL)<input className="filter-input" type="number" min="1" value={budget} onChange={(e) => setBudget(e.target.value)} /></label>
      </aside>
      <div>
        <div className="listing-results-head"><strong aria-live="polite">{filtered.length} ilan{cursor && " · yüklenen kayıtlar"}</strong><select aria-label="Sıralama" value={sort} onChange={(e) => setSort(e.target.value)}><option value="newest">En yeni</option><option value="price-asc">Fiyat: artan</option><option value="price-desc">Fiyat: azalan</option></select></div>
        {!db && !useSampleCatalog && <div className="listing-empty">İlan bağlantısı yapılandırılmadı.</div>}
        {error && <p className="error" role="alert">{error} <button type="button" className="text-link" onClick={loadMore}>Tekrar dene</button></p>}
        {filtered.length > 0 && <div className="listing-cards">{filtered.map((item) => <ListingCard key={item.id} item={item} />)}</div>}
        {loading && <p role="status">İlanlar yükleniyor…</p>}
        {!loading && !error && (db || useSampleCatalog) && !filtered.length && <div className="listing-empty">Yüklenen ilanlarda bu filtrelerle eşleşen kayıt bulunamadı.</div>}
        {cursor && <button className="button outline load-more" type="button" onClick={loadMore} disabled={loading}>Daha fazla ilan yükle</button>}
      </div>
    </section>
  </main></>;
}
