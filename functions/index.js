const { onCall, HttpsError } = require("firebase-functions/v2/https");
const { initializeApp } = require("firebase-admin/app");
const { getAuth } = require("firebase-admin/auth");
const { getFirestore, FieldValue } = require("firebase-admin/firestore");

initializeApp();
const db = getFirestore();
const REGION = "asia-south1";

function cleanText(value, max = 180) {
  return typeof value === "string" ? value.trim().slice(0, max) : "";
}

exports.createShopkeeperAndShop = onCall({ region: REGION, timeoutSeconds: 60, memory: "256MiB" }, async (request) => {
  if (!request.auth) throw new HttpsError("unauthenticated", "पहले Master Admin लॉगिन करें।");
  const caller = await db.collection("users").doc(request.auth.uid).get();
  if (!caller.exists || caller.data().role !== "admin") {
    throw new HttpsError("permission-denied", "केवल Master Admin दुकान और Shopkeeper Login बना सकता है।");
  }

  const data = request.data || {};
  const shopName = cleanText(data.shopName, 100);
  const shopId = cleanText(data.shopId, 50).toLowerCase();
  const email = cleanText(data.email, 254).toLowerCase();
  const password = typeof data.password === "string" ? data.password : "";
  const category = cleanText(data.category, 80);
  const address = cleanText(data.address, 300);
  const logoUrl = typeof data.logoUrl === "string" ? data.logoUrl : "";
  const posterUrl = typeof data.posterUrl === "string" ? data.posterUrl : "";

  if (!shopName || !/^[a-z0-9](?:[a-z0-9-]{0,48}[a-z0-9])?$/.test(shopId)) {
    throw new HttpsError("invalid-argument", "दुकान का नाम और सही Shop ID भरें (छोटे English अक्षर, अंक और hyphen)।");
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || password.length < 6) {
    throw new HttpsError("invalid-argument", "सही Email और कम से कम 6 अक्षर का Password भरें।");
  }
  if (logoUrl.length > 500000 || posterUrl.length > 750000) {
    throw new HttpsError("invalid-argument", "Logo या Poster बहुत बड़ा है। छोटी इमेज चुनें।");
  }
  const shopRef = db.collection("shops").doc(shopId);
  if ((await shopRef.get()).exists) throw new HttpsError("already-exists", "यह Shop ID पहले से मौजूद है।");

  let createdUser;
  try {
    createdUser = await getAuth().createUser({ email, password, emailVerified: false, disabled: false });
    const batch = db.batch();
    batch.set(shopRef, {
      name: shopName, category, address, logoUrl, posterUrl,
      ownerUid: createdUser.uid, ownerEmail: email, active: true,
      createdAt: FieldValue.serverTimestamp()
    });
    batch.set(db.collection("users").doc(createdUser.uid), {
      role: "shopkeeper", email, shopId, active: true, joiningFeeStatus: "not_required",
      createdAt: FieldValue.serverTimestamp()
    });
    await batch.commit();
    return { ok: true, shopId, uid: createdUser.uid, email };
  } catch (error) {
    if (createdUser && createdUser.uid) {
      try { await getAuth().deleteUser(createdUser.uid); } catch (_) {}
    }
    if (error instanceof HttpsError) throw error;
    if (error.code === "auth/email-already-exists") {
      throw new HttpsError("already-exists", "यह Email पहले से Firebase में मौजूद है। नया Email इस्तेमाल करें।");
    }
    console.error("createShopkeeperAndShop failed", error);
    throw new HttpsError("internal", "दुकान या Login नहीं बन पाया। कृपया दोबारा कोशिश करें।");
  }
});

 
// Admin or an active, fee-verified Agent can create Shopkeeper / Worker accounts.
exports.createManagedPartnerAccount = onCall({ region: REGION, timeoutSeconds: 60, memory: "256MiB" }, async (request) => {
  if (!request.auth) throw new HttpsError("unauthenticated", "पहले Login करें।");
  const callerSnap = await db.collection("users").doc(request.auth.uid).get();
  const caller = callerSnap.exists ? callerSnap.data() : {};
  const isAdmin = caller.role === "admin";
  const isAgent = caller.role === "agent" && caller.active === true && caller.joiningFeeStatus === "verified";
  if (!isAdmin && !isAgent) throw new HttpsError("permission-denied", "केवल सक्रिय Admin या भुगतान-सत्यापित Agent अकाउंट बना सकता है।");
  const d = request.data || {};
  const role = cleanText(d.role, 20);
  const name = cleanText(d.name, 100);
  const email = cleanText(d.email, 254).toLowerCase();
  const phone = cleanText(d.phone, 20).replace(/\D/g, "");
  const password = typeof d.password === "string" ? d.password : "";
  const utr = cleanText(d.utr, 40);
  const shopName = cleanText(d.shopName || name, 100);
  const category = cleanText(d.category, 80);
  const address = cleanText(d.address, 300);
  const shopId = cleanText(d.shopId || ((shopName.toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"").slice(0,35) || "shop") + "-" + Math.random().toString(36).slice(2,7)), 50).toLowerCase();
  if (!["shopkeeper", "worker"].includes(role)) throw new HttpsError("invalid-argument", "केवल Shopkeeper या Worker अकाउंट बनाया जा सकता है।");
  const settingsSnap = role === "worker" ? await db.collection("platformSettings").doc("main").get() : null;
  const settings = settingsSnap && settingsSnap.exists ? settingsSnap.data() : {};
  const workerFee = role === "worker" ? Math.max(0, Number(settings.workerFee) || 0) : 0;
  if (!name || !/^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$/.test(email) || password.length < 6 || !/^[6-9][0-9]{9}$/.test(phone) || (role === "worker" && workerFee > 0 && utr.length < 8)) {
    throw new HttpsError("invalid-argument", "नाम, सही Email, 10 अंकों का मोबाइल और Password भरें। Worker की फीस लागू होने पर UTR भी जरूरी है।");
  }
  if (role === "shopkeeper" && !/^[a-z0-9](?:[a-z0-9-]{0,48}[a-z0-9])?$/.test(shopId)) throw new HttpsError("invalid-argument", "Shop ID सही नहीं है।");
  if (role === "shopkeeper" && (await db.collection("shops").doc(shopId).get()).exists) throw new HttpsError("already-exists", "यह Shop ID पहले से मौजूद है।");
  let created;
  try {
    created = await getAuth().createUser({ email, password, disabled: false });
    const userData = {
      role, name, email, phone, active: role === "shopkeeper" || workerFee === 0, joiningFeeStatus: role === "shopkeeper" || workerFee === 0 ? "not_required" : "pending",
      createdByAgentUid: isAgent ? request.auth.uid : null,
      createdByAdminUid: isAdmin ? request.auth.uid : null,
      createdAt: FieldValue.serverTimestamp()
    };
    const batch = db.batch();
    batch.set(db.collection("users").doc(created.uid), role === "shopkeeper" ? { ...userData, shopId } : { ...userData, category });
    if (role === "shopkeeper") {
      batch.set(db.collection("shops").doc(shopId), {
        name: shopName, category, address, phone, ownerUid: created.uid,
        createdByAgentUid: isAgent ? request.auth.uid : null,
        active: true, createdAt: FieldValue.serverTimestamp()
      });
    }
    await batch.commit();
    if (role === "worker" && workerFee > 0) {
      await db.collection("joiningPayments").add({ uid: created.uid, role, amount: workerFee, utr, status: "verification_pending", submittedBy: request.auth.uid, createdAt: FieldValue.serverTimestamp() });
    }
    return { ok: true, uid: created.uid, role, email, shopId: role === "shopkeeper" ? shopId : null, joiningFeeStatus: role === "shopkeeper" || workerFee === 0 ? "not_required" : "pending" };
  } catch (error) {
    if (created && created.uid) { try { await db.collection("users").doc(created.uid).delete(); } catch (_) {} if (role === "shopkeeper") { try { await db.collection("shops").doc(shopId).delete(); } catch (_) {} } try { await getAuth().deleteUser(created.uid); } catch (_) {} }
    if (error instanceof HttpsError) throw error;
    if (error.code === "auth/email-already-exists") throw new HttpsError("already-exists", "यह Email पहले से मौजूद है।");
    console.error("createManagedPartnerAccount failed", error);
    throw new HttpsError("internal", "अकाउंट नहीं बन पाया। कृपया दोबारा कोशिश करें।");
  }
});
