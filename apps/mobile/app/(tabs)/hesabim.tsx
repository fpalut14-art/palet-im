import { useState } from "react";
import { Text } from "react-native";
import { createUserWithEmailAndPassword, reload, sendEmailVerification, sendPasswordResetEmail, signInWithEmailAndPassword, signOut } from "firebase/auth";
import { Button, Field, Screen, styles } from "../../src/components";
import { auth, useAccount } from "../../src/lib/firebase";

export default function Account() {
  const { user, paid, checking } = useAccount();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState("");
  async function run(action: "login" | "register" | "logout" | "reset" | "verify") {
    if (!auth || busy) return;
    setBusy(true);
    setNote("");
    try {
      if (action === "login") await signInWithEmailAndPassword(auth, email.trim(), password);
      if (action === "register") {
        const { user } = await createUserWithEmailAndPassword(auth, email.trim(), password);
        await sendEmailVerification(user);
        setNote("E-posta doğrulama bağlantısı gönderildi.");
      }
      if (action === "logout") await signOut(auth);
      if (action === "reset") {
        await sendPasswordResetEmail(auth, email.trim());
        setNote("Adres kayıtlıysa parola sıfırlama bağlantısı gönderildi.");
      }
      if (action === "verify" && user) {
        await reload(user); await user.getIdToken(true);
        setNote(user.emailVerified ? "E-posta doğrulandı." : "E-posta doğrulaması bekleniyor.");
      }
    } catch { setNote("Hesap işlemi tamamlanamadı."); }
    finally { setBusy(false); }
  }
  return <Screen><Text style={styles.title}>Hesabım</Text>
    {checking ? <Text style={styles.text}>Oturum kontrol ediliyor…</Text> : !auth ? <Text style={styles.error}>Hesap bağlantısı yapılandırılmadı.</Text> : user ?
      <><Text style={styles.heading}>{user.displayName || user.email}</Text><Text style={styles.text}>{paid ? "Aktif üyelik" : "Üyelik etkin değil"}</Text>
        {!user.emailVerified && <Button label="E-posta doğrulamasını kontrol et" disabled={busy} onPress={() => void run("verify")} />}
        <Button label="Çıkış yap" outline disabled={busy} onPress={() => void run("logout")} /></> :
      <><Field label="E-posta" value={email} onChangeText={setEmail} keyboardType="email-address" autoCapitalize="none" autoComplete="email" />
        <Field label="Şifre" secureTextEntry value={password} onChangeText={setPassword} />
        <Button label="Giriş yap" onPress={() => void run("login")} disabled={busy || !email || !password} />
        <Button label="Üye ol" outline onPress={() => void run("register")} disabled={busy || !email || password.length < 8} />
        <Button label="Şifremi unuttum" outline onPress={() => void run("reset")} disabled={busy || !email} /></>}
    {note && <Text accessibilityLiveRegion="polite" style={styles.text}>{note}</Text>}
  </Screen>;
}
