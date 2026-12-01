import SiteHeader from "@/components/SiteHeader";
import Account from "./account";
export const metadata = { title: "Hesabım | PALETÇİM", robots: { index: false } };

export default function Page() {
  return <><SiteHeader /><main className="container workspace"><h1>Hesabım</h1><Account /></main></>;
}
