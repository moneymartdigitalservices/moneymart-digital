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
      role: "shopkeeper", email, shopId,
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
