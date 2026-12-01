import SiteHeader from "@/components/SiteHeader";
import Trade from "./trade";
export const metadata = { title: "Teklif ve siparişler | PALETÇİM", robots: { index: false } };
export default function Page() {
  return <><SiteHeader /><main className="container workspace"><h1>Teklif ve siparişler</h1><Trade /></main></>;
}
