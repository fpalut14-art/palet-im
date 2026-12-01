"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { collection, getDocs, limit, orderBy, query, where } from "firebase/firestore";
import { db } from "@/lib/firebase";
import type { Listing } from "@/lib/catalog";
import { sampleCatalog, useSampleCatalog } from "@/lib/demo-catalog";
import ListingCard from "./ListingCard";

export default function LatestListings() {
  const [list, setList] = useState<Listing[]>(useSampleCatalog ? sampleCatalog.slice(0, 3) : []);
  const [state, setState] = useState(db && !useSampleCatalog ? "loading" : "ready");
  useEffect(() => {
    if (!db || useSampleCatalog) return;
    let mounted = true;
    getDocs(query(collection(db, "listings"), where("status", "==", "active"), orderBy("createdAt", "desc"), limit(3)))
      .then((snap) => { if (mounted) { setList(snap.docs.map((doc) => ({ ...doc.data(), id: doc.id }) as Listing)); setState("ready"); } })
      .catch(() => { if (mounted) setState("error"); });
    return () => { mounted = false; };
  }, []);
  if (state === "loading") return <div className="listing-empty" role="status">İlanlar yükleniyor…</div>;
  if (state === "error" || !db && !useSampleCatalog) return <div className="listing-empty" role="status">İlan bağlantısı şu anda kullanılamıyor.</div>;
  if (!list.length) return <div className="empty-listings"><strong>Henüz aktif ilan yok</strong><Link className="button outline" href="/ilan-ver">İlan ver</Link></div>;
  return <div className="listing-cards">{list.map((item) => <ListingCard item={item} key={item.id} />)}</div>;
}
