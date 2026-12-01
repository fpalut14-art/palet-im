"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { collection, getDocs, limit, query, where } from "firebase/firestore";
import { db } from "@/lib/firebase";

export type Company = { id: string; name: string; city: string; district?: string; description?: string; verified?: boolean; demo?: boolean };

export default function Directory() {
  const [rows, setRows] = useState<Company[]>([]);
  const [status, setStatus] = useState(db ? "loading" : "unavailable");
  useEffect(() => {
    if (!db) return;
    let live = true;
    getDocs(query(collection(db, "companies"), where("published", "==", true), limit(100))).then((snap) => {
      if (live) { setRows(snap.docs.map((item) => ({ ...item.data(), id: item.id }) as Company)); setStatus("ready"); }
    }).catch(() => { if (live) setStatus("unavailable"); });
    return () => { live = false; };
  }, []);
  return <section className="workspace-panel">
    {status === "loading" && <p role="status">Firmalar yükleniyor…</p>}
    {status === "unavailable" && <p>Firma dizini bağlantısı şu anda kullanılamıyor.</p>}
    {status === "ready" && !rows.length && <p>Yayında firma profili bulunmuyor.</p>}
    <ul className="record-list">{rows.map((company) => <li key={company.id}>
      <Link className="text-link" href={"/firmalar/" + company.id}>{company.name}</Link>
      <p>{[company.city, company.district].filter(Boolean).join(", ")}{company.verified && " · Doğrulanmış firma"}{company.demo && " · Örnek firma"}</p>
      <p>{company.description}</p>
    </li>)}</ul>
  </section>;
}
