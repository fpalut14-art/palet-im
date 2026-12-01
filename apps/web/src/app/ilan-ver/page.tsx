import SiteHeader from "@/components/SiteHeader";
import ListingWizard from "./wizard";
export const metadata = { title: "İlan ver | PALETÇİM", robots: { index: false, follow: false } };

export default async function Page({ searchParams }: { searchParams: Promise<{ tur?: string; taslak?: string }> }) {
  const { tur, taslak } = await searchParams;
  return <><SiteHeader /><main className="container workspace"><h1>İlan ver</h1><ListingWizard kind={tur} draft={taslak} /></main></>;
}
