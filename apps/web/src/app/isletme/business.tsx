"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { addDoc, collection, doc, limit, onSnapshot, query, serverTimestamp, updateDoc } from "firebase/firestore";
import MemberGate from "@/components/MemberGate";
import { formatPrice } from "@/lib/catalog";
import { db } from "@/lib/firebase";
import { invoke, readableError } from "@/lib/session";

const labels = { potential: "Potansiyel", contacted: "Görüşüldü", offered: "Teklif verildi", negotiation: "Pazarlık", active: "Aktif müşteri", inactive: "Pasif müşteri" };
type Row = { id: string; name?: string; title?: string; city?: string; warehouseName?: string; sku?: string; quantity?: number;
  direction?: "in" | "out"; type?: "income" | "expense"; amountKurus?: number; status?: keyof typeof labels };
const paths = ["warehouses", "inventory", "movements", "customers", "finance"] as const;
type Records = Record<(typeof paths)[number], Row[]>;

export default function Business() {
  return <MemberGate>{(uid) => <BusinessData key={uid} uid={uid} />}</MemberGate>;
}

function BusinessData({ uid }: { uid: string }) {
  const [records, setRecords] = useState<Records>({ warehouses: [], inventory: [], movements: [], customers: [], finance: [] });
  const [tab, setTab] = useState("stock");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const operation = useRef<{ payload: string; id: string }>(null);

  useEffect(() => {
    if (!db) return;
    const database = db;
    const cancel = paths.map((path) => onSnapshot(query(collection(database, "business", uid, path), limit(250)), (snap) => {
      setRecords((rows) => ({ ...rows, [path]: snap.docs.map((row) => ({ ...row.data(), id: row.id }) as Row) }));
    }, () => setError("İşletme kayıtları yüklenemedi.")));
    return () => cancel.forEach((unsubscribe) => unsubscribe());
  }, [uid]);

  async function submit(event: FormEvent<HTMLFormElement>, action: string) {
    event.preventDefault();
    if (busy || !db) return;
    const form = event.currentTarget;
    const data = new FormData(form);
    const value = (key: string) => String(data.get(key) ?? "").trim();
    const payload = JSON.stringify([action, ...data.entries()]);
    if (operation.current?.payload !== payload) operation.current = { payload, id: crypto.randomUUID() };
    const operationId = operation.current.id;
    setBusy(true);
    setError("");
    setNotice("");
    try {
      if (action === "warehouse") await invoke("createWarehouse", { name: value("name"), city: value("city") });
      if (action === "stock") await invoke("recordStockMovement", {
        operationId, warehouseId: value("warehouseId"), name: value("name"), sku: value("sku"), direction: value("direction"), quantity: Number(value("quantity")),
      });
      if (action === "finance") await invoke("recordFinancialEntry", {
        operationId, title: value("title"), type: value("type"), amountKurus: Math.round(Number(value("amount")) * 100),
      });
      if (action === "customer") await addDoc(collection(db, "business", uid, "customers"), {
        name: value("name"), contact: value("contact"), phone: value("phone"), email: value("email"),
        city: value("city"), notes: value("notes"), status: "potential", updatedAt: serverTimestamp(),
      });
      form.reset();
      operation.current = null;
      setNotice("Kayıt kaydedildi.");
    } catch (cause) { setError(readableError(cause)); }
    finally { setBusy(false); }
  }

  async function customerStatus(id: string, status: string) {
    if (!db) return;
    try { await updateDoc(doc(db, "business", uid, "customers", id), { status, updatedAt: serverTimestamp() }); }
    catch { setError("Müşteri durumu güncellenemedi."); }
  }

  function exportInventory() {
    const escaped = (value: string) => '"' + (/^[=+\-@\t\r\n]/.test(value.trimStart()) ? "'" : "") + value.replaceAll('"', '""') + '"';
    const rows = records.inventory.map((row) => [row.sku ?? "", row.name ?? "", row.warehouseName ?? "", String(row.quantity ?? 0)].map(escaped).join(","));
    const url = URL.createObjectURL(new Blob(["\uFEFFÜrün kodu,Ürün,Depo,Adet\r\n", rows.join("\r\n")], { type: "text/csv;charset=utf-8" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = "paletcim-stok.csv";
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  const total = records.finance.reduce((sum, row) => sum + (row.type === "income" ? 1 : -1) * (row.amountKurus ?? 0), 0);
  return <>
    <nav className="workspace-links" aria-label="İşletme modülleri">{[["stock", "Depo ve stok"], ["customers", "Müşteriler"], ["finance", "Gelir ve gider"]].map(([id, title]) =>
      <button type="button" className={tab === id ? "button primary" : "button outline"} key={id} aria-pressed={tab === id} onClick={() => setTab(id)}>{title}</button>)}</nav>
    <p className="small-note">Her bölümde en fazla 250 kayıt gösterilir.</p>
    {error && <p role="alert" className="error">{error}</p>}{notice && <p role="status">{notice}</p>}
    {tab === "stock" && <>
      <div className="workspace-grid"><section className="workspace-panel"><h2>Depo ekle</h2>
        <form className="form-stack" onSubmit={(e) => void submit(e, "warehouse")}><label>Depo adı<input name="name" maxLength={120} required /></label><label>Şehir<input name="city" maxLength={80} required /></label><button className="button primary" disabled={busy}>Depo ekle</button></form>
        <ul className="record-list">{records.warehouses.map((row) => <li key={row.id}>{row.name} · {row.city}</li>)}</ul>
      </section><section className="workspace-panel"><h2>Stok hareketi</h2>
        {!records.warehouses.length ? <p>Stok hareketi için önce bir depo ekleyin.</p> : <form className="form-stack" onSubmit={(e) => void submit(e, "stock")}>
          <label>Depo<select name="warehouseId">{records.warehouses.map((row) => <option value={row.id} key={row.id}>{row.name}</option>)}</select></label>
          <div className="form-grid"><label>Ürün kodu<input name="sku" maxLength={60} required /></label><label>Ürün adı<input name="name" maxLength={120} required /></label>
          <label>Hareket<select name="direction"><option value="in">Stok girişi</option><option value="out">Stok çıkışı</option></select></label>
          <label>Adet<input name="quantity" type="number" min={1} max={1000000} required /></label></div>
          <button className="button primary" disabled={busy}>Hareketi kaydet</button>
        </form>}
      </section></div>
      <section className="workspace-panel"><h2>Stok durumu</h2>{records.inventory.length ? <>
        <button className="button outline" type="button" onClick={exportInventory}>CSV dışa aktar</button>
        <ul className="record-list">{records.inventory.map((row) => <li key={row.id}><strong>{row.name}</strong><p>{row.sku} · {row.warehouseName} · {row.quantity} adet</p></li>)}</ul>
      </> : <p>Stok kaydı bulunmuyor.</p>}</section>
      <section className="workspace-panel"><h2>Hareket geçmişi</h2>{records.movements.length ? <ul className="record-list">{records.movements.map((row) => <li key={row.id}>
        {row.name} · {row.warehouseName} · {row.direction === "in" ? "+" : "−"}{row.quantity} adet
      </li>)}</ul> : <p>Henüz stok hareketi bulunmuyor.</p>}</section>
    </>}
    {tab === "customers" && <div className="workspace-grid">
      <section className="workspace-panel"><h2>Müşteri ekle</h2>
        <form className="form-stack" onSubmit={(e) => void submit(e, "customer")}>
          <label>Firma adı<input name="name" maxLength={120} required /></label><label>Yetkili<input name="contact" maxLength={120} /></label>
          <label>Telefon<input name="phone" type="tel" maxLength={40} /></label><label>E-posta<input name="email" type="email" maxLength={254} /></label>
          <label>Şehir<input name="city" maxLength={80} /></label><label>Notlar<textarea name="notes" maxLength={1500} /></label>
          <button className="button primary" disabled={busy}>Müşteri ekle</button>
        </form>
      </section><section className="workspace-panel"><h2>Müşteriler</h2>
        {!records.customers.length && <p>Müşteri kaydı bulunmuyor.</p>}
        <ul className="record-list">{records.customers.map((row) => <li key={row.id}><strong>{row.name}</strong><p>{row.city}</p>
          <label className="form-stack">Durum<select value={row.status ?? "potential"} onChange={(e) => void customerStatus(row.id, e.target.value)}>{Object.entries(labels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></label></li>)}</ul>
      </section>
    </div>}
    {tab === "finance" && <div className="workspace-grid">
      <section className="workspace-panel"><h2>Ticari hareket ekle</h2><p>İşletme içi gelir ve gider takibi.</p>
        <form className="form-stack" onSubmit={(e) => void submit(e, "finance")}>
          <label>Açıklama<input name="title" maxLength={120} required /></label><label>Hareket<select name="type"><option value="income">Gelir</option><option value="expense">Gider</option></select></label>
          <label>Tutar (TL)<input name="amount" type="number" min=".01" max={100000000} step=".01" required /></label><button className="button primary" disabled={busy}>Hareketi kaydet</button>
        </form>
      </section><section className="workspace-panel"><h2>Finans hareketleri</h2><p>Gösterilen kayıtların net toplamı {formatPrice(total / 100)}</p>
        {!records.finance.length && <p>Finans kaydı bulunmuyor.</p>}
        <ul className="record-list">{records.finance.map((row) => <li key={row.id}>{row.title} · {row.type === "income" ? "+" : "−"}{formatPrice((row.amountKurus ?? 0) / 100)}</li>)}</ul>
      </section>
    </div>}
  </>;
}

