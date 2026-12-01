import { createHash } from "node:crypto";
import { FieldValue, getFirestore, Timestamp } from "firebase-admin/firestore";
import { CallableRequest, HttpsError, onCall } from "firebase-functions/v2/https";
import { onDocumentCreated } from "firebase-functions/v2/firestore";
import { createAiProvider } from "./ai";

const options = { region: "europe-west1", enforceAppCheck: process.env.FUNCTIONS_EMULATOR !== "true" };

function id(value: unknown) {
  if (typeof value !== "string" || !/^[A-Za-z0-9_-]{1,150}$/.test(value)) {
    throw new HttpsError("invalid-argument", "Geçersiz kayıt kimliği.");
  }
  return value;
}

function text(value: unknown, max: number, required = true) {
  if (typeof value !== "string" || value.trim().length > max || (required && !value.trim())) {
    throw new HttpsError("invalid-argument", "Metin uzunluğu geçersiz.");
  }
  return value.trim();
}

function positive(value: unknown, max: number) {
  if (typeof value !== "number" || !Number.isSafeInteger(value) || value < 1 || value > max) {
    throw new HttpsError("invalid-argument", "Adet veya fiyat geçersiz.");
  }
  return value;
}

async function member(request: CallableRequest) {
  if (!request.auth) throw new HttpsError("unauthenticated", "Önce giriş yapın.");
  const uid = request.auth.uid;
  const record = await getFirestore().doc("users/" + uid).get();
  const expires = record.get("membershipExpiresAt");
  if (!request.auth.token.email_verified || record.get("membershipStatus") !== "active" ||
      (expires instanceof Timestamp && expires.toMillis() <= Date.now())) {
    throw new HttpsError("permission-denied", "Doğrulanmış ve aktif üyelik gerekir.");
  }
  return uid;
}

function notice(
  tx: FirebaseFirestore.Transaction, uid: string,
  type: string, title: string, target: string,
) {
  const record = getFirestore().collection("users").doc(uid).collection("notifications").doc();
  tx.create(record, { type, title, target, read: false, createdAt: FieldValue.serverTimestamp() });
}

async function messageQuota(tx: FirebaseFirestore.Transaction, uid: string) {
  const ref = getFirestore().collection("messageQuotas").doc(uid);
  const current = await tx.get(ref);
  const minute = Math.floor(Date.now() / 60_000);
  const count = current.get("minute") === minute ? Number(current.get("count")) : 0;
  if (count >= 15) throw new HttpsError("resource-exhausted", "Çok sık mesaj gönderiyorsunuz. Bir dakika sonra tekrar deneyin.");
  tx.set(ref, { minute, count: count + 1 });
}

export const notifyChatMessage = onDocumentCreated({
  region: "europe-west1", document: "conversations/{conversationId}/messages/{messageId}",
}, async (event) => {
  const message = event.data?.data();
  if (!message) return;
  const db = getFirestore();
  const conversation = await db.collection("conversations").doc(event.params.conversationId).get();
  const people = conversation.get("participantUids") as string[] | undefined;
  const recipient = people?.find((person) => person !== message.senderUid);
  if (!recipient) return;
  const key = createHash("sha256").update(JSON.stringify([event.params.conversationId, event.params.messageId])).digest("hex");
  const record = db.collection("users").doc(recipient).collection("notifications").doc(key);
  await db.runTransaction(async (tx) => {
    if ((await tx.get(record)).exists) return;
    tx.create(record, { type: "message", title: "Yeni mesaj", target: "/mesajlar?sohbet=" + event.params.conversationId, read: false, createdAt: FieldValue.serverTimestamp() });
  });
});

export const startListingConversation = onCall(options, async (request) => {
  const uid = await member(request);
  const listingId = id(request.data?.listingId);
  const body = text(request.data?.body, 5000);
  const db = getFirestore();
  return db.runTransaction(async (tx) => {
    const listing = await tx.get(db.collection("listings").doc(listingId));
    if (listing.get("status") !== "active") throw new HttpsError("not-found", "Aktif ilan bulunamadı.");
    const seller = id(listing.get("ownerUid") ?? listing.get("sellerUid"));
    if (seller === uid) throw new HttpsError("invalid-argument", "Kendi ilanınıza mesaj gönderemezsiniz.");
    const participants = [uid, seller].sort();
    const conversationId = createHash("sha256").update(JSON.stringify([listingId, ...participants])).digest("hex");
    const conversation = db.collection("conversations").doc(conversationId);
    const legacy = db.collection("conversations").doc(participants.join("__"));
    const [current, previous] = await tx.getAll(conversation, legacy);
    await messageQuota(tx, uid);
    let target = conversation;
    if (previous.get("listingId") === listingId && participants.every((user) => previous.get("participantUids")?.includes(user))) {
      target = legacy;
    } else if (!current.exists) {
      tx.create(conversation, { participantUids: participants, createdBy: uid, listingId, createdAt: FieldValue.serverTimestamp() });
    }
    tx.create(target.collection("messages").doc(), { body, senderUid: uid, createdAt: FieldValue.serverTimestamp() });
    return { conversationId: target.id };
  });
});

export const sendConversationMessage = onCall(options, async (request) => {
  const uid = await member(request);
  const conversationId = id(request.data?.conversationId);
  const body = text(request.data?.body, 5000);
  const db = getFirestore();
  const conversation = db.collection("conversations").doc(conversationId);
  const message = conversation.collection("messages").doc();
  await db.runTransaction(async (tx) => {
    const snapshot = await tx.get(conversation);
    if (!snapshot.get("participantUids")?.includes(uid)) throw new HttpsError("permission-denied", "Sohbete erişim yok.");
    await messageQuota(tx, uid);
    tx.create(message, { body, senderUid: uid, createdAt: FieldValue.serverTimestamp() });
  });
  return { messageId: message.id };
});

export const sellerSummary = onCall(options, async (request) => {
  await member(request);
  const sellerUid = id(request.data?.sellerUid);
  const profile = await getFirestore().collection("sellerProfiles").doc(sellerUid).get();
  if (!profile.exists) return null;
  return {
    companyName: profile.get("companyName") ?? "",
    description: profile.get("description") ?? "",
    city: profile.get("city") ?? "",
    district: profile.get("district") ?? "",
    verified: profile.get("verified") === true,
  };
});

function administrator(request: CallableRequest) {
  const actor = request.auth;
  if (!actor || actor.token.admin !== true || !actor.token.email_verified) {
    throw new HttpsError("permission-denied", "Yönetici yetkisi gerekir.");
  }
  return actor;
}

function recentAdministrator(request: CallableRequest) {
  const actor = administrator(request);
  if (Date.now() / 1000 - Number(actor.token.auth_time) > 600 || !Number.isFinite(actor.token.auth_time)) {
    throw new HttpsError("failed-precondition", "Güvenlik için yeniden giriş yapın.");
  }
  return actor.uid;
}

export const adminOverview = onCall(options, async (request) => {
  administrator(request);
  const db = getFirestore();
  const count = async (data: FirebaseFirestore.Query) => (await data.count().get()).data().count;
  const [users, companies, listings, pendingListings, offers, completedOrders, openReports] = await Promise.all([
    count(db.collection("users")), count(db.collection("companies")), count(db.collection("listings")),
    count(db.collection("listings").where("status", "==", "pending_review")), count(db.collection("offers")),
    count(db.collection("orders").where("status", "==", "completed")),
    count(db.collection("listingReports").where("status", "==", "open")),
  ]);
  return { users, companies, listings, pendingListings, offers, completedOrders, openReports };
});

export const moderateListing = onCall(options, async (request) => {
  const actorUid = recentAdministrator(request);
  const listingId = id(request.data?.listingId);
  const decision = request.data?.decision;
  if (decision !== "active" && decision !== "rejected") throw new HttpsError("invalid-argument", "Karar geçersiz.");
  const reason = decision === "rejected" ? text(request.data?.reason, 500) : "";
  const db = getFirestore();
  const listing = db.collection("listings").doc(listingId);
  await db.runTransaction(async (tx) => {
    const snapshot = await tx.get(listing);
    if (snapshot.get("status") !== "pending_review") {
      throw new HttpsError("failed-precondition", "İlan onay kuyruğunda bulunmuyor.");
    }
    tx.update(listing, { status: decision, moderationReason: reason, updatedAt: FieldValue.serverTimestamp() });
    tx.create(db.collection("auditLogs").doc(), {
      action: "listing.moderate", listingId, actorUid, decision, reason, createdAt: FieldValue.serverTimestamp(),
    });
    const owner = snapshot.get("ownerUid") ?? snapshot.get("sellerUid");
    if (typeof owner === "string") notice(tx, owner, "listing", decision === "active" ? "İlanınız onaylandı" : "İlanınız reddedildi", "/hesabim");
  });
  return { status: decision };
});

export const saveCampaign = onCall(options, async (request) => {
  const actorUid = recentAdministrator(request);
  const db = getFirestore();
  const campaignId = request.data?.id ? id(request.data.id) : null;
  const ref = campaignId ? db.collection("campaigns").doc(campaignId) : db.collection("campaigns").doc();
  const status = request.data?.status;
  if (status !== "active" && status !== "paused") throw new HttpsError("invalid-argument", "Kampanya durumu geçersiz.");
  let fields: FirebaseFirestore.DocumentData = { status };
  if (!campaignId) {
    const title = text(request.data?.title, 120);
    const subtitle = text(request.data?.subtitle, 400, false);
    const targetUrl = text(request.data?.targetUrl, 300);
    if (!/^\/(ilanlar|ilan|firmalar|piyasa)(\/|\?|$)/.test(targetUrl) || /[\\\r\n]/.test(targetUrl)) {
      throw new HttpsError("invalid-argument", "PALETÇİM üzerinde bir hedef sayfa seçin.");
    }
    const days = positive(request.data?.days, 365);
    fields = { ...fields, title, subtitle, targetUrl, kind: "advertisement", placement: "home-slider",
      priority: 1, startsAt: Timestamp.now(), endsAt: Timestamp.fromMillis(Date.now() + days * 86400_000) };
  }
  await db.runTransaction(async (tx) => {
    if (campaignId) {
      const existing = await tx.get(ref);
      if (!existing.exists) throw new HttpsError("not-found", "Reklam kaydı bulunamadı.");
      if (status === "active" && existing.get("endsAt")?.toMillis() <= Date.now()) {
        throw new HttpsError("failed-precondition", "Kampanya süresi dolmuş.");
      }
      tx.update(ref, { ...fields, updatedAt: FieldValue.serverTimestamp() });
    } else tx.create(ref, { ...fields, createdAt: FieldValue.serverTimestamp() });
    tx.create(db.collection("auditLogs").doc(), { action: "campaign.save", actorUid, campaignId: ref.id, decision: status, createdAt: FieldValue.serverTimestamp() });
  });
  return { campaignId: ref.id };
});

export const updateCommercialPlan = onCall(options, async (request) => {
  const actorUid = recentAdministrator(request);
  const priceKurus = positive(request.data?.priceKurus, 100_000_000);
  const durationDays = positive(request.data?.durationDays, 365);
  const db = getFirestore();
  const batch = db.batch();
  batch.set(db.doc("subscriptionPlans/commercial"), { priceKurus, durationDays, currency: "TRY", enabled: true }, { merge: true });
  batch.create(db.collection("auditLogs").doc(), { action: "plan.update", actorUid, priceKurus, durationDays, createdAt: FieldValue.serverTimestamp() });
  await batch.commit();
  return { priceKurus, durationDays };
});

function offerTerms(value: Record<string, unknown>) {
  const quantity = positive(value.quantity, 1_000_000);
  const unitPriceKurus = positive(value.unitPriceKurus, 100_000_000);
  return { quantity, unitPriceKurus, totalKurus: quantity * unitPriceKurus,
    deliveryCity: text(value.deliveryCity, 80), note: text(value.note ?? "", 1000, false) };
}

export const createOffer = onCall(options, async (request) => {
  const proposer = await member(request);
  const listingId = id(request.data?.listingId);
  const operationId = id(request.data?.operationId);
  const terms = offerTerms(request.data);
  const db = getFirestore();
  const offerId = createHash("sha256").update(JSON.stringify([proposer, operationId])).digest("hex");
  const offer = db.collection("offers").doc(offerId);
  await db.runTransaction(async (tx) => {
    const [listing, existing] = await tx.getAll(db.collection("listings").doc(listingId), offer);
    if (existing.exists) {
      if (existing.get("listingId") !== listingId) throw new HttpsError("already-exists", "İstek kimliği kullanıldı.");
      return;
    }
    if (listing.get("status") !== "active") throw new HttpsError("not-found", "Aktif ilan bulunamadı.");
    const owner = id(listing.get("ownerUid") ?? listing.get("sellerUid"));
    if (owner === proposer) throw new HttpsError("invalid-argument", "Kendi ilanınıza teklif veremezsiniz.");
    const kind = listing.get("kind") ?? "sale";
    const purchase = ["purchase", "bulk_purchase", "scrap_purchase", "transport_request"].includes(kind);
    const buyerUid = purchase ? owner : proposer;
    const sellerUid = purchase ? proposer : owner;
    if (terms.quantity < Number(listing.get("minimumOrder") ?? 1) || terms.quantity > Number(listing.get("quantity") ?? 0)) {
      throw new HttpsError("failed-precondition", "Adet, ilan minimum sipariş ve stok sınırları içinde olmalıdır.");
    }
    tx.create(offer, { ...terms, listingId, title: listing.get("title"), buyerUid, sellerUid,
      participantUids: [buyerUid, sellerUid], proposedBy: proposer, status: "pending", revision: 1,
      expiresAt: Timestamp.fromMillis(Date.now() + 7 * 86400_000), updatedAt: FieldValue.serverTimestamp() });
    tx.create(offer.collection("revisions").doc("1"), { ...terms, proposedBy: proposer, createdAt: FieldValue.serverTimestamp() });
    notice(tx, owner, "offer", "Yeni teklif", "/ticaret");
  });
  return { offerId };
});

export const respondToOffer = onCall(options, async (request) => {
  const uid = await member(request);
  const db = getFirestore();
  const offer = db.collection("offers").doc(id(request.data?.offerId));
  const action = request.data?.action;
  if (!["accept", "reject", "counter", "cancel"].includes(action)) {
    throw new HttpsError("invalid-argument", "Teklif işlemi geçersiz.");
  }
  return db.runTransaction(async (tx) => {
    const snapshot = await tx.get(offer);
    if (!snapshot.get("participantUids")?.includes(uid)) throw new HttpsError("permission-denied", "Teklife erişim yok.");
    if (snapshot.get("status") !== "pending" || snapshot.get("expiresAt").toMillis() <= Date.now()) {
      throw new HttpsError("failed-precondition", "Teklif artık açık değil.");
    }
    const proposer = snapshot.get("proposedBy");
    if (action === "cancel" ? proposer !== uid : proposer === uid) throw new HttpsError("permission-denied", "Bu işlem karşı tarafı bekliyor.");
    const revision = positive(request.data?.revision, 1000);
    if (revision !== snapshot.get("revision")) throw new HttpsError("aborted", "Teklif değişti. Güncel teklifi yeniden açın.");
    const updatedAt = FieldValue.serverTimestamp();
    const recipient = uid === snapshot.get("buyerUid") ? snapshot.get("sellerUid") : snapshot.get("buyerUid");
    if (action === "counter") {
      const terms = offerTerms(request.data);
      tx.update(offer, { ...terms, revision: revision + 1, proposedBy: uid, updatedAt });
      tx.create(offer.collection("revisions").doc(String(revision + 1)), { ...terms, proposedBy: uid, createdAt: updatedAt });
      notice(tx, recipient, "offer", "Yeni karşı teklif", "/ticaret");
      return { status: "pending" };
    }
    const status = action === "accept" ? "accepted" : action === "reject" ? "rejected" : "cancelled";
    tx.update(offer, { status, updatedAt });
    notice(tx, recipient, "offer", status === "accepted" ? "Teklif kabul edildi" : "Teklif durumu güncellendi", "/ticaret");
    return { status };
  });
});

export const createOrderFromOffer = onCall(options, async (request) => {
  const uid = await member(request);
  const db = getFirestore();
  const offerId = id(request.data?.offerId);
  const offerRef = db.collection("offers").doc(offerId);
  const orderRef = db.collection("orders").doc(offerId);
  return db.runTransaction(async (tx) => {
    const [offer, order] = await tx.getAll(offerRef, orderRef);
    if (offer.get("buyerUid") !== uid) throw new HttpsError("permission-denied", "Siparişi yalnızca alıcı oluşturabilir.");
    if (order.exists) return { orderId: order.id };
    if (offer.get("status") !== "accepted") throw new HttpsError("failed-precondition", "Teklifi önce kabul edin.");
    const listingRef = db.collection("listings").doc(id(offer.get("listingId")));
    const listing = await tx.get(listingRef);
    const quantity = offer.get("quantity");
    const available = listing.get("quantity");
    const reserved = listing.get("reservedQuantity") ?? 0;
    if (listing.get("status") !== "active" || !Number.isSafeInteger(available) || !Number.isSafeInteger(reserved) ||
        reserved < 0 || available - reserved < quantity || quantity < Number(listing.get("minimumOrder") ?? 1)) {
      throw new HttpsError("failed-precondition", "İlan stoku siparişi karşılamıyor.");
    }
    const time = FieldValue.serverTimestamp();
    tx.update(listingRef, { reservedQuantity: reserved + quantity });
    tx.create(orderRef, { offerId, listingId: listing.id, title: offer.get("title"), buyerUid: uid, sellerUid: offer.get("sellerUid"),
      participantUids: offer.get("participantUids"), quantity, unitPriceKurus: offer.get("unitPriceKurus"),
      totalKurus: offer.get("totalKurus"), deliveryCity: offer.get("deliveryCity"), status: "requested", updatedAt: time,
      category: listing.get("category") ?? "", city: listing.get("city") ?? "", kind: listing.get("kind") ?? "sale",
      demo: process.env.GCLOUD_PROJECT === "demo-paletcim" || listing.get("demo") === true });
    tx.create(orderRef.collection("history").doc("requested"), { status: "requested", actorUid: uid, createdAt: time });
    tx.update(offerRef, { orderId: orderRef.id, updatedAt: time });
    notice(tx, offer.get("sellerUid"), "order", "Yeni sipariş talebi", "/ticaret");
    return { orderId: orderRef.id };
  });
});

export const updateOrder = onCall(options, async (request) => {
  const uid = await member(request);
  const db = getFirestore();
  const ref = db.collection("orders").doc(id(request.data?.orderId));
  const next = request.data?.status;
  return db.runTransaction(async (tx) => {
    const order = await tx.get(ref);
    const buyer = order.get("buyerUid") === uid;
    const seller = order.get("sellerUid") === uid;
    if (!buyer && !seller) throw new HttpsError("permission-denied", "Siparişe erişim yok.");
    const current = order.get("status");
    if (current === next) return { status: current };
    const transitions: Record<string, string> = { requested: "confirmed", confirmed: "preparing", preparing: "shipped", shipped: "delivered" };
    const cancel = next === "cancelled" && ["requested", "confirmed", "preparing"].includes(current);
    const complete = next === "completed" && current === "delivered" && buyer;
    if (!cancel && !complete && !(seller && transitions[current] === next && typeof next === "string")) {
      throw new HttpsError("failed-precondition", "Sipariş durumu bu işleme izin vermiyor.");
    }
    if (cancel || complete) {
      const listing = db.collection("listings").doc(id(order.get("listingId")));
      const snapshot = await tx.get(listing);
      const quantity = order.get("quantity");
      const reserved = snapshot.get("reservedQuantity");
      const available = snapshot.get("quantity");
      if (!Number.isSafeInteger(reserved) || reserved < quantity || !Number.isSafeInteger(available) || available < reserved) {
        throw new HttpsError("failed-precondition", "Stok kaydı incelenmeli.");
      }
      tx.update(listing, { reservedQuantity: reserved - quantity, quantity: complete ? available - quantity : available });
    }
    const time = FieldValue.serverTimestamp();
    if (complete && order.get("demo") === false && !["transport", "transport_request", "manufacturing"].includes(order.get("kind"))) {
      tx.create(db.collection("marketSales").doc(ref.id), { category: order.get("category"), city: order.get("city"),
        unitPriceKurus: order.get("unitPriceKurus"), completedAt: time });
    }
    tx.update(ref, { status: next, updatedAt: time });
    tx.create(ref.collection("history").doc(), { status: next, actorUid: uid, createdAt: time });
    notice(tx, buyer ? order.get("sellerUid") : order.get("buyerUid"), "order", "Sipariş durumu güncellendi", "/ticaret");
    return { status: next };
  });
});

export const marketSaleStats = onCall(options, async (request) => {
  const city = text(request.data?.city ?? "", 80, false);
  const category = text(request.data?.category ?? "", 100, false);
  const sales = await getFirestore().collection("marketSales").orderBy("completedAt", "desc").limit(250).get();
  const rows = sales.docs.filter((row) => (!city || row.get("city") === city) && (!category || row.get("category") === category));
  if (rows.length < 5) return null;
  const values = rows.map((row) => row.get("unitPriceKurus") as number).sort((a, b) => a - b);
  const count = values.length;
  const middle = Math.floor(count / 2);
  return { count, min: values[0], max: values[count - 1], mean: values.reduce((sum, n) => sum + n, 0) / count,
    median: count % 2 ? values[middle] : (values[middle - 1] + values[middle]) / 2,
    since: rows[count - 1].get("completedAt").toMillis(), updated: rows[0].get("completedAt").toMillis() };
});

export const submitListingReport = onCall(options, async (request) => {
  if (!request.auth || request.auth.token.email_verified !== true) {
    throw new HttpsError("unauthenticated", "İlan bildirmek için e-postanızı doğrulayın.");
  }
  const uid = request.auth.uid;
  const listingId = id(request.data?.listingId);
  const reason = request.data?.reason;
  if (!["fake", "inaccurate", "fraud", "other"].includes(reason)) throw new HttpsError("invalid-argument", "Bildirim nedeni geçersiz.");
  const details = text(request.data?.details ?? "", 1000, false);
  const db = getFirestore();
  const hash = createHash("sha256").update(JSON.stringify([uid, listingId])).digest("hex");
  const report = db.collection("listingReports").doc(hash);
  const listing = db.collection("listings").doc(listingId);
  await db.runTransaction(async (tx) => {
    const [item, existing] = await tx.getAll(listing, report);
    if (existing.exists) return;
    if (item.get("status") !== "active") throw new HttpsError("not-found", "Aktif ilan bulunamadı.");
    tx.create(report, { listingId, title: item.get("title"), reason, details, reporterUid: uid, status: "open", createdAt: FieldValue.serverTimestamp() });
  });
  return { reportId: report.id };
});

export const resolveListingReport = onCall(options, async (request) => {
  const actorUid = recentAdministrator(request);
  const reportId = id(request.data?.reportId);
  const decision = request.data?.decision;
  if (decision !== "resolved" && decision !== "dismissed") throw new HttpsError("invalid-argument", "İnceleme kararı geçersiz.");
  const db = getFirestore();
  const ref = db.collection("listingReports").doc(reportId);
  await db.runTransaction(async (tx) => {
    const snapshot = await tx.get(ref);
    if (snapshot.get("status") !== "open") throw new HttpsError("failed-precondition", "Açık bildirim bulunamadı.");
    tx.update(ref, { status: decision, resolvedAt: FieldValue.serverTimestamp() });
    tx.create(db.collection("auditLogs").doc(), { action: "report.resolve", actorUid, decision, reportId, createdAt: FieldValue.serverTimestamp() });
    notice(tx, snapshot.get("reporterUid"), "report", "İlan bildiriminiz incelendi", "/bildirimler");
  });
  return { status: decision };
});

export const reviewOrder = onCall(options, async (request) => {
  const uid = await member(request);
  const db = getFirestore();
  const orderRef = db.collection("orders").doc(id(request.data?.orderId));
  const ratings = Object.fromEntries(["product", "communication", "delivery", "price", "overall"]
    .map((key) => [key, positive(request.data?.[key], 5)]));
  await db.runTransaction(async (tx) => {
    const order = await tx.get(orderRef);
    if (order.get("buyerUid") !== uid) throw new HttpsError("permission-denied", "Siparişi yalnızca alıcı değerlendirebilir.");
    if (order.get("status") !== "completed") throw new HttpsError("failed-precondition", "Siparişi tamamladıktan sonra değerlendirin.");
    if (order.get("reviewedAt")) return;
    const now = FieldValue.serverTimestamp();
    tx.update(orderRef, { reviewedAt: now });
    tx.create(db.collection("companyReviews").doc(), {
      sellerUid: order.get("sellerUid"), ...ratings, createdAt: now,
      demo: process.env.GCLOUD_PROJECT === "demo-paletcim" || order.get("demo") === true,
    });
  });
  return { status: "reviewed" };
});

export const suggestListingDescription = onCall(options, async (request) => {
  const uid = await member(request);
  if (process.env.FUNCTIONS_EMULATOR === "true" || process.env.GCLOUD_PROJECT === "demo-paletcim") {
    throw new HttpsError("failed-precondition", "Yerel ortamda dış yapay zekâ sağlayıcısı etkin değil.");
  }
  const provider = createAiProvider({ endpoint: process.env.PALETCIM_AI_ENDPOINT, token: process.env.PALETCIM_AI_TOKEN });
  if (!provider) throw new HttpsError("failed-precondition", "Yapay zekâ sağlayıcısı yapılandırılmadı.");
  const listing = await getFirestore().collection("listings").doc(id(request.data?.listingId)).get();
  if (listing.get("ownerUid") !== uid || listing.get("status") !== "draft") {
    throw new HttpsError("permission-denied", "Yalnızca kendi taslağınız için açıklama önerisi isteyebilirsiniz.");
  }
  const facts = {
    category: String(listing.get("category") ?? "").slice(0, 100),
    dimensions: String(listing.get("dimensions") ?? "").slice(0, 40),
    condition: String(listing.get("condition") ?? "").slice(0, 40),
    quantity: Number(listing.get("quantity") ?? 0),
  };
  try { return await provider.suggest({ operation: "listingDescription", locale: "tr-TR", facts }); }
  catch { throw new HttpsError("unavailable", "Açıklama önerisi şu anda alınamıyor."); }
});

export const recordStockMovement = onCall(options, async (request) => {
  const uid = await member(request);
  const warehouseId = id(request.data?.warehouseId);
  const sku = text(request.data?.sku, 60);
  const name = text(request.data?.name, 120);
  const quantity = positive(request.data?.quantity, 1_000_000);
  const operationId = id(request.data?.operationId);
  const direction = request.data?.direction;
  if (direction !== "in" && direction !== "out") throw new HttpsError("invalid-argument", "Hareket türü geçersiz.");
  const db = getFirestore();
  const business = db.collection("business").doc(uid);
  const warehouse = business.collection("warehouses").doc(warehouseId);
  const inventory = business.collection("inventory").doc(createHash("sha256").update(JSON.stringify([warehouseId, sku])).digest("hex"));
  const movement = business.collection("movements").doc(operationId);
  return db.runTransaction(async (tx) => {
    const [location, balance, existing] = await tx.getAll(warehouse, inventory, movement);
    if (existing.exists) {
      if (existing.get("sku") !== sku || existing.get("warehouseId") !== warehouseId ||
          existing.get("quantity") !== quantity || existing.get("direction") !== direction) {
        throw new HttpsError("already-exists", "İşlem kimliği kullanıldı.");
      }
      return { movementId: movement.id };
    }
    if (!location.exists) throw new HttpsError("not-found", "Depo bulunamadı.");
    const next = (balance.get("quantity") ?? 0) + (direction === "in" ? quantity : -quantity);
    if (next < 0 || next > 100_000_000) throw new HttpsError("failed-precondition", "Stok hareketi kullanılabilir adet sınırlarını aşıyor.");
    const updatedAt = FieldValue.serverTimestamp();
    const warehouseName = location.get("name");
    tx.set(inventory, { warehouseId, warehouseName, sku, name, quantity: next, updatedAt });
    tx.create(movement, { warehouseId, warehouseName, sku, name, quantity, direction, quantityAfter: next, createdAt: updatedAt });
    return { movementId: movement.id };
  });
});

export const createWarehouse = onCall(options, async (request) => {
  const uid = await member(request);
  const name = text(request.data?.name, 120);
  const city = text(request.data?.city, 80);
  const code = createHash("sha256").update(JSON.stringify([name.toLocaleLowerCase("tr-TR"), city.toLocaleLowerCase("tr-TR")])).digest("hex");
  const warehouse = getFirestore().collection("business").doc(uid).collection("warehouses").doc(code);
  await warehouse.set({ name, city }, { merge: true });
  return { warehouseId: code };
});

export const recordFinancialEntry = onCall(options, async (request) => {
  const uid = await member(request);
  const operationId = id(request.data?.operationId);
  const amountKurus = positive(request.data?.amountKurus, 10_000_000_000);
  const title = text(request.data?.title, 120);
  const type = request.data?.type;
  if (type !== "income" && type !== "expense") throw new HttpsError("invalid-argument", "Finans hareketi türü geçersiz.");
  const db = getFirestore();
  const entry = db.collection("business").doc(uid).collection("finance").doc(operationId);
  await db.runTransaction(async (tx) => {
    const saved = await tx.get(entry);
    if (!saved.exists) tx.create(entry, { title, type, amountKurus, createdAt: FieldValue.serverTimestamp() });
    else if (saved.get("amountKurus") !== amountKurus || saved.get("type") !== type || saved.get("title") !== title) {
      throw new HttpsError("already-exists", "İşlem kimliği kullanıldı.");
    }
  });
  return { entryId: entry.id };
});
