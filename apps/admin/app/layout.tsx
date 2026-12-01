import type { Metadata } from "next";
import "./style.css";
export const metadata: Metadata = { title: "PALETÇİM Yönetim", robots: { index: false, follow: false } };
export default function Layout({ children }: { children: React.ReactNode }) {
  return <html lang="tr"><body>{children}</body></html>;
}
