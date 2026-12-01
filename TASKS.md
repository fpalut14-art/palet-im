# Modül durumu

| Modül | Durum | Teslim edilen ve kalan kapsam |
| --- | --- | --- |
| Monorepo ve Firebase | TESTED | Next.js, Expo, NestJS ve Functions bağımlılıkları. Auth, Firestore, Storage ve Functions emülatörleri. |
| Yerel demo | TESTED | 50 örnek firma, 150 örnek ilan, 14 rol hesabı, örnek teklif, sipariş, stok, sohbet ve reklam. |
| Web tasarım sistemi | IMPLEMENTED | Koyu/açık tema, Inter, responsive gezinme. Görsel tarayıcı doğrulaması erişim hatası nedeniyle yapılamadı. |
| Expo | IMPLEMENTED | Onboarding, beş sekme, keşif, hesap, ilan gönderme ve sohbet. Fiziksel Android ve iOS cihaz testi bekleniyor. |
| Auth e-posta akışları | TESTED | Kayıt, giriş, doğrulama ve parola sıfırlama emülatörde sınandı. |
| Telefon, MFA, hesap kurtarma ve veri dışa aktarma | NOT_STARTED | Sağlayıcı doğrulama ve hesap yaşam döngüsü. |
| Yönetici yetkisi ve hesap izolasyonu | TESTED | Yönetici claim'i ve özel kayıt erişimi. Demo rollerinin ayrıntılı RBAC matrisi ve personel akışları eksik. |
| İlan ve temel moderasyon | TESTED | Taslak, onay/ret, fotoğraf izinleri, aktif ilanların görünümü ve favori. |
| Gelişmiş arama ve katalog | IN_PROGRESS | Türkçe anahtar kelime, ölçü, şehir, kategori, adet ve fiyat. Ulusal tam metin dizini, imla toleransı, alarm ve kayıtlı arama bekleniyor. |
| Firma dizini ve özet | IMPLEMENTED | Herkese açık yayın ve üye özeti. Belge doğrulama, takip ve doğrulama başvuru ekranı eksik. |
| Mesajlaşma | TESTED | Gerçek zamanlı metin sohbeti, katılımcı ve kota kontrolü. Ekler, yazıyor/çevrimiçi bilgisi, arşiv ve engelleme eksik. |
| Teklif ve sipariş | TESTED | Karşı teklif, kabul, idempotent sipariş, durum geçmişi ve ilan stok rezervasyonu. İrsaliye, iade ve itiraz akışları eksik. |
| Fabrika satın alma | IN_PROGRESS | Toplu alım ilanı, tedarikçi teklifi ve birim fiyat karşılaştırma. Teknik şartname dosyası ve çok kademeli onay eksik. |
| Depo, stok ve CRM | TESTED | Hesaba özel veri, stok giriş/çıkış, negatif stok engeli, hareket ve CSV. Depolar arası transfer, kritik stok uyarısı ve hatırlatmalar eksik. |
| Gelir-gider | IMPLEMENTED | Kuruş bazlı özel kayıt ve net toplam. Dönem raporları, ters kayıt ve işlem bazlı maliyet eksik. |
| Nakliye | IN_PROGRESS | Hizmet ilanı, talep türü ve fiyat teklifi. Araç kapasitesi, harita ve konum sağlayıcısı eksik. |
| Piyasa fiyatları | IMPLEMENTED | İlan ve tamamlanan satışların ayrı örneklem özeti. Geçmiş grafik ve fiyat alarmı eksik. |
| Üyelik planı ve reklam yönetimi | TESTED | 350 TL başlangıç demo planı, yönetimden fiyat ve süre düzenleme, sponsorlu kampanyayı yayınlama/duraklatma. Boost satın alma ve reklam performansı eksik. |
| Ödeme ve mağaza abonelikleri | BLOCKED | Sağlayıcı hesabı, test anahtarları ve mobil mağaza yapılandırması gerekli. |
| Bildirimler | IN_PROGRESS | Uygulama içi mesaj, teklif, sipariş ve moderasyon bildirimleri. Push, SMS ve e-posta sağlayıcıları eksik. |
| Güven ve değerlendirme | TESTED | Tamamlanan işlem puanı ve ilan bildirimi/inceleme. İtiraz ve destek iş akışları eksik. |
| Yönetim merkezi | IMPLEMENTED | Temel metrikler, moderasyon, reklam, plan, ilan bildirimleri ve denetim. Kullanıcı/personel yönetimi, harita ve finans panosu eksik. |
| Yapay zekâ | IN_PROGRESS | Sağlayıcı adaptörü ve isteğe bağlı açıklama önerisi. Gerçek sağlayıcı doğrulaması ve diğer iş akışları eksik. |
| SEO ve erişilebilirlik | IN_PROGRESS | Temel metadata, sitemap, robots ve erişilebilir formlar. Dinamik içerik SEO'su, blog, diğer sayfalar ve cihaz matrisi eksik. |
| PostgreSQL ve REST alan API'leri | NOT_STARTED | Firebase mimarisi korundu. NestJS sağlık ucu çalışıyor. Prisma migration ve Swagger alan API'leri eklenmedi. |
| Yayın ve CI | IMPLEMENTED | GitHub Actions tanımı ve yerel doğrulama. Uzak CI çalışması, üretim dağıtımı ve mağaza yayını yapılmadı. |
