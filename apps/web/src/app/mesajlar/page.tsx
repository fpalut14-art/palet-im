import Inbox from "./inbox";
import SiteHeader from "@/components/SiteHeader";
export const metadata = { title: "Mesajlar | PALETÇİM", robots: { index: false } };
export default async function Page({ searchParams }: { searchParams: Promise<{ sohbet?: string }> }) {
  const { sohbet } = await searchParams;
  return <><SiteHeader /><main className="container workspace"><h1>Mesajlar</h1><Inbox selected={sohbet} /></main></>;
}
