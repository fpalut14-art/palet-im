const { initializeApp } = require("firebase-admin/app");
const { createHash } = require("node:crypto");
const { getAuth } = require("firebase-admin/auth");
const { getFirestore, Timestamp } = require("firebase-admin/firestore");

const projectId = "demo-paletcim";
const password = "Paletcim-Demo-2026!";
const authEmulator = "127.0.0.1:9099";
const firestoreEmulator = "127.0.0.1:8080";
if (process.env.NODE_ENV === "production" ||
    (process.env.GCLOUD_PROJECT && process.env.GCLOUD_PROJECT !== projectId) ||
    (process.env.GOOGLE_CLOUD_PROJECT && process.env.GOOGLE_CLOUD_PROJECT !== projectId) ||
    (process.env.FIREBASE_AUTH_EMULATOR_HOST && process.env.FIREBASE_AUTH_EMULATOR_HOST !== authEmulator) ||
    (process.env.FIRESTORE_EMULATOR_HOST && process.env.FIRESTORE_EMULATOR_HOST !== firestoreEmulator)) {
  throw new Error("Bu komut yalnızca demo-paletcim yerel emülatöründe çalışır.");
}
process.env.FIREBASE_AUTH_EMULATOR_HOST = authEmulator;
process.env.FIRESTORE_EMULATOR_HOST = firestoreEmulator;
initializeApp({ projectId });
const db = getFirestore();
const auth = getAuth();

const place = [
  ["İstanbul", "Tuzla"], ["Kocaeli", "Gebze"], ["Bursa", "Nilüfer"], ["İzmir", "Kemalpaşa"],
  ["Ankara", "Sincan"], ["Konya", "Selçuklu"], ["Gaziantep", "Şehitkamil"], ["Sakarya", "Arifiye"],
];
const roles = [
  ["alici", "USER"], ["satici", "TRADER"], ["uretici", "MANUFACTURER"], ["fabrika", "FACTORY"],
  ["tedarikci", "SUPPLIER"], ["nakliyeci", "TRANSPORTER"], ["depo", "WAREHOUSE"], ["sirket", "COMPANY_OWNER"],
  ["personel", "COMPANY_EMPLOYEE"], ["destek", "SUPPORT_AGENT"], ["moderator", "MODERATOR"],
  ["finans", "FINANCE_ADMIN"], ["yonetici", "ADMIN"], ["super", "SUPER_ADMIN"],
];
const product = [
  ["Sıfır ahşap palet", "80×120", "sale", "Sıfır", 215],
  ["EPAL palet", "80×120", "sale", "İkinci el", 285],
  ["İkinci el ahşap palet", "100×120", "sale", "İkinci el", 145],
  ["CP serisi palet", "CP9", "bulk_sale", "Sıfır", 325],
  ["Euro palet", "80×120", "bulk_sale", "Tamirli", 190],
  ["Hurda palet", "80×120", "scrap_purchase", "Hurda", 50],
  ["Sıfır ahşap palet", "110×110", "bulk_purchase", "Sıfır", 220],
  ["Nakliye", "", "transport", "", 0],
  ["Plastik palet", "120×120", "sale", "İkinci el", 390],
];

async function seed() {
  const now = Date.now();
  const timestamp = (offset = 0) => Timestamp.fromMillis(now + offset);
  const entries = [];
  const stage = (path, data) => entries.push([db.doc(path), { ...data, demo: true }]);

  for (const [slug, role] of roles) {
    const uid = "demo-" + slug;
    try {
      await auth.getUser(uid);
    } catch (cause) {
      if (cause.code !== "auth/user-not-found") throw cause;
      await auth.createUser({ uid, email: slug + "@paletcim.example", password, emailVerified: true, displayName: "Örnek " + slug });
    }
    await auth.setCustomUserClaims(uid, { role, ...(role === "ADMIN" || role === "SUPER_ADMIN" ? { admin: true } : {}) });
    const member = db.doc("users/" + uid);
    await db.runTransaction(async (tx) => {
      const data = (await tx.get(member)).data();
      if (!data || data.demo !== true) tx.set(member, {
        uid, email: slug + "@paletcim.example", role, demo: true, membershipStatus: "active",
        membershipExpiresAt: timestamp(365 * 86400_000), createdAt: timestamp(),
      }, { merge: true });
    });
  }

  for (let index = 0; index < 50; index++) {
    const uid = index === 0 ? "demo-satici" : "demo-firma-" + String(index + 1).padStart(2, "0");
    const [city, district] = place[index % place.length];
    const name = "Örnek " + district + " Palet " + String(index + 1).padStart(2, "0");
    stage("companies/" + uid, { name, city, district, description: "Yerel pazar yeri demosu için oluşturulmuş firma.", published: true, updatedAt: timestamp() });
    stage("sellerProfiles/" + uid, { companyName: name, city, district, description: "Örnek firma profili." });
  }
  for (let index = 0; index < 150; index++) {
    const type = index % product.length;
    const [category, dimensions, kind, condition, price] = product[type];
    const [city, district] = place[index % place.length];
    const owner = index % 50 === 0 ? "demo-satici" : "demo-firma-" + String(index % 50 + 1).padStart(2, "0");
    const quantity = 350 + index * 27;
    stage("listings/demo-ilan-" + String(index + 1).padStart(3, "0"), {
      title: [dimensions, category, kind === "bulk_purchase" ? "toplu alım talebi" : ""].filter(Boolean).join(" "),
      description: "Örnek ilan. Bu kayıt yerel geliştirme ve test için oluşturuldu.",
      category, dimensions, city, district, kind, condition, companyName: "Örnek " + district + " Palet " + String(index % 50 + 1).padStart(2, "0"),
      quantity, minimumOrder: 50, pricePerUnit: price ? price + (index % 12) * 5 : 0, currency: "TRY", vatIncluded: false,
      ownerUid: owner, sellerUid: owner, photos: [], createdAt: timestamp(-index * 60000), updatedAt: timestamp(-index * 60000),
      status: index === 149 ? "pending_review" : "active",
    });
  }

  stage("subscriptionPlans/commercial", { enabled: true, checkoutAvailable: false, priceKurus: 35000, durationDays: 30, currency: "TRY" });
  stage("campaigns/demo-kampanya", { status: "active", title: "Toplu palet tedariki", subtitle: "Yerel demo reklamı · Toptan satış ilanlarını inceleyin.",
    targetUrl: "/ilanlar?tur=bulk_sale", kind: "advertisement", placement: "home-slider", priority: 1,
    startsAt: timestamp(-86400_000), endsAt: timestamp(365 * 86400_000) });
  const parties = { participantUids: ["demo-alici", "demo-satici"], buyerUid: "demo-alici", sellerUid: "demo-satici" };
  const offerTerms = { quantity: 50, unitPriceKurus: 20500, totalKurus: 1025000, deliveryCity: "İstanbul", note: "Örnek teklif" };
  const offer = { ...parties, ...offerTerms, listingId: "demo-ilan-001", title: "80×120 Sıfır ahşap palet", updatedAt: timestamp() };
  stage("offers/demo-teklif", { ...offer, status: "pending", revision: 1, proposedBy: "demo-alici", expiresAt: timestamp(7 * 86400_000) });
  stage("offers/demo-teklif/revisions/1", { ...offerTerms, proposedBy: "demo-alici", createdAt: timestamp() });
  stage("orders/demo-siparis", { ...offer, offerId: "demo-siparis", status: "completed" });
  stage("orders/demo-siparis/history/demo-teslim", { status: "completed", actorUid: "demo-alici", createdAt: timestamp() });
  stage("conversations/demo-sohbet", { participantUids: parties.participantUids, listingId: "demo-ilan-001", createdBy: "demo-alici", createdAt: timestamp() });
  stage("conversations/demo-sohbet/messages/demo-mesaj", { senderUid: "demo-alici", body: "Örnek mesaj: 80×120 ürün stokta mevcut mu?", createdAt: timestamp() });
  stage("business/demo-satici/warehouses/merkez", { name: "Örnek Merkez Depo", city: "İstanbul" });
  const inventoryId = createHash("sha256").update(JSON.stringify(["merkez", "ORNEK-80"])).digest("hex");
  stage("business/demo-satici/inventory/" + inventoryId, { warehouseId: "merkez", warehouseName: "Örnek Merkez Depo", sku: "ORNEK-80", name: "Örnek 80×120 Palet", quantity: 240 });
  stage("business/demo-satici/movements/demo-hareket", { warehouseId: "merkez", warehouseName: "Örnek Merkez Depo", sku: "ORNEK-80", name: "Örnek 80×120 Palet", quantity: 240, quantityAfter: 240, direction: "in", createdAt: timestamp() });

  let created = 0;
  for (let start = 0; start < entries.length; start += 100) {
    const page = entries.slice(start, start + 100);
    created += await db.runTransaction(async (tx) => {
      const snapshots = await tx.getAll(...page.map(([ref]) => ref));
      const missing = page.filter((_, index) => !snapshots[index].exists);
      for (const [ref, data] of missing) tx.create(ref, data);
      return missing.length;
    });
  }
  console.log("demo-paletcim: 50 firma, 150 ilan, " + roles.length + " demo hesabı. Yeni belge: " + created + ".");
}

seed().then(() => db.terminate()).catch((cause) => { console.error(cause); process.exitCode = 1; });

