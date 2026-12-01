"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { reload, sendEmailVerification, signOut } from "firebase/auth";
import { collection, doc, onSnapshot, query, serverTimestamp, updateDoc, where } from "firebase/firestore";
import MemberGate from "@/components/MemberGate";
import { auth, db } from "@/lib/firebase";
import { listingStatuses, type Listing } from "@/lib/catalog";
import { useMembership, useSession } from "@/lib/session";

export default function Account() {
  return <MemberGate paid={false}>{(uid) => <AccountData key={uid} uid={uid} />}</MemberGate>;
}

function AccountData({ uid }: { uid: string }) {
  const { user } = useSession();
  const { member } = useMembership(uid);
  const [items, setItems] = useState<Listing[]>([]);
  const [favorites, setFavorites] = useState<string[]>([]);
  const [listingError, setListingError] = useState("");
  const [note, setNote] = useState("");
  const [verified, setVerified] = useState(false);
  useEffect(() => {
    if (!db) return;
    const first = onSnapshot(query(collection(db, "listings"), where("ownerUid", "==", uid)),
      (snap) => setItems(snap.docs.map((item) => ({ ...item.data(), id: item.id }) as Listing)),
      () => setListingError("İlanlar alınamadı."));
    const second = onSnapshot(collection(db, "users", uid, "favorites"), (snap) => setFavorites(snap.docs.map((item) => item.id)),
      () => setListingError("Favoriler alınamadı."));
    return () => { first(); second(); };
  }, [uid]);

  async function verify(resend: boolean) {
    if (!user) return;
    try {
      if (resend) { await sendEmailVerification(user); setNote("Doğrulama bağlantısı gönderildi."); }
      else {
        await reload(user);
        await user.getIdToken(true);
        setVerified(user.emailVerified);
        setNote(user.emailVerified ? "E-posta doğrulandı." : "E-posta doğrulaması bekleniyor.");
      }
    } catch { setNote("Doğrulama işlemi tamamlanamadı."); }
  }
  return <>
    <section className="workspace-panel">
      <h2>{user?.displayName || user?.email || "Üyelik bilgileri"}</h2>
      <p>{user?.emailVerified || verified ? "E-posta doğrulandı" : "E-posta doğrulaması bekleniyor"} · {member?.membershipStatus === "active" ? "Aktif üyelik" : "Üyelik aktif değil"}</p>
      <div className="workspace-links">
        <Link className="button primary" href="/ilan-ver">İlan ver</Link><Link className="button outline" href="/mesajlar">Mesajlar</Link>
        <Link className="button outline" href="/ticaret">Teklifler ve siparişler</Link><Link className="button outline" href="/isletme">Stok ve CRM</Link>
        <Link className="button outline" href="/odeme">Üyeliğim</Link>
        <Link className="button outline" href="/bildirimler">Bildirimler</Link>
        <Link className="button outline" href="/firma-yonetimi">Firma yönetimi</Link>
        <button className="button outline" onClick={() => { if (auth) void signOut(auth).catch(() => setNote("Oturum kapatılamadı.")); }}>Çıkış yap</button>
      </div>
      {!(user?.emailVerified || verified) && <div className="inline-actions">
        <button className="button outline" onClick={() => void verify(true)}>Doğrulama e-postası gönder</button>
        <button className="button outline" onClick={() => void verify(false)}>Doğrulamayı kontrol et</button>
      </div>}
      {note && <p role="status">{note}</p>}
    </section>
    <section className="workspace-panel">
      <h2>İlanlarım</h2>
      {listingError && <p role="alert" className="error">{listingError}</p>}
      {items.length ? <ul className="record-list">{items.map((item) => <li key={item.id}>
        <strong>{item.title}</strong><p>{listingStatuses[item.status ?? ""] ?? "Durum bilinmiyor"}</p>
        {item.status === "rejected" && <p>{item.moderationReason}</p>}
        {["draft", "rejected"].includes(item.status ?? "") && <Link className="text-link" href={"/ilan-ver?taslak=" + item.id}>Düzenle</Link>}
        {item.status === "active" && <Link className="text-link" href={"/ilan/" + item.id}>İlanı aç</Link>}
        {["paused", "active"].includes(item.status ?? "") && <button className="button outline" type="button" onClick={() => {
          if (!db) return;
          void updateDoc(doc(db, "listings", item.id), { status: item.status === "active" ? "paused" : "pending_review", updatedAt: serverTimestamp() })
            .catch(() => setListingError("İlan durumu güncellenemedi."));
        }}>{item.status === "active" ? "Duraklat" : "İncelemeye gönder"}</button>}
      </li>)}</ul> : <p>Henüz hesabınıza ait ilan yok.</p>}
    </section>
    <section className="workspace-panel"><h2>Favorilerim</h2>
      {favorites.length ? <ul className="record-list">{favorites.map((id) => <li key={id}><Link className="text-link" href={"/ilan/" + id}>İlanı aç · {id.slice(0, 8)}</Link></li>)}</ul> : <p>Favoriye eklenen ilan bulunmuyor.</p>}
    </section>
  </>;
}
