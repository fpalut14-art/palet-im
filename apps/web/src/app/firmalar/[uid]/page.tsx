import SiteHeader from "@/components/SiteHeader";
import PublicCompany from "./company";
export const metadata = { title: "Firma profili | PALETÇİM" };

export default async function Page({ params }: { params: Promise<{ uid: string }> }) {
  const { uid } = await params;
  return <><SiteHeader /><main className="container workspace"><PublicCompany uid={uid} key={uid} /></main></>;
}
