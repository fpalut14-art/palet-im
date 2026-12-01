import SiteHeader from "@/components/SiteHeader";
import CompanyEditor from "./editor";
export const metadata = { title: "Firma yönetimi | PALETÇİM", robots: { index: false } };
export default function Page() {
  return <><SiteHeader /><main className="container workspace"><h1>Firma yönetimi</h1><CompanyEditor /></main></>;
}
