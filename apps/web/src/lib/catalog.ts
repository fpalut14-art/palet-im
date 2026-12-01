export const categories = [
  "Sıfır ahşap palet", "İkinci el ahşap palet", "EPAL palet", "Euro palet", "CP serisi palet",
  "Şişecam altı palet", "Plastik palet", "Metal palet", "Hurda palet", "Tamirli palet",
  "Özel ölçü palet", "Palet tahtası", "Ahşap takoz", "Palet çivisi", "Kereste",
  "Palet üretim makineleri", "Nakliye", "Depolama",
] as const;

export const cities = [
  "Adana", "Adıyaman", "Afyonkarahisar", "Ağrı", "Aksaray", "Amasya", "Ankara", "Antalya", "Ardahan",
  "Artvin", "Aydın", "Balıkesir", "Bartın", "Batman", "Bayburt", "Bilecik", "Bingöl", "Bitlis", "Bolu",
  "Burdur", "Bursa", "Çanakkale", "Çankırı", "Çorum", "Denizli", "Diyarbakır", "Düzce", "Edirne",
  "Elazığ", "Erzincan", "Erzurum", "Eskişehir", "Gaziantep", "Giresun", "Gümüşhane", "Hakkâri", "Hatay",
  "Iğdır", "Isparta", "İstanbul", "İzmir", "Kahramanmaraş", "Karabük", "Karaman", "Kars", "Kastamonu",
  "Kayseri", "Kırıkkale", "Kırklareli", "Kırşehir", "Kilis", "Kocaeli", "Konya", "Kütahya", "Malatya",
  "Manisa", "Mardin", "Mersin", "Muğla", "Muş", "Nevşehir", "Niğde", "Ordu", "Osmaniye", "Rize",
  "Sakarya", "Samsun", "Siirt", "Sinop", "Sivas", "Şanlıurfa", "Şırnak", "Tekirdağ", "Tokat", "Trabzon",
  "Tunceli", "Uşak", "Van", "Yalova", "Yozgat", "Zonguldak",
] as const;

export const kinds = {
  sale: "Satılık", purchase: "Alım talebi", bulk_sale: "Toplu satış",
  bulk_purchase: "Toplu alım", scrap_purchase: "Hurda palet alımı",
  transport: "Nakliye hizmeti", transport_request: "Nakliye talebi", manufacturing: "Üretim hizmeti",
} as const;

export type Listing = {
  id: string;
  title: string;
  description?: string;
  category: string;
  city?: string;
  district?: string;
  dimensions?: string;
  condition?: string;
  quality?: string;
  kind?: keyof typeof kinds;
  pricePerUnit?: number;
  currency?: string;
  quantity?: number;
  minimumOrder?: number;
  reservedQuantity?: number;
  vatIncluded?: boolean;
  delivery?: string;
  photos?: string[];
  ownerUid?: string;
  sellerUid?: string;
  companyName?: string;
  status?: string;
  demo?: boolean;
  moderationReason?: string;
  boostedUntil?: { toDate(): Date };
};

export const listingStatuses: Record<string, string> = {
  draft: "Taslak", pending_review: "Onay bekliyor", active: "Yayında",
  rejected: "Reddedildi", paused: "Pasif", sold: "Satıldı", expired: "Süresi doldu",
};

export function normalizeSearch(value: string) {
  return value.toLocaleLowerCase("tr-TR").normalize("NFD").replace(/\p{Diacritic}/gu, "")
    .replaceAll("ı", "i").replace(/\s*[×x]\s*(?=\d)/g, "x").replace(/[^a-z0-9]+/g, " ").trim();
}

export function matchesListing(listing: Listing, term: string) {
  const fields = [listing.title, listing.category, listing.dimensions, listing.city,
    listing.district, listing.condition, listing.quality, listing.description, listing.quantity].join(" ");
  const normalized = normalizeSearch(fields);
  const amount = normalizeSearch(term).match(/\b(\d+) adet\b/);
  if (amount && (listing.quantity ?? 0) < Number(amount[1])) return false;
  const words = normalizeSearch(term).replace(/\b\d+ adet\b/g, "").split(" ").filter(Boolean);
  return words.every((word) => normalized.includes(word));
}

export function formatPrice(value: number, currency = "TRY") {
  try {
    return new Intl.NumberFormat("tr-TR", { style: "currency", currency }).format(value);
  } catch {
    return new Intl.NumberFormat("tr-TR", { style: "currency", currency: "TRY" }).format(value);
  }
}
