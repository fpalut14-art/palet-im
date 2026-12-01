import Link from "next/link";
import SiteHeader from "@/components/SiteHeader";
import CampaignCarousel from "@/components/CampaignCarousel";
import LatestListings from "@/components/LatestListings";
import { categories, cities } from "@/lib/catalog";

const actions = [
  ["Palet al", "/ilanlar?tur=sale", "▤"],
  ["Palet sat", "/ilan-ver", "＋"],
  ["Alım talebi oluştur", "/ilan-ver?tur=purchase", "▧"],
  ["Nakliye bul", "/ilanlar?kategori=Nakliye", "▰"],
  ["Fiyatları incele", "/piyasa", "≋"],
  ["Firmaları keşfet", "/firmalar", "▥"],
];

export default function Home() {
  return <>
    <SiteHeader />
    <main>
      <section className="container home-hero">
        <div className="hero-content">
          <span className="eyebrow">TÜRKİYE’NİN PALET TİCARET AĞI</span>
          <h1>Palet ticaretinin<br /><em>dijital merkezi.</em></h1>
          <p>Türkiye genelinde palet ilanlarını karşılaştırın, alım talebi oluşturun ve tedarikçilerden teklif alın.</p>
          <form className="market-search" action="/ilanlar">
            <input name="q" type="search" placeholder="Palet türü, ölçü veya şehir" aria-label="Palet ilanlarında ara" />
            <select name="sehir" aria-label="Şehir"><option value="">Tüm Türkiye</option>{cities.map((city) => <option key={city}>{city}</option>)}</select>
            <button className="button primary">İlan ara</button>
          </form>
          <div className="quick-search"><span>Popüler aramalar</span>{["80×120", "EPAL", "İkinci el", "CP9"].map((q) =>
            <Link href={"/ilanlar?q=" + encodeURIComponent(q)} key={q}>{q}</Link>)}</div>
        </div>
      </section>
      <CampaignCarousel />
      <section className="container home-actions" aria-label="Hızlı işlemler">
        {actions.map(([title, href, icon]) => <Link href={href} key={href}><span aria-hidden="true">{icon}</span>{title}</Link>)}
      </section>
      <section className="section" id="kategoriler"><div className="container">
        <div className="section-head"><h2>Palet kategorileri</h2><Link className="text-link" href="/ilanlar">Tüm kategoriler</Link></div>
        <div className="market-categories">{[0, 1, 2, 3, 4, 6, 8, 16].map((index) => {
          const category = categories[index];
          return <Link href={"/ilanlar?kategori=" + encodeURIComponent(category)} key={category}><span aria-hidden="true">{index === 16 ? "▰" : "▤"}</span>{category}</Link>;
        })}</div>
      </div></section>
      <section className="section home-listings" id="ilanlar"><div className="container">
        <div className="section-head"><h2>Güncel palet ilanları</h2><Link className="text-link" href="/ilanlar">Tüm ilanlar</Link></div>
        <LatestListings />
      </div></section>
      <section className="container market-promo"><div><h2>Palet fiyatlarını karşılaştırın</h2><p>İlan fiyatlarını ve tamamlanan ticari işlemlerin fiyatlarını ayrı ayrı inceleyin.</p></div><Link className="button outline" href="/piyasa">Piyasa fiyatları</Link></section>
    </main>
    <footer className="site-footer"><div className="container footer-inner"><Link className="brand" href="/">PALET<span>ÇİM</span></Link><div><Link href="/sozlesmeler">Kullanım koşulları</Link><Link href="/gizlilik">Gizlilik</Link><Link href="/giris">Giriş yap</Link></div><small>© PALETÇİM</small></div></footer>
  </>;
}
