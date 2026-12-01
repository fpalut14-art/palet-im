"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { doc, onSnapshot } from "firebase/firestore";
import { db, localEmulator } from "@/lib/firebase";
import { formatPrice } from "@/lib/catalog";
import { invoke, readableError, useMembership, useSession } from "@/lib/session";

type Plan = { priceKurus: number; durationDays: number; checkoutAvailable?: boolean };
export default function MembershipPage() {
  const { user, loading } = useSession();
  const membership = useMembership(user?.uid);
  const [plan, setPlan] = useState<Plan>();
  const [note, setNote] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!db) return;
    return onSnapshot(doc(db, "subscriptionPlans", "commercial"),
      (snap) => { if (snap.exists()) setPlan(snap.data() as Plan); },
      () => setNote("Ticari üyelik planı şu anda görüntülenemiyor."));
  }, []);

  async function checkout() {
    if (!user?.emailVerified || !plan?.checkoutAvailable || busy || localEmulator) return;
    setBusy(true);
    setError("");
    try {
      const result = await invoke<{ status: string; checkoutUrl?: string }>("createRegistrationCheckout", {});
      if (result.status === "active") setNote("Üyeliğiniz zaten aktif.");
      else if (result.checkoutUrl?.startsWith("https://")) window.location.assign(result.checkoutUrl);
      else setError("Ödeme sağlayıcısı bağlantı döndürmedi.");
    } catch (cause) { setError(readableError(cause)); }
    finally { setBusy(false); }
  }

  return <main className="auth-wrap"><Link className="brand" href="/">PALET<span>ÇİM</span></Link>
    <section className="auth-card"><h1>Ticari üyelik</h1>
      <div className="fee-box"><div><strong>PALETÇİM ticari planı</strong><span>İlan, mesaj ve teklif erişimi</span></div><b>{plan ? formatPrice(plan.priceKurus / 100) + " / " + plan.durationDays + " gün" : "Fiyat bekleniyor"}</b></div>
      {localEmulator && <p className="notice">Yerel demo ortamı. Ödeme alınmaz.</p>}
      {loading || membership.checking ? <p role="status">Üyelik kontrol ediliyor…</p> : membership.active ? <p className="notice">Üyeliğiniz aktif.</p> :
        !user ? <Link className="button primary full" href="/giris">Giriş yap</Link> :
        !user.emailVerified ? <Link className="button outline full" href="/hesabim">E-posta doğrulamasını kontrol et</Link> :
        plan?.checkoutAvailable && !localEmulator ? <button className="button primary full" onClick={() => void checkout()} disabled={busy}>Ödemeye devam et</button> : <p>Ödeme sağlayıcısı yapılandırıldığında üyelik satın alınabilir.</p>}
      {note && <p role="status">{note}</p>}{error && <p role="alert" className="error">{error}</p>}
      <Link className="back-link" href="/ilanlar">İlanları incele</Link>
    </section></main>;
}
