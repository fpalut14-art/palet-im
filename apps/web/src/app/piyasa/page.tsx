import SiteHeader from "@/components/SiteHeader";
import MarketPrices from "./prices";
export const metadata = { title: "Palet piyasa fiyatları | PALETÇİM", description: "Palet ilan fiyatları ve işlem örneklemleri." };
export default function Page() {
  return <><SiteHeader /><main className="container workspace"><h1>Palet piyasa fiyatları</h1><MarketPrices /></main></>;
}
