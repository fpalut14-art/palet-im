import type { Metadata } from "next";
import ListingDetail from "./detail";

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  const canonical = process.env.NEXT_PUBLIC_SITE_URL;
  const href = "/ilan/" + encodeURIComponent(id);
  return { title: "Palet ilanı | PALETÇİM", ...(canonical ? { alternates: { canonical: new URL(href, canonical) } } : {}) };
}

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <ListingDetail id={id} key={id} />;
}
