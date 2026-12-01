"use client";

import { useEffect, useState, type FormEvent } from "react";
import { onIdTokenChanged, signInWithEmailAndPassword, signOut } from "firebase/auth";
import { collection, doc, limit, onSnapshot, orderBy, query, where } from "firebase/firestore";
import { auth, db, localEmulator } from "@/lib/firebase";
import { invoke, readableError } from "@/lib/session";
import { formatPrice } from "@/lib/catalog";

type Row = { id: string; title?: string; status?: string; category?: string; city?: string; action?: string; decision?: string; actorUid?: string; reason?: string; details?: string };
type Plan = { priceKurus: number; durationDays: number };
const reportReasons: Record<string, string> = { fake: "Sahte ilan", inaccurate: "Yanlış ürün bilgisi", fraud: "Dolandırıcılık şüphesi", other: "Diğer" };
const metricLabels = { users: "Toplam kullanıcı", companies: "Toplam firma", listings: "Toplam ilan",
  pendingListings: "Onay bekleyen ilan", offers: "Toplam teklif", completedOrders: "Tamamlanan sipariş", openReports: "Açık ilan bildirimi" };

export default function Admin() {
  const [session, setSession] = useState(auth ? "loading" : "offline");
  const [error, setError] = useState("");
  const [logging, setLogging] = useState(false);
  useEffect(() => {
    if (!auth) return;
    let generation = 0;
    const unsub = onIdTokenChanged(auth, (user) => {
      const update = ++generation;
      if (!user) { setSession("logged-out"); return; }
      user.getIdTokenResult().then(({ claims }) => {
        if (update === generation) setSession(claims.admin === true && user.emailVerified ? "admin" : "denied");
      }).catch(() => { if (update === generation) setSession("denied"); });
    });
    return () => { generation++; unsub(); };
  }, []);

  async function login(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!auth) return;
    const form = new FormData(event.currentTarget);
    setLogging(true);
    setError("");
    try { await signInWithEmailAndPassword(auth, String(form.get("email")), String(form.get("password"))); }
    catch { setError("Giriş başarısız. Yönetici hesabı bilgilerinizi kontrol edin."); }
    finally { setLogging(false); }
  }
  function logout() {
    if (auth) void signOut(auth).catch(() => setError("Oturum kapatılamadı."));
  }
  return <><header><strong>PALET<span>ÇİM</span> <small>YÖNETİM</small></strong>{["admin", "denied"].includes(session) &&
    <button type="button" onClick={logout}>Çıkış yap</button>}</header>
    {localEmulator && <div className="banner">Yerel demo ortamı · Örnek veriler</div>}
    {error && <p className="error" role="alert">{error}</p>}
    {session === "admin" ? <Dashboard /> : <main className="login panel">
      <h1>Yönetici girişi</h1>
      {session === "loading" && <p role="status">Oturum kontrol ediliyor…</p>}
      {session === "offline" && <p>Firebase bağlantısı yapılandırılmadı.</p>}
      {session === "denied" && <p role="alert">Bu hesabın yönetim paneline erişim yetkisi yok.</p>}
      {session === "logged-out" && <form onSubmit={login}><label>E-posta<input name="email" type="email" autoComplete="email" required /></label>
        <label>Şifre<input name="password" type="password" autoComplete="current-password" required /></label><button className="primary" disabled={logging}>Giriş yap</button></form>}
    </main>}
  </>;
}

function Dashboard() {
  const [tab, setTab] = useState("overview");
  const [metrics, setMetrics] = useState<Record<keyof typeof metricLabels, number>>();
  const [metricError, setMetricError] = useState("");
  const [requestId, setRequestId] = useState(0);
  const [listings, setListings] = useState<Row[]>([]);
  const [campaigns, setCampaigns] = useState<Row[]>([]);
  const [audit, setAudit] = useState<Row[]>([]);
  const [reports, setReports] = useState<Row[]>([]);
  const [plan, setPlan] = useState<Plan>();
  const [busy, setBusy] = useState(false);
  const [reject, setReject] = useState("");
  const [note, setNote] = useState("");
  const [error, setError] = useState("");
  useEffect(() => {
    if (!db) return;
    const database = db;
    const same = (snap: { docs: { id: string; data(): object }[] }) => snap.docs.map((item) => ({ ...item.data(), id: item.id }) as Row);
    const fail = () => setError("Yönetim verileri yüklenemedi.");
    const unsub = [
      onSnapshot(query(collection(database, "listings"), where("status", "==", "pending_review"), limit(100)), (s) => setListings(same(s)), fail),
      onSnapshot(query(collection(database, "campaigns"), limit(100)), (s) => setCampaigns(same(s)), fail),
      onSnapshot(query(collection(database, "auditLogs"), orderBy("createdAt", "desc"), limit(50)), (s) => setAudit(same(s)), fail),
      onSnapshot(query(collection(database, "listingReports"), where("status", "==", "open"), limit(100)), (s) => setReports(same(s)), fail),
      onSnapshot(doc(database, "subscriptionPlans", "commercial"), (s) => setPlan(s.data() as Plan | undefined), fail),
    ];
    return () => unsub.forEach((fn) => fn());
  }, []);
  useEffect(() => {
    let active = true;
    invoke<Record<keyof typeof metricLabels, number>>("adminOverview", {}).then((data) => {
      if (active) { setMetrics(data); setMetricError(""); }
    }).catch(() => { if (active) setMetricError("Platform verileri alınamadı."); });
    return () => { active = false; };
  }, [requestId]);

  async function run(action: string, data: Record<string, unknown>) {
    setBusy(true);
    setError("");
    setNote("");
    try {
      await invoke(action, data);
      setReject("");
      setNote("Değişiklik kaydedildi.");
      return true;
    } catch (cause) { setError(readableError(cause)); return false; }
    finally { setBusy(false); }
  }
  function payload(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    return new FormData(event.currentTarget);
  }
  const tabs = [["overview", "Genel bakış"], ["listings", "İlan onay merkezi"], ["campaigns", "Reklam yönetimi"], ["plan", "Üyelik planı"], ["reports", "İlan bildirimleri"], ["audit", "Denetim kayıtları"]];
  return <div className="layout"><nav aria-label="Yönetim modülleri">{tabs.map(([key, label]) =>
    <button type="button" aria-pressed={tab === key} key={key} onClick={() => setTab(key)}>{label}</button>)}</nav>
    <main>
      <h1>{tabs.find(([key]) => key === tab)?.[1]}</h1>
      {error && <p className="error" role="alert">{error}</p>}{note && <p role="status">{note}</p>}
      {tab === "overview" && <section className="panel">
        {metrics ? <dl className="metrics">{Object.entries(metricLabels).map(([key, label]) => <div key={key}>
          <dt>{label}</dt><dd>{metrics[key as keyof typeof metricLabels].toLocaleString("tr-TR")}</dd>
        </div>)}</dl> : metricError ? <p role="alert">{metricError}</p> : <p role="status">Metrikler yükleniyor…</p>}
        <button type="button" onClick={() => setRequestId((value) => value + 1)}>Metrikleri yenile</button>
      </section>}
      {tab === "listings" && <section className="panel"><p>{listings.length} bekleyen ilan · En fazla 100 kayıt</p>
        {listings.length === 0 && <p>Onay bekleyen ilan bulunmuyor.</p>}
        <ul>{listings.map((row) => <li key={row.id}><h2>{row.title}</h2><p>{row.category} · {row.city}</p>
          <div className="actions"><button className="primary" type="button" disabled={busy} onClick={() => void run("moderateListing", { listingId: row.id, decision: "active" })}>Onayla</button><button type="button" disabled={busy} onClick={() => setReject(row.id)}>Reddet</button></div>
          {reject === row.id && <form onSubmit={(e) => { const data = payload(e); void run("moderateListing", { listingId: row.id, decision: "rejected", reason: data.get("reason") }); }}>
            <label>Ret nedeni<textarea name="reason" maxLength={500} required /></label><button disabled={busy}>Ret kararını kaydet</button>
          </form>}</li>)}</ul>
      </section>}
      {tab === "campaigns" && <>
        <section className="panel"><h2>Yeni sponsorlu kampanya</h2>
          <form onSubmit={(e) => { const form = e.currentTarget; const data = payload(e); void run("saveCampaign", { title: data.get("title"), subtitle: data.get("subtitle"), targetUrl: data.get("targetUrl"), days: Number(data.get("days")), status: "active" }).then((ok) => { if (ok) form.reset(); }); }}>
            <label>Başlık<input name="title" maxLength={120} required /></label><label>Açıklama<textarea name="subtitle" maxLength={400} /></label>
            <label>Hedef sayfa<input name="targetUrl" defaultValue="/ilanlar" maxLength={300} required /></label>
            <label>Yayın süresi (gün)<input type="number" name="days" min={1} max={365} defaultValue={7} required /></label><button className="primary" disabled={busy}>Yayına al</button>
          </form>
        </section>
        <section className="panel"><h2>Kampanyalar</h2><ul>{campaigns.map((row) => <li key={row.id}><strong>{row.title}</strong>
          <p>{row.status === "active" ? "Yayın açık" : "Duraklatıldı"}</p><button disabled={busy} type="button" onClick={() => void run("saveCampaign", { id: row.id, status: row.status === "active" ? "paused" : "active" })}>
            {row.status === "active" ? "Duraklat" : "Yayına al"}</button></li>)}</ul>
          {!campaigns.length && <p>Kampanya bulunmuyor.</p>}
        </section>
      </>}
      {tab === "plan" && <section className="panel">
        <p>{plan ? formatPrice(plan.priceKurus / 100) + " / " + plan.durationDays + " gün" : "Ticari üyelik planı yapılandırılmadı."}</p>
        <form key={plan?.priceKurus + "-" + plan?.durationDays} onSubmit={(e) => { const data = payload(e); void run("updateCommercialPlan", { priceKurus: Math.round(Number(data.get("price")) * 100), durationDays: Number(data.get("days")) }); }}>
          <label>Fiyat (TL)<input name="price" type="number" min=".01" max={1000000} step=".01" defaultValue={plan ? plan.priceKurus / 100 : undefined} required /></label>
          <label>Süre (gün)<input name="days" type="number" min={1} max={365} defaultValue={plan?.durationDays ?? 30} required /></label><button className="primary" disabled={busy}>Planı kaydet</button>
        </form>
      </section>}
      {tab === "audit" && <section className="panel"><p>Son 50 yönetim işlemi</p><ul>{audit.map((row) =>
        <li key={row.id}><strong>{row.action}</strong><p>{row.decision} {row.actorUid}</p></li>)}</ul>
        {!audit.length && <p>Denetim kaydı bulunmuyor.</p>}</section>}
      {tab === "reports" && <section className="panel">
        {!reports.length && <p>İnceleme bekleyen bildirim bulunmuyor.</p>}
        <ul>{reports.map((row) => <li key={row.id}><h2>{row.title}</h2><p>{reportReasons[row.reason ?? ""]}</p><p>{row.details}</p>
          <div className="actions">
            <button type="button" className="primary" disabled={busy} onClick={() => void run("resolveListingReport", { reportId: row.id, decision: "resolved" })}>İncelendi olarak kapat</button>
            <button type="button" disabled={busy} onClick={() => void run("resolveListingReport", { reportId: row.id, decision: "dismissed" })}>İşlem yapmadan kapat</button>
          </div>
        </li>)}</ul>
      </section>}
    </main>
  </div>;
}
