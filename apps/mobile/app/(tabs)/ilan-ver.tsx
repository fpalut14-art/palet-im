import { useState } from "react";
import { Text, View } from "react-native";
import { useRouter } from "expo-router";
import { addDoc, collection, serverTimestamp } from "firebase/firestore";
import { Button, Field, Screen, styles } from "../../src/components";
import { db, useAccount } from "../../src/lib/firebase";
import { categories, kinds, type Listing } from "../../../web/src/lib/catalog";

export default function CreateListing() {
  const router = useRouter();
  const { user, paid, checking } = useAccount();
  const [form, setForm] = useState({ title: "", description: "", dimensions: "", quantity: "", price: "", city: "", district: "" });
  const [kind, setKind] = useState<NonNullable<Listing["kind"]>>("sale");
  const [category, setCategory] = useState<string>(categories[0]);
  const [step, setStep] = useState(0);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState("");
  function field(key: keyof typeof form, title: string, numeric = false) {
    return <Field label={title} value={form[key]} onChangeText={(value) => setForm((current) => ({ ...current, [key]: value }))}
      keyboardType={numeric ? "decimal-pad" : "default"} />;
  }
  async function save() {
    if (!db || !user || busy) return;
    setBusy(true);
    setResult("");
    try {
      const { price: unitPrice, quantity, ...fields } = form;
      await addDoc(collection(db, "listings"), {
        ...fields, title: form.title.trim(), city: form.city.trim(), kind, category, quantity: Number(quantity),
        pricePerUnit: Number(unitPrice.replace(",", ".")), minimumOrder: 1,
        ownerUid: user.uid, sellerUid: user.uid, photos: [], currency: "TRY", vatIncluded: false,
        status: "pending_review", createdAt: serverTimestamp(), updatedAt: serverTimestamp(),
      });
      setResult("İlanınız incelemeye gönderildi.");
      setStep(0);
      setForm({ title: "", description: "", dimensions: "", quantity: "", price: "", city: "", district: "" });
    } catch { setResult("İlan kaydedilemedi. Alanları ve bağlantıyı kontrol edin."); }
    finally { setBusy(false); }
  }
  const amount = Number(form.quantity);
  const price = Number(form.price.replace(",", "."));
  const valid = form.title.trim().length >= 4 && form.title.length <= 120 && form.description.length <= 5000 &&
    Number.isInteger(amount) && amount >= 1 && amount <= 1000000 && Number.isFinite(price) && price >= 0 && price <= 1000000 && !!form.city.trim();
  return <Screen><Text style={styles.title}>İlan ver</Text>
    {checking && <Text style={styles.text}>Oturum kontrol ediliyor…</Text>}
    {!checking && !user && <Button label="Giriş yap" onPress={() => router.navigate("/hesabim")} />}
    {user && !paid && <Text style={styles.text}>İlan vermek için doğrulanmış e-posta ve aktif üyelik gerekir.</Text>}
    {user && paid && <>
      <Text style={styles.heading}>{["İlan türü ve kategori", "Ürün, fiyat ve konum", "Önizleme"][step]}</Text>
      {step === 0 && <><View style={styles.panel}>{Object.entries(kinds).map(([key, name]) =>
        <Button key={key} label={name} outline={kind !== key} onPress={() => setKind(key as NonNullable<Listing["kind"]>)} />)}</View>
        <View style={styles.panel}>{categories.map((name) => <Button key={name} label={name} outline={category !== name} onPress={() => setCategory(name)} />)}</View></>}
      {step === 1 && <>{field("title", "İlan başlığı")}{field("description", "Açıklama")}{field("dimensions", "Ölçü")}
        {field("quantity", "Adet", true)}{field("price", "Birim fiyat (TL)", true)}{field("city", "Şehir")}{field("district", "İlçe")}</>}
      {step === 2 && <View style={styles.panel}><Text style={styles.heading}>{form.title}</Text><Text style={styles.text}>{category} · {form.quantity} adet · {form.city}</Text>
        <Text style={styles.price}>{form.price ? form.price + " TL / adet" : "Teklif usulü"}</Text><Text style={styles.text}>{form.description}</Text></View>}
      {step > 0 && <Button label="Geri" outline disabled={busy} onPress={() => setStep(step - 1)} />}
      <Button label={step === 2 ? "İncelemeye gönder" : "Devam et"} disabled={busy || step === 1 && !valid} onPress={() => step === 2 ? void save() : setStep(step + 1)} />
    </>}
    {result && <Text style={styles.text}>{result}</Text>}
  </Screen>;
}
