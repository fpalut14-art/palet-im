import SiteHeader from "@/components/SiteHeader";
import Directory from "./directory";
export const metadata = { title: "Firmalar | PALETÇİM", description: "Palet tedarikçileri ve üreticileri." };

export default function Page() {
  return <><SiteHeader /><main className="container workspace"><h1>Firmaları keşfet</h1><Directory /></main></>;
}
