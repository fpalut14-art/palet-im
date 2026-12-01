# PALETÇİM mimarisi

| Katman | Yerel uygulama | Veri erişimi |
| --- | --- | --- |
| Pazaryeri | `apps/web`, Next.js App Router | Firebase Auth, Firestore, Storage ve bölgesel callable işlevler |
| Mobil | `apps/mobile`, Expo Router | Aynı Firebase proje kimliği ve koleksiyonlar |
| Yönetim | `apps/admin`, bağımsız Next.js | Doğrulanmış yönetici oturumu, Firestore ve denetimli callable işlevler |
| Ticari işlemler | `infrastructure/functions` | Firebase Admin SDK, Firestore transaction ve olay tetikleyicileri |
| Sağlık kontrolü | `apps/api`, NestJS | `GET /api/v1/health` |

Mevcut Firebase belgeleri ve kimlikleri nedeniyle sistem Firestore üzerinde genişletildi. İkinci depo kopyası `Yeni klasör/` çalışma kapsamı dışında tutuldu.

Teklif revizyonu, sipariş rezervasyonu, sipariş durum geçişi, depo hareketi, moderasyon ve değerlendirme ayrı transaction sınırları kullanır. İşletme kayıtları hesap UID'si altındadır. Firma personeli ve çok üyeli organizasyon yetkileri tasarımın sonraki adımıdır. Mesajlar katılımcılara, denetim kayıtları yöneticilere açıktır. İlan, teklif ve sipariş bildirimleri hedefli olarak oluşturulur. Mesaj bildirimi Firestore tetikleyicisiyle aynı mesaj kimliği için bir kez oluşturulur.

Yerel demo ortamındaki uygulamalar `demo-paletcim` projesini ve loopback emülatörlerini kullanır. Sunucu ve istemci sürümleri pnpm çalışma alanında kilitlenir. PostgreSQL/Prisma, Redis, S3 veya NestJS alan API'lerine geçiş yapılmadı.
