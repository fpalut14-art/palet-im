# Uygulama API'si

NestJS sağlık ucu `GET /api/v1/health`. Ticari alanlar, Firebase Firestore ve `europe-west1` bölgesindeki Firebase callable işlevlerini kullanır. İstek gövdesinde `data`, yanıtta `result` veya standart Firebase `error` alanı bulunur. İstemci Firebase SDK'sından `httpsCallable` kullanır.

| İşlev | Erişim ve davranış |
| --- | --- |
| `startListingConversation`, `sendConversationMessage` | Aktif ve e-postası doğrulanmış üyelik. İlan sahibi doğrulanır. Sohbeti yalnızca katılımcılar kullanabilir. Hesap başına dakikada 15 gönderim. |
| `sellerSummary` | Üyelere eski satıcı profilinin ad, konum, açıklama ve doğrulama alanlarını verir. |
| `moderateListing` | Yakın tarihli yönetici oturumu. Onay veya gerekçeli ret ve denetim kaydı. |
| `createOffer`, `respondToOffer` | Üyelik, ilan ve rol denetimi. Tam sayı kuruşlar, geçerlilik ve sürümlü karşı teklif. |
| `createOrderFromOffer`, `updateOrder` | Kabul edilen teklif başına bir sipariş. Stok ayırma, iptal ve tamamlamada stok güncellemesi. |
| `createWarehouse`, `recordStockMovement`, `recordFinancialEntry` | Hesaba ait depo ve ticari defter. Stok ve finans hareketlerinde işlem kimliği ile tekrar güvenliği. |
| `marketSaleStats` | Şehir ve kategoriye göre örneklem. En az beş doğrulanmış gerçek satış gerekli. |
| `reviewOrder` | Yalnızca tamamlanan siparişin alıcısı. Beş puan alanı ve sipariş başına tek değerlendirme. |
| `submitListingReport`, `resolveListingReport` | Doğrulanmış hesabın ilan bildirimi ve yönetici incelemesi. |
| `adminOverview`, `saveCampaign`, `updateCommercialPlan` | Yönetici özeti, kampanya ve ücret yönetimi. Yazma işlemleri denetim kaydına girer. |
| `createRegistrationCheckout`, `createListingBoostCheckout` | Üretim App Check ve Firebase oturumu. Ödeme sağlayıcısı yapılandırılması beklenir. |
| `paymentWebhookNotConfigured` | Ödeme sağlayıcısı bağlı olmadığı sürece HTTP 503. |
| `suggestListingDescription` | Üye kendi taslağından öneri isteyebilir. Sunucu sağlayıcı ayarı olmadan açık hata döner. |

Yapay zekâ adaptörü, Bearer kimlik doğrulamalı HTTPS uç noktasına `operation`, `locale` ve `facts` gönderir. Sağlayıcıdan `{ "text": "..." }` beklenir. İlan metni önerisi kullanıcı tarafından onaylanır ve otomatik yayınlanmaz. Dış sağlayıcıya yerel demodan çağrı yapılmaz.
