"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { collection, doc, getDoc, serverTimestamp, setDoc, updateDoc } from "firebase/firestore";
import { getDownloadURL, ref, uploadBytes } from "firebase/storage";
import MemberGate from "@/components/MemberGate";
import { categories, cities, formatPrice, kinds, type Listing } from "@/lib/catalog";
import { db, localEmulator, storage } from "@/lib/firebase";
import { invoke, readableError } from "@/lib/session";

const steps = ["İlan türü", "Ürün özellikleri", "Ticari bilgiler", "Konum ve teslimat", "Fotoğraflar", "Önizleme"];
const imageTypes = ["image/jpeg", "image/png", "image/webp"];
type Draft = {
  kind: keyof typeof kinds; title: string; category: string; dimensions: string; condition: string; quality: string;
  description: string; quantity: number; minimumOrder: number; pricePerUnit: number; vatIncluded: boolean;
  city: string; district: string; delivery: string; deliveryTime: string; photos: string[];
};

export default function ListingWizard({ kind, draft }: { kind?: string; draft?: string }) {
  return <MemberGate>{(uid) => <Wizard key={uid + (draft ?? "")} uid={uid} kind={kind} draft={draft} />}</MemberGate>;
}

function Wizard({ uid, kind, draft }: { uid: string; kind?: string; draft?: string }) {
  const [form, setForm] = useState<Draft>({
    kind: kind && Object.hasOwn(kinds, kind) ? kind as Draft["kind"] : "sale",
    title: "", category: kind === "transport_request" || kind === "transport" ? "Nakliye" : categories[0], dimensions: "", condition: "Sıfır", quality: "",
    description: "", quantity: 100, minimumOrder: 1, pricePerUnit: 0, vatIncluded: false,
    city: "", district: "", delivery: "", deliveryTime: "", photos: [],
  });
  const [step, setStep] = useState(0);
  const [listingId, setListingId] = useState(draft);
  const [files, setFiles] = useState<File[]>([]);
  const [status, setStatus] = useState(draft ? "loading" : "");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [suggestion, setSuggestion] = useState("");
  const aiEnabled = !localEmulator && process.env.NEXT_PUBLIC_AI_LISTING_SUGGESTIONS === "true";

  useEffect(() => {
    if (!draft || !db) return;
    if (!/^[A-Za-z0-9_-]{1,150}$/.test(draft)) {
      queueMicrotask(() => setStatus("unavailable"));
      return;
    }
    let mounted = true;
    getDoc(doc(db, "listings", draft)).then((document) => {
      if (!mounted) return;
      const data = document.data() as (Listing & { deliveryTime?: string }) | undefined;
      if (!data || data.ownerUid !== uid || !["draft", "rejected"].includes(data.status ?? "")) {
        setStatus("unavailable");
        return;
      }
      setForm((previous) => ({
        ...previous, kind: data.kind ?? "sale", title: data.title, category: data.category, dimensions: data.dimensions ?? "",
        condition: data.condition ?? "Sıfır", quality: data.quality ?? "", description: data.description ?? "",
        quantity: data.quantity ?? 100, minimumOrder: data.minimumOrder ?? 1, pricePerUnit: data.pricePerUnit ?? 0,
        vatIncluded: data.vatIncluded ?? false, city: data.city ?? "", district: data.district ?? "",
        delivery: data.delivery ?? "", deliveryTime: data.deliveryTime ?? "", photos: data.photos ?? [],
      }));
      setStatus("");
    }).catch(() => { if (mounted) setStatus("unavailable"); });
    return () => { mounted = false; };
  }, [draft, uid]);

  function update<Key extends keyof Draft>(key: Key, value: Draft[Key]) {
    setForm((current) => ({ ...current, [key]: value }));
  }

  async function suggest() {
    if (!listingId || busy) return;
    setBusy(true);
    setError("");
    setSuggestion("");
    try {
      const result = await invoke<{ text: string }>("suggestListingDescription", { listingId });
      setSuggestion(result.text);
    } catch (cause) { setError(readableError(cause)); }
    finally { setBusy(false); }
  }

  function cover(index: number) {
    if (!files[index]) return;
    setFiles((rows) => [rows[index], ...rows.filter((_, row) => row !== index)]);
  }

  async function save(publish: boolean) {
    if (!db || busy) return;
    setBusy(true);
    setError("");
    try {
      const listing = listingId ? doc(db, "listings", listingId) : doc(collection(db, "listings"));
      const values = { ...form, title: form.title.trim(), currency: "TRY", status: "draft", updatedAt: serverTimestamp() };
      if (listingId) await updateDoc(listing, values);
      else {
        await setDoc(listing, { ...values, ownerUid: uid, sellerUid: uid, createdAt: serverTimestamp() });
        setListingId(listing.id);
      }
      if (files.length) {
        if (!storage) throw new Error("Fotoğraf depolama bağlantısı yapılandırılmadı.");
        const uploaded = [...form.photos];
        for (const file of files) {
          const target = ref(storage, "listingPhotos/" + listing.id + "/" + crypto.randomUUID());
          await uploadBytes(target, file, { contentType: file.type });
          uploaded.push(await getDownloadURL(target));
          await updateDoc(listing, { photos: uploaded, updatedAt: serverTimestamp() });
          update("photos", [...uploaded]);
          setFiles((remaining) => remaining.slice(1));
        }
      }
      if (publish) await updateDoc(listing, { status: "pending_review", updatedAt: serverTimestamp() });
      setStatus(publish ? "submitted" : "saved");
    } catch (cause) {
      setError(readableError(cause));
    } finally {
      setBusy(false);
    }
  }

  function next(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    if (step === 2 && form.minimumOrder > form.quantity) {
      setError("Minimum sipariş adedi mevcut adedi aşamaz.");
      return;
    }
    if (step < steps.length - 1) setStep(step + 1);
    else void save(true);
  }

  if (status === "loading") return <p role="status">Taslak yükleniyor…</p>;
  if (status === "unavailable") return <p role="alert">Düzenlenebilir taslak bulunamadı.</p>;
  if (status === "submitted") return <section className="workspace-panel"><h2>İlanınız incelemeye gönderildi</h2><Link className="button outline" href="/hesabim">İlanlarımı gör</Link></section>;
  return <section className="workspace-panel">
    <p className="step-label">{step + 1} / {steps.length} · {steps[step]}</p>
    <form className="form-stack" onSubmit={next}>
      {step === 0 && <label>İlan türü<select value={form.kind} onChange={(e) => update("kind", e.target.value as Draft["kind"])}>{Object.entries(kinds).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></label>}
      {step === 1 && <>
        <label>İlan başlığı<input value={form.title} onChange={(e) => update("title", e.target.value)} minLength={4} maxLength={120} required /></label>
        <div className="form-grid"><label>Kategori<select value={form.category} onChange={(e) => update("category", e.target.value)}>{categories.map((value) => <option key={value}>{value}</option>)}</select></label>
          <label>Ölçü<input value={form.dimensions} onChange={(e) => update("dimensions", e.target.value)} maxLength={40} placeholder="80×120 cm" /></label>
          <label>Durum<select value={form.condition} onChange={(e) => update("condition", e.target.value)}><option>Sıfır</option><option>İkinci el</option><option>Tamirli</option><option>Hurda</option></select></label>
          <label>Kalite<input value={form.quality} onChange={(e) => update("quality", e.target.value)} maxLength={50} /></label></div>
        <label>Açıklama<textarea value={form.description} onChange={(e) => update("description", e.target.value)} maxLength={5000} rows={4} /></label>
        {aiEnabled && listingId && <>
          <button className="button outline" type="button" disabled={busy} onClick={() => void suggest()}>Kayıtlı taslaktan açıklama öner</button>
          {suggestion && <div className="workspace-panel"><p>{suggestion}</p>
            <button type="button" className="button outline" onClick={() => { update("description", suggestion); setSuggestion(""); }}>Öneriyi açıklamaya ekle</button></div>}
        </>}
      </>}
      {step === 2 && <>
        <div className="form-grid"><label>Adet<input type="number" value={form.quantity} onChange={(e) => update("quantity", e.target.valueAsNumber || 0)} min={1} max={1000000} required /></label>
          <label>Minimum sipariş<input type="number" value={form.minimumOrder} onChange={(e) => update("minimumOrder", e.target.valueAsNumber || 0)} min={1} max={form.quantity} required /></label>
          <label>Birim fiyat (TL)<input type="number" value={form.pricePerUnit} onChange={(e) => update("pricePerUnit", e.target.valueAsNumber || 0)} min={0} max={1000000} step=".01" required /></label></div>
        <label><input type="checkbox" checked={form.vatIncluded} onChange={(e) => update("vatIncluded", e.target.checked)} /> KDV dahil</label>
        <p>Tahmini ürün bedeli {form.pricePerUnit ? formatPrice(form.quantity * form.pricePerUnit) : "teklif usulü"}</p>
      </>}
      {step === 3 && <div className="form-grid">
        <label>Şehir<select value={form.city} onChange={(e) => update("city", e.target.value)} required><option value="">Şehir seçin</option>{cities.map((value) => <option key={value}>{value}</option>)}</select></label>
        <label>İlçe<input value={form.district} onChange={(e) => update("district", e.target.value)} maxLength={80} /></label>
        <label>Teslimat<input value={form.delivery} onChange={(e) => update("delivery", e.target.value)} maxLength={200} placeholder="Örn. depodan teslim" /></label>
        <label>Hazırlık süresi<input value={form.deliveryTime} onChange={(e) => update("deliveryTime", e.target.value)} maxLength={80} /></label>
      </div>}
      {step === 4 && <>
        <label>Fotoğraflar<input type="file" accept={imageTypes.join(",")} multiple onChange={(e) => {
          const selected = Array.from(e.target.files ?? []);
          if (selected.length + form.photos.length > 8 || selected.some((file) => !imageTypes.includes(file.type) || file.size >= 8 * 1024 * 1024)) {
            setError("En fazla 8 JPEG, PNG veya WebP fotoğraf seçin. Her dosya 8 MB altında olmalıdır.");
            e.target.value = "";
            setFiles([]);
          } else { setFiles(selected); setError(""); }
        }} /></label><p>{form.photos.length} yüklenmiş, {files.length} yeni fotoğraf</p>
        {files.length > 0 && <ol className="record-list">{files.map((file, index) => <li key={file.name + ":" + index}>
          {file.name}{form.photos.length === 0 && (index === 0 ? " · Kapak" :
            <button type="button" className="button outline" onClick={() => cover(index)}>Kapak seç</button>)}
        </li>)}</ol>}
      </>}
      {step === 5 && <div className="workspace-panel"><h2>{form.title}</h2><p>{kinds[form.kind]} · {form.category} · {form.dimensions}</p><p>{form.description}</p><p>{form.city} · {form.district} · {form.quantity} adet</p><p>{form.pricePerUnit ? formatPrice(form.pricePerUnit) + " / adet" : "Teklif usulü"} · {form.vatIncluded ? "KDV dahil" : "KDV hariç"}</p></div>}
      {error && <p className="error" role="alert">{error}</p>}
      {status === "saved" && !error && <p role="status">Taslak kaydedildi.</p>}
      <div className="inline-actions">
        {step > 0 && <button className="button outline" type="button" disabled={busy} onClick={() => { setError(""); setStep(step - 1); }}>Geri</button>}
        {step >= 4 && <button className="button outline" type="button" disabled={busy} onClick={() => void save(false)}>Taslak kaydet</button>}
        <button className="button primary" disabled={busy}>{busy ? "Kaydediliyor…" : step === 5 ? "İncelemeye gönder" : "Devam et"}</button>
      </div>
    </form>
  </section>;
}
