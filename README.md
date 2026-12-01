# PALETÇİM

**Palet Ticaretinin Dijital Merkezi.** Türkiye genelinde palet arama, ilan verme ve ticari işlemler için Türkçe Next.js web, ayrı Next.js yönetim paneli ve Expo mobil uygulaması.

## Çalıştırma

Node.js 22, pnpm 10.12.1 ve Java 21 gerekir. Java'nın `java -version` ile PATH üzerinde erişilebilir olduğunu kontrol edin. Proje dizininde bağımlılıkları kurup Firebase Functions derleyin.

```text
corepack pnpm install --frozen-lockfile
corepack pnpm --filter @paletcim/functions build
corepack pnpm dev:emulators
```

Emülatörler hazır olduğunda ikinci terminalde demo verisini yükleyin. Komut yalnızca `127.0.0.1` üzerindeki `demo-paletcim` projesini kullanır. Aynı komut tekrar çalıştırıldığında var olan örnek kayıtlar korunur.

```text
corepack pnpm seed:demo
```

Her sunucu için ayrı terminal açın. Komutlar çalışma dizininin kökünden çalıştırılır.

| Uygulama | Varsayılan yerel adres | Komut |
| --- | --- | --- |
| Web | http://localhost:3000 | `corepack pnpm dev:web` |
| Yönetim | http://127.0.0.1:3001 | `corepack pnpm dev:admin` |
| Expo tarayıcı | http://localhost:8081 | `corepack pnpm dev:mobile-web` |
| NestJS sağlık ucu | http://localhost:4000/api/v1/health | `corepack pnpm dev:api` |
| Firebase Emulator Suite | http://127.0.0.1:4001 | `corepack pnpm dev:emulators` |

### PowerShell

Web ve yönetim terminalinde kendi başlatma komutunuzdan önce şu değişkeni ayarlayın.

```powershell
$env:NEXT_PUBLIC_USE_FIREBASE_EMULATORS = 'true'
corepack pnpm dev:web
```

Expo terminalinde kendi başlatma komutunuzdan önce Expo değişkenini ayarlayın.

```powershell
$env:EXPO_PUBLIC_USE_FIREBASE_EMULATORS = 'true'
corepack pnpm dev:mobile-web
```

### Windows CMD

```cmd
set "NEXT_PUBLIC_USE_FIREBASE_EMULATORS=true"
corepack pnpm dev:web
```

```cmd
set "EXPO_PUBLIC_USE_FIREBASE_EMULATORS=true"
corepack pnpm dev:mobile-web
```

3000 doluysa aynı terminalde `corepack pnpm --filter @paletcim/web exec next dev --hostname 127.0.0.1 --port 3100` ile web önizlemesini alternatif portta açın. Bu çalışma sırasında web 3100 numaralı portta doğrulandı. Android Studio ve iOS simülatörü ayrı ortam gerektirir. Expo native çıktısı fiziksel cihaz üzerinden doğrulanmadı. Android emülatörü varsayılan olarak `10.0.2.2` kullanır. Yerel cihaz ortamında `EXPO_PUBLIC_FIREBASE_EMULATOR_HOST` ile erişilebilir emülatör adresi belirlenebilir.

### Demo hesapları

Yerel demo hesaplarının ortak parolası `Paletcim-Demo-2026!`.

| Hesap | Kullanım |
| --- | --- |
| `alici@paletcim.example` | Mesaj, favori, teklif ve sipariş |
| `satici@paletcim.example` | Örnek satıcı, ilan, depo ve CRM |
| `fabrika@paletcim.example` | Alım talebi |
| `yonetici@paletcim.example` | Ayrı yönetim paneli |

Diğer roller seed dosyasında listelenir. Misafir olarak ilanlar giriş yapmadan incelenebilir. Firebase emülatör aynasında e-posta işlemleri yerel kodlarla doğrulanır. Yönetim panelinde ilan onayı, reklam ve plan değişiklikleri için son 10 dakika içinde giriş gerekir.

## Test ve derleme

Emülatörler açık ve seed yüklüyken aşağıdaki komutları çalıştırın.

```text
corepack pnpm test:emulator
corepack pnpm lint
corepack pnpm typecheck
corepack pnpm build
```

## Proje dosyaları

- [Mimari](ARCHITECTURE.md), [veri modeli](DATABASE_SCHEMA.md), [API](API_DOCUMENTATION.md)
- [Geliştirme planı](PROJECT_PLAN.md), [modül durumu](TASKS.md), [test raporu](TEST_REPORT.md)
- [Güvenlik](SECURITY_CHECKLIST.md), [dağıtım](DEPLOYMENT.md), [değişiklikler](CHANGELOG.md)

Hero fotoğrafı yerleşik ImageGen ile üretildi. Bir endüstriyel depoda, sağ tarafta logosuz ahşap paletler ve solda yeşil-gri gölgeler istendi. Varlık `apps/web/public/images/palet-deposu.webp` konumundadır.

Görsel üretim istemi

> Wide landscape commercial photograph for a Turkish B2B wooden pallet marketplace. A neat stack of unbranded golden oak shipping pallets on the right half of an industrial warehouse, shot low and close, crisp visible rough wood grain, sturdy rectangular slats. Green-gray warehouse shadows in the left half, subtle warm daylight on the right, realistic premium industrial catalog photography. No marks, no letters, no logos, no people.

Yazı tipi yerel dosyadan sunulur. [Inter yazı tipi ve lisansı](https://rsms.me/inter/)
