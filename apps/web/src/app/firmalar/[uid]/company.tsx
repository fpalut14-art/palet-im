"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { collection, doc, getDoc, getDocs, limit, query, where } from "firebase/firestore";
import ListingCard from "@/components/ListingCard";
import { db } from "@/lib/firebase";
import type { Listing } from "@/lib/catalog";
import type { Company } from "../directory";

export default function PublicCompany({ uid }: { uid: string }) {
  const valid = /^[A-Za-z0-9_-]{1,150}$/.test(uid);
  const [company, setCompany] = useState<Company>();
  const [rows, setRows] = useState<Listing[]>([]);
  const [ratings, setRatings] = useState<{ count: number; average: number }>();
  const [loading, setLoading] = useState(Boolean(db && valid));
  const [error, setError] = useState("");
  useEffect(() => {
    if (!db || !valid) return;
    const database = db;
    let active = true;
    getDoc(doc(database, "companies", uid)).then(async (snap) => {
      if (!active || !snap.exists()) return;
      setCompany({ ...snap.data(), id: snap.id } as Company);
      const [listings, reviews] = await Promise.all([
        getDocs(query(collection(database, "listings"), where("ownerUid", "==", uid), where("status", "==", "active"), limit(50))),
        getDocs(query(collection(database, "companyReviews"), where("sellerUid", "==", uid), limit(100))),
      ]);
      if (active) {
        setRows(listings.docs.map((item) => ({ ...item.data(), id: item.id }) as Listing));
        const votes = reviews.docs.filter((row) => row.get("demo") !== true).map((row) => row.get("overall") as number);
        if (votes.length) setRatings({ count: votes.length, average: votes.reduce((sum, score) => sum + score, 0) / votes.length });
      }
    }).catch(() => { if (active) setError("Firma veya ilan bilgileri alınamadı."); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [uid, valid]);
  return <>
    <Link className="back-link" href="/firmalar">Firmalara dön</Link>
    {loading && <p role="status">Firma yükleniyor…</p>}
    {error && <p role="alert">{error}</p>}
    {!loading && !company && !error && <p>Yayında firma profili bulunamadı.</p>}
    {company && <><section className="workspace-panel"><h1>{company.name}</h1>
      <p>{[company.city, company.district].filter(Boolean).join(", ")}{company.verified && " · Doğrulanmış firma"}{company.demo && " · Örnek firma"}</p>
      <p>{company.description}</p>
      {ratings ? <p>{ratings.average.toLocaleString("tr-TR", { maximumFractionDigits: 1 })} / 5 · {ratings.count}{ratings.count === 100 ? "+" : ""} işlem değerlendirmesi</p> :
        !loading && !error && <p>Tamamlanmış işlemlere ait değerlendirme bulunmuyor.</p>}
    </section><h2>Aktif ilanlar</h2>
      {!loading && !rows.length && !error && <p>Aktif ilan bulunmuyor.</p>}
      <div className="listing-cards">{rows.map((item) => <ListingCard key={item.id} item={item} />)}</div></>}
  </>;
}
