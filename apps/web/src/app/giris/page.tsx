"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { sendPasswordResetEmail, signInWithEmailAndPassword } from "firebase/auth";
import { auth, localEmulator } from "@/lib/firebase";

export default function Login() {
  const router = useRouter();
  const [reset, setReset] = useState(false);
  const [note, setNote] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!auth || busy) return;
    const data = new FormData(event.currentTarget);
    const email = String(data.get("email")).trim();
    setBusy(true);
    setError("");
    setNote("");
    try {
      if (reset) {
        await sendPasswordResetEmail(auth, email);
        setNote("Adres kayıtlıysa parola sıfırlama bağlantısı gönderildi.");
      } else {
        await signInWithEmailAndPassword(auth, email, String(data.get("password")));
        router.push("/hesabim");
      }
    } catch { setError(reset ? "Sıfırlama isteği gönderilemedi. Daha sonra tekrar deneyin." : "Giriş başarısız. E-posta ve şifrenizi kontrol edin."); }
    finally { setBusy(false); }
  }
  return <main className="auth-wrap"><Link className="brand" href="/">PALET<span>ÇİM</span></Link>
    <section className="auth-card">
      <h1>{reset ? "Şifrenizi sıfırlayın" : "Hesabınıza giriş yapın"}</h1>
      {!auth && <p className="notice">Firebase Auth bağlantısı yapılandırılmadı.</p>}
      {localEmulator && <p className="notice">Yerel örnek hesap: alici@paletcim.example · Paletcim-Demo-2026!</p>}
      <form className="form-stack" onSubmit={submit}>
        <label>E-posta<input name="email" type="email" autoComplete="email" required /></label>
        {!reset && <label>Şifre<input name="password" type="password" autoComplete="current-password" required /></label>}
        {error && <p className="error" role="alert">{error}</p>}
        {note && <p className="notice" role="status">{note}</p>}
        <button className="button primary full" disabled={busy || !auth}>{reset ? "Sıfırlama bağlantısı gönder" : "Giriş yap"}</button>
      </form>
      <div className="workspace-links">
        <button type="button" className="text-link" onClick={() => { setReset(!reset); setError(""); setNote(""); }}>{reset ? "Girişe dön" : "Şifremi unuttum"}</button>
        {!reset && <Link href="/uye-ol">Hesap oluştur</Link>}
      </div>
    </section></main>;
}
