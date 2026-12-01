# Firestore veri modeli

| Koleksiyon ve yol | Kimlik, ilişki ve erişim |
| --- | --- |
| `users/{uid}` | Auth UID, üyelik durum ve bitiş tarihi. Kendi hesap kaydı ve yönetici okuması. |
| `accountProfiles/{uid}` | Özel kayıt formu, açık rıza tercihleri ve bildirim kayıt tarihleri. |
| `users/{uid}/favorites/{listingId}` | Hesaba ait ilan favorileri. |
| `users/{uid}/notifications/{id}` | Uygulama içi bildirim ve okundu durumu. |
| `listings/{id}` | Satıcı veya talep sahibi UID, kategori, fiyat, adet, rezerve adet, moderasyon ve medya. Aktif ilanlar herkese açık. |
| `companies/{uid}` | Yayın ayarı ve herkese açık profil. Güven rozeti istemci tarafından yazılamaz. |
| `sellerProfiles/{uid}` | Eski özel satıcı belgesi. `sellerSummary` üyelere sınırlandırılmış özet döndürür. |
| `conversations/{id}/messages/{id}` | Listeye bağlı sohbet ve katılımcıya özel mesajlar. `messageQuotas/{uid}` sunucunun dakika kotasıdır. |
| `offers/{id}/revisions/{revision}` | Katılımcılar, teslimat şehri, geçerlilik ve tam sayı kuruş cinsinden fiyat. |
| `orders/{offerId}/history/{event}` | Teklif başına bir sipariş, durum geçmişi ve ayırma bilgisi. |
| `business/{uid}/warehouses/{id}`, `inventory/{id}`, `movements/{id}` | Hesaplara ait depo ve stok kayıtları. Envanter anahtarı depo ve SKU'dan türetilir. |
| `business/{uid}/customers/{id}`, `finance/{id}` | Hesaba özel CRM ve kuruş bazlı gelir-gider kayıtları. |
| `subscriptionPlans/commercial` | Yönetilebilir ticari üyelik planı ve süre. Demo başlangıcı 35.000 kuruş ve 30 gün. |
| `campaigns/{id}`, `adSlots/{id}`, `advertisingPackages/{id}` | Kampanyalar, reklam yerleri ve paketler. |
| `payments/{id}`, `boostPackages/{id}`, `boostPurchases/{id}` | Mevcut ödeme ve öne çıkarma modelleri. Ödemeye sunucu yazar. |
| `companyReviews/{id}` | Tamamlanan siparişe bağlı tek değerlendirme. Herkese açık kayıtta alıcı ve sipariş kimliği saklanmaz. |
| `listingReports/{id}`, `auditLogs/{id}` | İlan bildirimi ve yönetim işlem kaydı. |
| `marketSales/{id}` | Tamamlanan gerçek ticari işlemlerin fiyat istatistiği girdisi. Demo işlemler hariç tutulur. |

Firestore birleşik dizinleri ve Storage erişim kuralları `infrastructure/firebase` altında tutulur. Örnek kayıtlar `demo: true` ile işaretlenir. PostgreSQL migration dosyaları bu modelde yer almaz.
