import type { MetadataRoute } from "next";
export default function sitemap(): MetadataRoute.Sitemap {
  const site = process.env.NEXT_PUBLIC_SITE_URL;
  if (!site) return [];
  return ["/", "/ilanlar", "/firmalar", "/piyasa", "/sozlesmeler", "/gizlilik"].map((pathname) => ({ url: new URL(pathname, site).href }));
}
