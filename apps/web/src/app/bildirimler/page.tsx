import SiteHeader from "@/components/SiteHeader";
import NotificationList from "./list";
export const metadata = { title: "Bildirimler | PALETÇİM", robots: { index: false } };
export default function Page() {
  return <><SiteHeader /><main className="container workspace"><h1>Bildirimler</h1><NotificationList /></main></>;
}
