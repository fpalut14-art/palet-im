const assert = require("node:assert/strict");
const { randomUUID } = require("node:crypto");
const { createRequire } = require("node:module");
const { resolve } = require("node:path");
const { after, test } = require("node:test");

const sdk = createRequire(resolve(__dirname, "../apps/web/package.json"));
const { initializeApp, deleteApp } = sdk("firebase/app");
const {
  applyActionCode, confirmPasswordReset, connectAuthEmulator, createUserWithEmailAndPassword,
  getAuth, sendEmailVerification, sendPasswordResetEmail, signInWithEmailAndPassword,
} = sdk("firebase/auth");
const {
  addDoc, collection, connectFirestoreEmulator, doc, getDoc, getDocs, getFirestore,
  query, serverTimestamp, setDoc, updateDoc, where,
} = sdk("firebase/firestore");
const { connectFunctionsEmulator, getFunctions, httpsCallable } = sdk("firebase/functions");
const { connectStorageEmulator, getDownloadURL, getStorage, ref, uploadBytes } = sdk("firebase/storage");
const host = "127.0.0.1";
const projectId = "demo-paletcim";
const password = "Paletcim-Demo-2026!";
const apps = [];

function client(label) {
  const app = initializeApp({
    apiKey: "demo-paletcim-key", projectId, appId: "1:100000000000:web:demo",
    authDomain: projectId + ".firebaseapp.com", storageBucket: "demo-paletcim.appspot.com",
  }, label);
  apps.push(app);
  const auth = getAuth(app);
  connectAuthEmulator(auth, `http://${host}:9099`, { disableWarnings: true });
  const db = getFirestore(app);
  connectFirestoreEmulator(db, host, 8080);
  const functions = getFunctions(app, "europe-west1");
  connectFunctionsEmulator(functions, host, 5001);
  const storage = getStorage(app);
  connectStorageEmulator(storage, host, 9199);
  return { auth, db, storage, call: async (name, input = {}) => (await httpsCallable(functions, name)(input)).data };
}

async function signIn(client, slug) {
  return (await signInWithEmailAndPassword(client.auth, slug + "@paletcim.example", password)).user;
}

async function oneTimeCode(email, expected) {
  const response = await fetch(`http://${host}:9099/emulator/v1/projects/${projectId}/oobCodes`);
  assert.equal(response.status, 200);
  const data = await response.json();
  const row = data.oobCodes.filter((item) => item.email === email && item.requestType === expected).at(-1);
  assert.ok(row, "Emülatör doğrulama veya sıfırlama kodu üretmeli");
  return row.oobCode;
}

after(async () => Promise.all(apps.map((app) => deleteApp(app))));

test("Paletçim yerel Firebase sözleşmeleri", { timeout: 180000 }, async (suite) => {
  const visitor = client("visitor");
  const seller = client("seller");
  const buyer = client("buyer");
  const admin = client("admin");
  const stranger = client("stranger");
  const joined = client("joined");
  const [sellerUser, buyerUser, , strangerUser] = await Promise.all([
    signIn(seller, "satici"), signIn(buyer, "alici"), signIn(admin, "yonetici"), signIn(stranger, "fabrika"),
  ]);
  const item = doc(collection(seller.db, "listings"));
  const stockSku = "TEST-" + randomUUID();
  let offerId;

  await suite.test("kayıt, e-posta doğrulama, parola sıfırlama ve yeni parola ile giriş", async () => {
    const email = "yerel-test-" + randomUUID() + "@paletcim.example";
    const { user } = await createUserWithEmailAndPassword(joined.auth, email, password);
    await sendEmailVerification(user);
    await applyActionCode(joined.auth, await oneTimeCode(email, "VERIFY_EMAIL"));
    await sendPasswordResetEmail(joined.auth, email);
    const newPassword = password + "Yeni";
    await confirmPasswordReset(joined.auth, await oneTimeCode(email, "PASSWORD_RESET"), newPassword);
    const logged = await signInWithEmailAndPassword(joined.auth, email, newPassword);
    assert.equal(logged.user.emailVerified, true);
  });

  await suite.test("misafir araması aktif ilanları ve yayımlanmış demo firmalarını bulur", async () => {
    const listings = await getDocs(query(collection(visitor.db, "listings"), where("status", "==", "active")));
    assert.ok(listings.docs.filter((row) => row.get("demo") === true).length >= 149);
    const companies = await getDocs(query(collection(visitor.db, "companies"), where("published", "==", true)));
    assert.equal(companies.docs.filter((row) => row.get("demo") === true).length, 50);
  });

  await suite.test("ilan oluşturma, özel taslak, admin onayı ve favori", async () => {
    const draft = {
      title: "Yerel test paleti", description: "Emülatör sözleşme testi", category: "Sıfır ahşap palet",
      city: "İstanbul", kind: "sale", photos: [], quantity: 160, minimumOrder: 10, pricePerUnit: 200, currency: "TRY",
      status: "draft", ownerUid: sellerUser.uid, sellerUid: sellerUser.uid,
      createdAt: serverTimestamp(), updatedAt: serverTimestamp(),
    };
    await assert.rejects(() => setDoc(doc(joined.db, "listings", item.id), { ...draft, ownerUid: joined.auth.currentUser.uid, sellerUid: joined.auth.currentUser.uid }), /permission/i);
    await setDoc(item, draft);
    await assert.rejects(() => getDoc(doc(visitor.db, "listings", item.id)), /permission/i);
    await assert.rejects(() => updateDoc(item, { status: "active", updatedAt: serverTimestamp() }), /permission/i);
    await updateDoc(item, { status: "pending_review", updatedAt: serverTimestamp() });
    await assert.rejects(() => buyer.call("moderateListing", { listingId: item.id, decision: "active" }), /Yönetici/);
    const result = await admin.call("moderateListing", { listingId: item.id, decision: "active" });
    assert.equal(result.status, "active");
    assert.equal((await getDoc(doc(visitor.db, "listings", item.id))).get("status"), "active");
    await setDoc(doc(buyer.db, "users", buyerUser.uid, "favorites", item.id), { createdAt: serverTimestamp() });
    await assert.rejects(() => getDoc(doc(stranger.db, "users", buyerUser.uid, "favorites", item.id)), /permission/i);
  });

  await suite.test("Storage taslak fotoğrafına sadece sahibi yazabilir", async () => {
    const draft = await addDoc(collection(seller.db, "listings"), {
      title: "Yerel fotoğraf testi", description: "", category: "Euro palet", city: "İstanbul",
      photos: [], quantity: 150, minimumOrder: 1, pricePerUnit: 1, currency: "TRY", status: "draft",
      ownerUid: sellerUser.uid, sellerUid: sellerUser.uid, createdAt: serverTimestamp(), updatedAt: serverTimestamp(),
    });
    const path = `listingPhotos/${draft.id}/${randomUUID()}.png`;
    const bytes = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jRZkAAAAASUVORK5CYII=", "base64");
    await assert.rejects(() => uploadBytes(ref(stranger.storage, path), bytes, { contentType: "image/png" }), /permission|unauthorized/i);
    const photo = ref(seller.storage, path);
    await uploadBytes(photo, bytes, { contentType: "image/png" });
    assert.match(await getDownloadURL(photo), /127\.0\.0\.1:9199/);
  });

  await suite.test("sohbet başlatma ve yanıt, üçüncü kişi erişimine kapalı", async () => {
    const { conversationId } = await buyer.call("startListingConversation", { listingId: item.id, body: "Örnek stok sorusu" });
    const sellerThread = collection(seller.db, "conversations", conversationId, "messages");
    assert.equal((await getDocs(sellerThread)).size, 1);
    await assert.rejects(() => addDoc(sellerThread, { body: "Doğrudan kayıt", senderUid: sellerUser.uid, createdAt: serverTimestamp() }), /permission/i);
    await seller.call("sendConversationMessage", { conversationId, body: "Örnek yanıt" });
    await assert.rejects(() => stranger.call("sendConversationMessage", { conversationId, body: "Erişim testi" }), /erişim/);
    assert.equal((await getDocs(collection(buyer.db, "conversations", conversationId, "messages"))).size, 2);
    await assert.rejects(() => getDocs(collection(stranger.db, "conversations", conversationId, "messages")), /permission/i);
    const alerts = collection(buyer.db, "users", buyerUser.uid, "notifications");
    let reply;
    for (let attempt = 0; attempt < 30 && !reply; attempt++) {
      const messages = await getDocs(query(alerts, where("target", "==", "/mesajlar?sohbet=" + conversationId)));
      reply = messages.docs[0];
      if (!reply) await new Promise((resolve) => setTimeout(resolve, 250));
    }
    assert.equal(reply?.get("type"), "message");
    await updateDoc(reply.ref, { read: true });
    await assert.rejects(() => getDoc(doc(stranger.db, "users", buyerUser.uid, "notifications", reply.id)), /permission/i);
  });

  await suite.test("teklif, karşı teklif, atomik sipariş rezervasyonu ve stok düşümü", async () => {
    const terms = { quantity: 20, unitPriceKurus: 20000, deliveryCity: "İstanbul", note: "Yerel test" };
    const input = { ...terms, listingId: item.id, operationId: randomUUID() };
    ({ offerId } = await buyer.call("createOffer", input));
    assert.equal((await buyer.call("createOffer", input)).offerId, offerId);
    await assert.rejects(() => stranger.call("respondToOffer", { offerId, action: "accept", revision: 1 }), /erişim/);
    await seller.call("respondToOffer", { ...terms, unitPriceKurus: 21500, offerId, action: "counter", revision: 1 });
    await buyer.call("respondToOffer", { offerId, action: "accept", revision: 2 });
    const [first, second] = await Promise.all([
      buyer.call("createOrderFromOffer", { offerId }), buyer.call("createOrderFromOffer", { offerId }),
    ]);
    assert.equal(first.orderId, second.orderId);
    assert.equal((await getDoc(item)).get("reservedQuantity"), 20);
    await assert.rejects(() => buyer.call("updateOrder", { orderId: first.orderId, status: "confirmed" }), /izin vermiyor/);
    for (const status of ["confirmed", "preparing", "shipped", "delivered"]) {
      await seller.call("updateOrder", { orderId: first.orderId, status });
    }
    await buyer.call("updateOrder", { orderId: first.orderId, status: "completed" });
    const updated = await getDoc(item);
    assert.equal(updated.get("quantity"), 140);
    assert.equal(updated.get("reservedQuantity"), 0);
    assert.equal((await getDoc(doc(buyer.db, "orders", first.orderId))).get("totalKurus"), 430000);
    await assert.rejects(() => getDoc(doc(stranger.db, "orders", first.orderId)), /permission/i);
    assert.equal(await visitor.call("marketSaleStats"), null);
    const criteria = { orderId: first.orderId, product: 5, communication: 4, delivery: 5, price: 4, overall: 5 };
    const evaluations = query(collection(visitor.db, "companyReviews"), where("sellerUid", "==", sellerUser.uid));
    const before = (await getDocs(evaluations)).size;
    await assert.rejects(() => seller.call("reviewOrder", criteria), /alıcı/);
    await buyer.call("reviewOrder", criteria);
    await buyer.call("reviewOrder", criteria);
    assert.equal((await getDocs(evaluations)).size, before + 1);
  });

  await suite.test("depo stoğunda negatif bakiye oluşmaz ve CRM verisi hesabın dışına çıkmaz", async () => {
    const { warehouseId } = await seller.call("createWarehouse", { name: "Test depo", city: "İstanbul" });
    const fields = { warehouseId, sku: stockSku, name: "Test 80×120", quantity: 5, operationId: randomUUID(), direction: "in" };
    await seller.call("recordStockMovement", fields);
    await seller.call("recordStockMovement", fields);
    const stocks = collection(seller.db, "business", sellerUser.uid, "inventory");
    const actual = (await getDocs(query(stocks, where("sku", "==", stockSku)))).docs[0];
    assert.equal(actual.get("quantity"), 5);
    await assert.rejects(() => seller.call("recordStockMovement", { ...fields, operationId: randomUUID(), direction: "out", quantity: 6 }), /sınır/);
    const customer = await addDoc(collection(seller.db, "business", sellerUser.uid, "customers"), {
      name: "Yerel Test Firma", contact: "", city: "", phone: "", email: "", status: "potential", notes: "", updatedAt: serverTimestamp(),
    });
    await assert.rejects(() => getDoc(doc(stranger.db, "business", sellerUser.uid, "customers", customer.id)), /permission/i);
    await assert.rejects(() => getDocs(collection(seller.db, "business", strangerUser.uid, "inventory")), /permission/i);
  });

  await suite.test("alım talebinde alıcı ve tedarikçi tarafları doğru atanır", async () => {
    const demand = await addDoc(collection(buyer.db, "listings"), {
      title: "Yerel satın alma talebi", description: "Örnek şartname", category: "Sıfır ahşap palet",
      city: "Bursa", kind: "bulk_purchase", photos: [], quantity: 5000, minimumOrder: 1, pricePerUnit: 0, currency: "TRY",
      status: "pending_review", ownerUid: buyerUser.uid, sellerUid: buyerUser.uid,
      createdAt: serverTimestamp(), updatedAt: serverTimestamp(),
    });
    await admin.call("moderateListing", { listingId: demand.id, decision: "active" });
    const supplier = { listingId: demand.id, operationId: randomUUID(), quantity: 5000, unitPriceKurus: 21500, deliveryCity: "Bursa" };
    const { offerId } = await seller.call("createOffer", supplier);
    const row = await getDoc(doc(buyer.db, "offers", offerId));
    assert.equal(row.get("buyerUid"), buyerUser.uid);
    assert.equal(row.get("sellerUid"), sellerUser.uid);
    await buyer.call("respondToOffer", { offerId, action: "accept", revision: 1 });
    const { orderId } = await buyer.call("createOrderFromOffer", { offerId });
    assert.equal((await getDoc(doc(seller.db, "orders", orderId))).get("quantity"), 5000);
    await buyer.call("updateOrder", { orderId, status: "cancelled" });
    assert.equal((await getDoc(demand)).get("reservedQuantity"), 0);
  });

  await suite.test("reklam yayını, üyelik planı ve denetim kaydı yalnızca yöneticiye açık", async () => {
    await assert.rejects(() => buyer.call("saveCampaign", { status: "active" }), /Yönetici/);
    const { campaignId } = await admin.call("saveCampaign", { status: "active", title: "Yerel test reklamı", subtitle: "Örnek içerik", targetUrl: "/ilanlar", days: 1 });
    assert.equal((await getDoc(doc(visitor.db, "campaigns", campaignId))).get("kind"), "advertisement");
    await admin.call("saveCampaign", { status: "paused", id: campaignId });
    await assert.rejects(() => getDoc(doc(visitor.db, "campaigns", campaignId)), /permission/i);
    await admin.call("updateCommercialPlan", { priceKurus: 35000, durationDays: 30 });
    assert.equal((await getDoc(doc(visitor.db, "subscriptionPlans", "commercial"))).get("priceKurus"), 35000);
    assert.ok((await getDocs(collection(admin.db, "auditLogs"))).size >= 4);
    await assert.rejects(() => setDoc(doc(buyer.db, "users", buyerUser.uid), { membershipStatus: "active" }), /permission/i);
  });

  await suite.test("ilan bildirimi, satıcı özeti ve yönetim metrikleri erişim sınırlarına uyar", async () => {
    const input = { listingId: item.id, reason: "inaccurate", details: "Yerel denetim testi" };
    const { reportId } = await buyer.call("submitListingReport", input);
    assert.equal((await buyer.call("submitListingReport", input)).reportId, reportId);
    await assert.rejects(() => getDoc(doc(stranger.db, "listingReports", reportId)), /permission/i);
    await admin.call("resolveListingReport", { reportId, decision: "resolved" });
    assert.equal((await getDoc(doc(buyer.db, "listingReports", reportId))).get("status"), "resolved");
    await assert.rejects(() => buyer.call("adminOverview"), /Yönetici/);
    const overview = await admin.call("adminOverview");
    assert.equal(overview.companies, 50);
    await assert.rejects(() => getDoc(doc(buyer.db, "sellerProfiles", sellerUser.uid)), /permission/i);
    const summary = await buyer.call("sellerSummary", { sellerUid: sellerUser.uid });
    assert.ok(summary.companyName);
    assert.equal("taxNumber" in summary, false);
    await assert.rejects(() => buyer.call("suggestListingDescription", { listingId: item.id }), /Yerel ortam/);
  });

  await suite.test("yapılandırılmamış ödeme webhook'u işlemi reddeder", async () => {
    const response = await fetch(`http://${host}:5001/${projectId}/us-central1/paymentWebhookNotConfigured`, { method: "POST" });
    assert.equal(response.status, 503);
    assert.equal((await response.json()).error, "payment_provider_not_configured");
  });
});

