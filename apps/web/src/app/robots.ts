import type { MetadataRoute } from "next";
export default function robots(): MetadataRoute.Robots {
  const site = process.env.NEXT_PUBLIC_SITE_URL;
  return { rules: { userAgent: "*", allow: "/", disallow: ["/hesabim", "/ilan-ver", "/mesajlar", "/ticaret", "/isletme", "/odeme", "/bildirimler", "/firma-yonetimi"] },
    ...(site ? { sitemap: new URL("/sitemap.xml", site).href } : {}) };
}
