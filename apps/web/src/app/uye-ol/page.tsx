"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { createUserWithEmailAndPassword, sendEmailVerification, updateProfile, type User } from "firebase/auth";
import { doc, serverTimestamp, setDoc } from "firebase/firestore";
import { auth, db, localEmulator } from "@/lib/firebase";
import { cities } from "@/lib/catalog";

const accounts = { user: "Bireysel", trader: "Palet alım-satım firması", manufacturer: "Palet üreticisi", factory: "Fabrika",
  transporter: "Nakliyeci", supplier: "Hammadde tedarikçisi", warehouse: "Depo işletmesi" };

export default function Join() {
  const [error, setError] = useState("");
  const [created, setCreated] = useState<User | null>(null);
  const [busy, setBusy] = useState(false);
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!auth || !db || busy) return;
    const database = db;
    const fields = new FormData(event.currentTarget);
    const field = (name: string) => String(fields.get(name) ?? "").trim();
    setBusy(true);
    setError("");
    let user: User;
    try {
      ({ user } = await createUserWithEmailAndPassword(auth, field("email"), String(fields.get("password"))));
    } catch {
      setError("Hesap oluşturulamadı. Bilgileri kontrol edin veya mevcut hesabınızla giriş yapın.");
      setBusy(false);
      return;
    }
    setCreated(user);
    try {
      await Promise.all([
        setDoc(doc(database, "accountProfiles", user.uid), {
          fullName: field("fullName"), phone: field("phone"), city: field("city"), district: field("district"),
          companyName: field("companyName"), accountType: field("accountType"), marketingOptIn: fields.has("marketing"),
          acceptedTermsAt: serverTimestamp(), privacyNoticeAt: serverTimestamp(),
        }),
        updateProfile(user, { displayName: field("fullName") }),
        sendEmailVerification(user),
      ]);
    } catch { setError("Hesabınız açıldı. Profil kaydı veya e-posta gönderimi tamamlanamadı. Hesabım sayfasından doğrulama bağlantısını yeniden isteyebilirsiniz."); }
    finally { setBusy(false); }
  }
  return <main className="auth-wrap"><Link className="brand" href="/">PALET<span>ÇİM</span></Link><section className="auth-card">
    {created ? <><h1>E-posta adresinizi doğrulayın</h1><p>Doğrulama bağlantısını açtıktan sonra Hesabım sayfasından durumunuzu kontrol edin.</p>
      {localEmulator && <p className="notice">Yerel demo doğrulama bağlantısını Firebase Emulator Suite Authentication kayıtlarında görebilirsiniz.</p>}
      {error && <p className="error" role="alert">{error}</p>}
      <Link className="button primary full" href="/hesabim">Hesabım</Link></> :
      <><h1>PALETÇİM hesabı oluşturun</h1><p className="muted">İlanları keşfetmek ücretsizdir. Mesajlaşma, teklif ve ilan verme için aktif ticari üyelik gerekir.</p>
        <form className="form-stack" onSubmit={submit}>
          <label>Hesap türü<select name="accountType">{Object.entries(accounts).map(([id, label]) => <option key={id} value={id}>{label}</option>)}</select></label>
          <label>Ad soyad<input name="fullName" autoComplete="name" maxLength={120} required /></label>
          <label>Firma adı<input name="companyName" autoComplete="organization" maxLength={120} /></label>
          <div className="form-grid"><label>Şehir<select name="city" required><option value="">Şehir seçin</option>{cities.map((city) => <option key={city}>{city}</option>)}</select></label>
            <label>İlçe<input name="district" maxLength={80} /></label></div>
          <label>Telefon<input name="phone" type="tel" autoComplete="tel" maxLength={30} required /></label>
          <label>E-posta<input name="email" type="email" autoComplete="email" required /></label>
          <label>Şifre<input name="password" type="password" autoComplete="new-password" minLength={8} required /></label>
          <label className="checkbox-line"><input name="terms" type="checkbox" required /><span><Link href="/sozlesmeler">Kullanım koşullarını</Link> kabul ediyorum.</span></label>
          <label className="checkbox-line"><input name="privacy" type="checkbox" required /><span><Link href="/gizlilik">KVKK aydınlatma metnini</Link> okudum.</span></label>
          <label className="checkbox-line"><input name="marketing" type="checkbox" /><span>Ticari elektronik ileti almayı kabul ediyorum.</span></label>
          {!db && <p className="notice">Üyelik bağlantısı yapılandırılmadı.</p>}
          {error && <p className="error" role="alert">{error}</p>}
          <button className="button primary full" disabled={busy || !auth || !db}>{busy ? "Hesap oluşturuluyor…" : "Hesap oluştur"}</button>
        </form><p className="center">Zaten hesabınız var mı? <Link href="/giris">Giriş yap</Link></p>
      </>}
  </section></main>;
}
