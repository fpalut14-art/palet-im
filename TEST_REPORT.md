# Yerel doğrulama

Tarih: 1 Aralık 2026. Windows, Node.js 24.14.1, pnpm 10.12.1, Java 21, Firebase CLI 15.34.2. Firebase Functions dağıtım hedefi Node.js 22'dir.

| Kontrol | Sonuç |
| --- | --- |
| Kilitli bağımlılık kurulumu | Başarılı. `--offline --lockfile-only --frozen-lockfile` ile kilit dosyası doğrulandı. |
| Next.js web ve yönetim üretim derlemeleri | Başarılı. |
| NestJS ve Firebase Functions derlemeleri | Başarılı. |
| Expo web, Android ve iOS dışa aktarma | Başarılı. İlk sandbox çalıştırmasında Hermes yürütme izni reddedildi. Resmî Hermes derleyicisi izinli çalıştırıldığında Android ve iOS bytecode paketleri üretildi. |
| `corepack pnpm typecheck` | Web, admin, mobil, NestJS ve Functions geçti. |
| `corepack pnpm lint` | Web ESLint geçti. |
| `corepack pnpm test:emulator` | Node test raporu 12 başarılı, 0 başarısız ve 0 atlanan test gösterdi. |
| Yerel HTTP | Webin 16 yolu, yönetim, Expo, NestJS sağlık ve Emulator Suite 200 yanıtı verdi. Expo JavaScript paketi, hero görseli ve Inter dosyası ayrıca alındı. |
| Görsel tarayıcı testi | Tarayıcı erişim hizmeti kullanılamadı. |
| Fiziksel Android ve iOS, mağaza imzalama | Çalıştırılmadı. Expo derleme çıktısı doğrulandı. |
| Uzak GitHub Actions, üretim servisleri | Çalıştırılmadı. |

Emülatör senaryoları: kullanıcı kaydı, e-posta doğrulama, parola sıfırlama, misafir ilan erişimi, taslak ve yönetici onayı, fotoğraf izinleri, favori, sohbet ve bildirim erişimi, teklif ve karşı teklif, idempotent sipariş, stok rezervasyonu ve düşümü, stok eksi engeli, CRM izolasyonu, alım talebi, kampanya yayınlama, üyelik planı, değerlendirme, ilan bildirimi, yönetim metrikleri ve satıcı özetinde özel alanların korunması. Yapılandırılmamış ödeme webhook'u 503 döndürdü. Sağlayıcıya özel ödeme imzası ve gerçek üyelik aktivasyonu doğrulanmadı.

React Native bağımlılıklarında Metro için 0.88.0 ve 0.88.1 arasında bir peer uyarısı kaldı. Yerel Expo dışa aktarma ve tip denetimi geçti.
