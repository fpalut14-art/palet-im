"use client";

import Link from "next/link";
import { useEffect, useState, type FormEvent } from "react";
import { doc, getDoc, serverTimestamp, setDoc } from "firebase/firestore";
import MemberGate from "@/components/MemberGate";
import { cities } from "@/lib/catalog";
import { db } from "@/lib/firebase";

type Profile = { name: string; city: string; district: string; description: string; published: boolean };

export default function CompanyEditor() {
  return <MemberGate>{(uid) => <Form key={uid} uid={uid} />}</MemberGate>;
}

function Form({ uid }: { uid: string }) {
  const [row, setRow] = useState<Profile>();
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [note, setNote] = useState("");
  useEffect(() => {
    if (!db) return;
    let alive = true;
    getDoc(doc(db, "companies", uid)).then((result) => {
      if (alive && result.exists()) setRow(result.data() as Profile);
    }).catch((cause: { code?: string }) => { if (alive && cause.code !== "permission-denied") setError("Firma profili yüklenemedi."); })
      .finally(() => { if (alive) setLoading(false); });
    return () => { alive = false; };
  }, [uid]);

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!db || busy) return;
    const data = new FormData(event.currentTarget);
    const read = (name: string) => String(data.get(name) ?? "").trim();
    const profile: Profile = {
      name: read("name"), city: read("city"), district: read("district"), description: read("description"), published: data.has("published"),
    };
    setBusy(true);
    setError("");
    setNote("");
    try {
      await setDoc(doc(db, "companies", uid), { ...profile, updatedAt: serverTimestamp() }, { merge: true });
      setRow(profile);
      setNote("Firma profili kaydedildi.");
    } catch { setError("Firma profili kaydedilemedi."); }
    finally { setBusy(false); }
  }

  return <section className="workspace-panel">
    {loading ? <p role="status">Firma yükleniyor…</p> : <form className="form-stack" onSubmit={save}>
      <p>Yayına aldığınız firma adı, açıklama ve konum herkese açık firma dizininde görünür.</p>
      <label>Firma adı<input name="name" defaultValue={row?.name} minLength={2} maxLength={100} required /></label>
      <div className="form-grid">
        <label>Şehir<select name="city" defaultValue={row?.city ?? ""} required><option value="">Şehir seçin</option>{cities.map((city) => <option key={city}>{city}</option>)}</select></label>
        <label>İlçe<input name="district" defaultValue={row?.district} maxLength={80} /></label>
      </div>
      <label>Açıklama<textarea name="description" defaultValue={row?.description} maxLength={1500} rows={4} /></label>
      <label className="checkbox-line"><input type="checkbox" name="published" defaultChecked={row?.published} /> Firma profilini herkese açık yayınla</label>
      <div className="inline-actions"><button className="button primary" disabled={busy}>Profili kaydet</button>
        {row?.published && <Link className="button outline" href={"/firmalar/" + uid}>Yayınlanan profili aç</Link>}
      </div>
    </form>}
    {error && <p role="alert" className="error">{error}</p>}
    {note && <p role="status">{note}</p>}
  </section>;
}
