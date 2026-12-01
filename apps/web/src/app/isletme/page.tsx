import SiteHeader from "@/components/SiteHeader";
import Business from "./business";
export const metadata = { title: "İşletme paneli | PALETÇİM", robots: { index: false } };
export default function Page() {
  return <><SiteHeader /><main className="container workspace"><h1>İşletme paneli</h1><Business /></main></>;
}
