import type { Listing } from "./catalog";
import { localEmulator } from "./firebase";

export const useSampleCatalog = process.env.NODE_ENV !== "production" &&
  !localEmulator && process.env.NEXT_PUBLIC_DEMO_CATALOG === "true";

const samples = [
  ["Sıfır ahşap palet", "80×120", "İstanbul", "Tuzla", 215, 1200],
  ["EPAL palet", "80×120", "Kocaeli", "Gebze", 285, 900],
  ["İkinci el ahşap palet", "100×120", "Bursa", "Nilüfer", 145, 560],
  ["CP serisi palet", "CP9", "İzmir", "Kemalpaşa", 325, 1000],
  ["Euro palet", "80×120", "Ankara", "Sincan", 189, 2400],
  ["Tamirli palet", "80×120", "Konya", "Selçuklu", 129, 650],
  ["Hurda palet", "80×120", "Kocaeli", "Gebze", 55, 5200],
  ["Özel ölçü palet", "110×110", "Gaziantep", "Şehitkamil", 240, 1500],
] as const;

export const sampleCatalog: Listing[] = samples.map(([category, dimensions, city, district, pricePerUnit, quantity], index) => ({
  id: "ornek-" + String(index + 1), title: dimensions + " " + category, category, dimensions, city, district,
  pricePerUnit, quantity, minimumOrder: 50, kind: index === 6 ? "scrap_purchase" : "sale",
  condition: index === 0 || index === 7 ? "Sıfır" : "İkinci el",
  description: "Pazaryeri önizlemesi için oluşturulmuş örnek ilan.",
  status: "active", demo: true, currency: "TRY",
}));

