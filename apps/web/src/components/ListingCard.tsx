import Link from "next/link";
import { formatPrice, kinds, type Listing } from "@/lib/catalog";
import { localEmulator } from "@/lib/firebase";

export default function ListingCard({ item }: { item: Listing }) {
  const boosted = item.boostedUntil && item.boostedUntil.toDate() > new Date();
  const route = "/ilan/" + encodeURIComponent(item.id);
  const photo = item.photos?.find((url) => typeof url === "string" &&
    (url.startsWith("https://") || localEmulator && url.startsWith("http://127.0.0.1:9199/")));
  return <article className="listing-card">
    <Link href={route} className={"listing-card-img" + (item.demo ? " demo-listing-image" : "")} aria-label={item.title}>
      {photo ? (
        // eslint-disable-next-line @next/next/no-img-element -- Seller images come from configured Firebase storage.
        <img src={photo} alt="" loading="lazy" referrerPolicy="no-referrer" />
      ) : !item.demo && <span aria-hidden="true">▤</span>}
      {boosted && <span className="boost-badge">Sponsorlu ilan</span>}
      {item.demo && <span className="sample-badge">Örnek ilan</span>}
    </Link>
    <div className="listing-card-body">
      <div className="card-kind">{kinds[item.kind ?? "sale"]}</div>
      <h3><Link href={route}>{item.title}</Link></h3>
      <p>{[item.dimensions, item.condition, item.quality].filter(Boolean).join(" · ")}</p>
      <p>{[item.city, item.district].filter(Boolean).join(", ")}{typeof item.quantity === "number" && " · " + item.quantity.toLocaleString("tr-TR") + " adet"}</p>
      {item.companyName && <p>{item.companyName}</p>}
      <strong>{typeof item.pricePerUnit === "number" && item.pricePerUnit > 0 ? formatPrice(item.pricePerUnit, item.currency) + " / adet" : "Teklif usulü"}</strong>
    </div>
  </article>;
}
