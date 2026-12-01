"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { collection, limit, onSnapshot, orderBy, query, where, type Timestamp } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { useClock } from "@/lib/session";

type Campaign = {
  id: string; title: string; subtitle?: string; imageUrl?: string; targetUrl?: string; buttonLabel?: string;
  startsAt?: Timestamp; endsAt?: Timestamp; placement?: string; kind?: "announcement" | "advertisement";
};

export default function CampaignCarousel({ placement = "home-slider" }: { placement?: string }) {
  const [items, setItems] = useState<Campaign[]>([]);
  const [active, setActive] = useState(0);
  const now = useClock();
  useEffect(() => {
    if (!db) return;
    return onSnapshot(query(collection(db, "campaigns"), where("status", "==", "active"), orderBy("priority", "desc"), limit(24)),
      (snap) => setItems(snap.docs.map((row) => ({ ...row.data(), id: row.id }) as Campaign)),
      () => setItems([]));
  }, []);
  const current = items.filter((item) => (!item.placement || item.placement === placement) &&
    (!item.startsAt || item.startsAt.toMillis() <= now) && (!item.endsAt || item.endsAt.toMillis() > now));
  if (!current.length) return null;
  const campaign = current[active % current.length];
  const target = campaign.targetUrl ?? "";
  const href = /^\/(?![/\\])/.test(target) || /^https:\/\//.test(target) ? target : "/ilanlar";
  const image = campaign.imageUrl && /^https:\/\/[^"()\\\s]+$/.test(campaign.imageUrl) ? campaign.imageUrl : "";
  const style = image ? { backgroundImage: 'linear-gradient(90deg,#112318ef,#1123188a),url("' + image + '")' } : undefined;
  return <section className="campaign-wrap container" aria-label="Öne çıkan kampanyalar">
    <article className="campaign-slide" style={style}>
      <div><span className="eyebrow">{campaign.kind === "advertisement" ? "Sponsorlu" : "Duyuru"}</span>
        <h2>{campaign.title}</h2><p>{campaign.subtitle}</p><Link className="button white-button" href={href}>{campaign.buttonLabel || "İncele"}</Link>
      </div>
      {current.length > 1 && <div className="campaign-controls">
        <button type="button" aria-label="Önceki kampanya" onClick={() => setActive((n) => (n + current.length - 1) % current.length)}>‹</button>
        <button type="button" aria-label="Sonraki kampanya" onClick={() => setActive((n) => (n + 1) % current.length)}>›</button>
      </div>}
    </article>
  </section>;
}
