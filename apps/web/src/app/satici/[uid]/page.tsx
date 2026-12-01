"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import MemberGate from "@/components/MemberGate";
import SiteHeader from "@/components/SiteHeader";
import { invoke } from "@/lib/session";

type Profile = { companyName: string; description: string; city: string; district: string; verified: boolean };

export default function SellerProfilePage() {
  const { uid } = useParams<{ uid: string }>();
  return <><SiteHeader /><main className="container workspace">
    <h1>Satıcı profili</h1><p><Link className="text-link" href={"/firmalar/" + encodeURIComponent(uid)}>Herkese açık firma sayfası</Link></p>
    <MemberGate>{(visitor) => <Seller key={uid + visitor} uid={uid} />}</MemberGate>
  </main></>;
}

function Seller({ uid }: { uid: string }) {
  const [profile, setProfile] = useState<Profile | null>();
  const [error, setError] = useState("");
  useEffect(() => {
    let alive = true;
    invoke<Profile | null>("sellerSummary", { sellerUid: uid })
      .then((info) => { if (alive) setProfile(info); })
      .catch(() => { if (alive) setError("Satıcı bilgileri şu anda alınamıyor."); });
    return () => { alive = false; };
  }, [uid]);
  return <section className="workspace-panel">
    {error ? <p className="error" role="alert">{error}</p> : profile === undefined ? <p role="status">Satıcı bilgileri yükleniyor…</p> :
      profile ? <><h2>{profile.companyName || "Firma profili"}</h2>
        <p>{[profile.city, profile.district].filter(Boolean).join(", ")}{profile.verified && " · Doğrulanmış firma"}</p>
        <p>{profile.description || "Firma açıklaması eklenmemiş."}</p></> : <p>Bu satıcıya ait üye profili bulunamadı.</p>}
  </section>;
}
