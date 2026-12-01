import type { Metadata } from "next";
import "./globals.css";
import "./marketplace.css";

export const metadata: Metadata = {
  title: "PALETÇİM | Palet Ticaretinin Dijital Merkezi",
  description: "Türkiye genelinde palet alım satımı, tedarik talepleri ve sektör çözümleri.",
  applicationName: "PALETÇİM",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="tr" suppressHydrationWarning><head><script dangerouslySetInnerHTML={{ __html: "try{document.documentElement.dataset.theme=localStorage.getItem('paletcim-theme')==='light'?'light':'dark'}catch{}" }} /></head><body>{children}</body></html>;
}
