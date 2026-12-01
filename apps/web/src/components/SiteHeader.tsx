"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { collection, limit, onSnapshot, query, where } from "firebase/firestore";
import { db, localEmulator } from "@/lib/firebase";
import { useSampleCatalog } from "@/lib/demo-catalog";
import { useSession } from "@/lib/session";
import ThemeToggle from "./ThemeToggle";

export default function SiteHeader() {
  const { user } = useSession();
  const uid = user?.uid;
  const [count, setCount] = useState<{ uid: string; total: number; messages: number }>();
  useEffect(() => {
    if (!db || !uid) return;
    const unread = query(collection(db, "users", uid, "notifications"), where("read", "==", false), limit(100));
    return onSnapshot(unread, (snap) => setCount({
      uid, total: snap.size, messages: snap.docs.filter((item) => item.get("type") === "message").length,
    }), () => setCount(undefined));
  }, [uid]);
  const current = count?.uid === uid ? count : undefined;
  const badge = (total: number | undefined) => !total ? "" : " (" + (total >= 100 ? "99+" : total) + ")";
  return <>
    <header className="site-header"><div className="container header-inner">
      <Link className="brand" href="/" aria-label="Paletçim ana sayfa"><span className="brand-mark" aria-hidden="true">▤</span> PALET<span>ÇİM</span></Link>
      <nav className="main-nav" aria-label="Ana menü"><Link href="/ilanlar">İlanlar</Link><Link href="/#kategoriler">Kategoriler</Link><Link href="/piyasa">Piyasa fiyatları</Link><Link href="/mesajlar">Mesajlar{badge(current?.messages)}</Link></nav>
      <div className="header-actions">
        <ThemeToggle />
        {uid && <Link className="login-link" href="/bildirimler">Bildirimler{badge(current?.total)}</Link>}
        <Link className="login-link" href={uid ? "/hesabim" : "/giris"}>{uid ? "Hesabım" : "Giriş yap"}</Link>
        <Link className="button primary small-button" href="/ilan-ver">İlan ver</Link>
      </div>
    </div></header>
    {(localEmulator || useSampleCatalog) && <div className="demo-strip">{localEmulator ? "Yerel demo ortamı · Örnek veriler" : "Önizleme · Örnek ilanlar"}</div>}
    <nav className="mobile-nav" aria-label="Alt menü">
      <Link href="/">Ana Sayfa</Link><Link href="/ilanlar">Keşfet</Link><Link className="mobile-add" href="/ilan-ver">İlan Ver</Link>
      <Link href="/mesajlar">Mesajlar{badge(current?.messages)}</Link><Link href="/hesabim">Hesabım</Link>
    </nav>
  </>;
}
