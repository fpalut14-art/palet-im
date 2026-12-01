# Dağıtım

## Yerel önizleme

README'deki `demo-paletcim` komutları Auth, Firestore, Storage ve Functions emülatörlerini çalıştırır. Windows'ta Java 21 PATH üzerinde olmalıdır. Expo JavaScript paketleri için `corepack pnpm --filter @paletcim/mobile build:js` kullanılabilir. Native mağaza derlemesi ve cihaz doğrulaması ayrı işlemlerdir.

## Üretim için yapılandırma

- Web ve admin uygulamalarında Firebase istemci alanları, Firebase App Check reCAPTCHA site anahtarı ve site URL'si gerekir. Expo native için üretim App Check sağlayıcısının bağlanması ayrıca gerekir.
- Vercel web projesinin kaynak dizini `apps/web`. Vercel ayarları `apps/web/vercel.json` ve npm kilidiyle sürümlenir. Ayrı yönetim uygulaması monorepo üzerinden `apps/admin` olarak derlenir.
- Firestore kuralları, dizinleri ve Storage kuralları hedef Firebase projesinde gözden geçirilmelidir. Firebase Functions Node 22 hedefler. Dağıtımdan önce kaynak ve proje kimliğini açıkça doğrulayın.
- Sağlayıcı test anahtarları ve imzalı webhook doğrulaması tamamlanana kadar ödeme devre dışıdır. Kart bilgisi saklanmaz.
- Yapay zekâ adaptörü sunucuya özel `PALETCIM_AI_ENDPOINT` ve `PALETCIM_AI_TOKEN` bekler. Token'ı Firebase Secret Manager'a bağlayın. Uç noktayı test ettikten sonra web ortamında `NEXT_PUBLIC_AI_LISTING_SUGGESTIONS` açılabilir.
- GitHub Actions tanımı bağımlılık kurulumunu, derlemeyi, tip ve lint kontrollerini, ardından yerel emülatör testlerini çalıştıracak şekilde eklendi. Üretim dağıtım adımı içermez.

Bu çalışma sırasında yerel ortam dışında yayımlama yapılmadı.
