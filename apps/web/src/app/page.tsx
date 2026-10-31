import Link from "next/link";
import CampaignCarousel from "@/components/CampaignCarousel";
import LatestListings from "@/components/LatestListings";

const productTypes = ["80×120 Euro palet", "İkinci el palet", "Sıfır ahşap palet", "Plastik palet", "Tamirli palet", "Palet tahtası"];

export default function Home() {
  return <>
    <header className="site-header"><div className="container header-inner"><Link className="brand" href="/">PALET<span>ÇİM</span></Link><nav className="main-nav"><Link href="/ilanlar">İlanlar</Link><Link href="/#kategoriler">Kategoriler</Link><Link href="/#nasil-calisir">Nasıl çalışır?</Link><Link href="/#ilanlar">Yeni ilanlar</Link></nav><div className="header-actions"><Link className="login-link" href="/giris">Giriş yap</Link><Link className="button primary small-button" href="/uye-ol">Üye ol · 350 TL</Link></div><Link className="mobile-menu" href="/ilanlar" aria-label="İlanlara git">☰</Link></div></header>
    <main>
      <section className="hero"><div className="container hero-grid"><div><div className="eyebrow"><span className="live-dot"/> TÜRKİYE&apos;NİN PALET TİCARET AĞI</div><h1>İşletmeniz için doğru palet. <em>Doğru tedarikçi.</em></h1><p>Türkiye genelinde palet ilanlarını karşılaştırın, ihtiyacınızı paylaşın ve size uygun tedarikçiden teklif alın.</p>
        <form className="search-box" action="/ilanlar"><span className="search-icon">⌕</span><input name="q" placeholder="Palet türü, ölçü veya şehir arayın" aria-label="Palet ilanlarında ara"/><button className="button primary">İlan ara <span>→</span></button></form>
        <div className="quick-search"><span>Popüler:</span>{productTypes.slice(0, 3).map((x) => <Link href={`/ilanlar?q=${encodeURIComponent(x)}`} key={x}>{x}</Link>)}</div>
        <div className="trust-row"><span>✓ Ücretsiz ilan keşfi</span><span>✓ Ölçü ve konuma göre arama</span><span>✓ Türkiye geneli</span></div>
      </div><aside className="hero-card"><div className="hero-card-top"><span className="mini-label">PALET TEDARİKİNDE</span><span className="hero-spark">✳</span></div><div className="pallet-art" aria-hidden="true"><div className="pallet-board board-a"/><div className="pallet-board board-b"/><div className="pallet-board board-c"/><div className="pallet-block block-a"/><div className="pallet-block block-b"/><div className="pallet-block block-c"/></div><div className="hero-card-bottom"><strong>Aradığınız ilanı keşfedin.</strong><span>Aktif palet ilanlarını filtreleyip inceleyin.</span><Link href="/ilanlar">Pazaryerine göz atın <b>↗</b></Link></div></aside></div></section>
      <CampaignCarousel />
      <section className="quick-stats"><div className="container stats-inner"><div><strong>Türkiye geneli</strong><span>tedarikçi ağı</span></div><i/><div><strong>Palet odaklı</strong><span>B2B pazar yeri</span></div><i/><div><strong>Tek noktadan</strong><span>teklif ve tedarik</span></div><Link href="/ilanlar">Tüm ilanları gör <b>→</b></Link></div></section>
      <CampaignCarousel placement="home-banner" />
      <section className="section" id="kategoriler"><div className="container"><div className="section-head"><div><div className="eyebrow dark">PALETİNİZİ BULUN</div><h2>İhtiyacınıza göre keşfedin</h2><p className="muted">Ölçü, malzeme ve kullanım durumuna göre ilanları arayın.</p></div><Link className="text-link" href="/ilanlar">Tüm kategoriler <b>→</b></Link></div><div className="category-grid">{productTypes.map((name, i) => <Link className="category-card" key={name} href={`/ilanlar?q=${encodeURIComponent(name)}`}><span className={`cat-icon cat-${i}`}>{["▤", "↻", "▥", "▦", "⚒", "▥"][i]}</span><span><strong>{name}</strong><small>İlanları görüntüle <b>→</b></small></span></Link>)}</div></div></section>
      <section className="market-section" id="ilanlar"><div className="container"><div className="section-head"><div><div className="eyebrow dark">PAZARYERİ</div><h2>Yeni palet ilanları</h2><p className="muted">Konum ve ölçü bilgisiyle ihtiyacınıza uygun ürünü bulun.</p></div><Link className="text-link" href="/ilanlar">Pazaryerine git <b>→</b></Link></div><LatestListings /></div></section>
      <section className="promo-section" id="nasil-calisir"><div className="container promo-grid"><div><div className="eyebrow">B2B TEDARİK AKIŞI</div><h2>İhtiyacınızı tarif edin.<br/>Teklifleri karşılaştırın.</h2><p>PALETÇİM’in hedefi palet alıcılarını uygun tedarikçilerle buluşturmak. Teklif ve sipariş modülleri sonraki geliştirme adımında açılacak.</p><Link className="button white-button" href="/ilanlar">Mevcut ilanları inceleyin <b>→</b></Link></div><div className="steps"><div><span>01</span><p><strong>İlanları bulun</strong><small>Palet türü, ölçü ve konumla arayın.</small></p></div><div><span>02</span><p><strong>Satıcıyı inceleyin</strong><small>Üyeliğiniz aktif olduğunda firma profilini görüntüleyin.</small></p></div><div><span>03</span><p><strong>Satıcıya ulaşın</strong><small>350 TL üyelik erişimi ile platformdan mesaj gönderin.</small></p></div></div></div></section>
      <section className="section pricing-note" id="fiyatlar">
        <div className="container price-panel">
          <div>
            <div className="eyebrow dark">ÜYELİK ERİŞİMİ</div>
            <h2>İlanları inceleyin. Satıcılarla bağlantı kurun.</h2>
            <p className="muted">İlan arama herkese açık. Satıcı profilleri ve platform içi mesajlaşma, kayıt ve 350 TL tek seferlik erişim ödemesi doğrulandıktan sonra açılır.</p>
          </div>
          <div className="price-cta">
            <strong>350 <small>TL</small></strong>
            <span>tek seferlik kayıt</span>
            <Link className="button primary" href="/uye-ol">Üyelik oluştur <b>→</b></Link>
          </div>
        </div>
      </section>
      <section className="seller-band"><div className="container seller-band-inner"><div><span className="eyebrow">PALETÇİM&apos;DE SATICI OLUN</span><h2>Firmanızı ve ilanlarınızı tek yerde yönetin.</h2><p>Firma profili, ilan yönetimi, boost satın alma ve reklam paneli takip eden ürün aşamalarında geliştirilecek.</p></div><Link className="button white-button" href="/uye-ol">Hesap oluştur <b>→</b></Link></div></section>
    </main>
    <footer className="site-footer"><div className="container footer-inner"><Link className="brand" href="/">PALET<span>ÇİM</span></Link><span>Palet Ticaretinin Dijital Merkezi</span><div><Link href="/ilanlar">İlanlar</Link><Link href="/uye-ol">Üyelik</Link><Link href="/sozlesmeler">Sözleşmeler</Link></div><small>© 2026 PALETÇİM</small></div></footer>
  </>;
}
