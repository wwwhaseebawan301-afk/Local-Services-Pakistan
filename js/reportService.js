import { db } from "./firebaseConfig.js";
import { COLLECTIONS } from "./firestoreService.js";
import {
  doc,
  setDoc,
  serverTimestamp
} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";

export const REPORT_REASONS = [
  { id: "fake", label: "جعلی لسٹنگ" },
  { id: "wrongInfo", label: "غلط معلومات" },
  { id: "spam", label: "اسپام" },
  { id: "inappropriate", label: "نامناسب مواد" },
  { id: "other", label: "کوئی اور وجہ" }
];

export async function reportListing(
  listing,
  reasonId,
  details,
  currentUser,
  targetType = "listing"
) {
  if (!currentUser || !currentUser.uid) {
    throw new Error("رپورٹ کرنے کے لیے پہلے لاگ ان کریں۔");
  }
  if (!listing || !listing.id) {
    throw new Error("لسٹنگ کی معلومات موجود نہیں ہیں۔");
  }
  if (!REPORT_REASONS.some((r) => r.id === reasonId)) {
    throw new Error("براہِ کرم وجہ منتخب کریں۔");
  }

  const cleanDetails = String(details || "").trim();
  if (cleanDetails.length > 500) {
    throw new Error("تفصیل 500 حروف سے زیادہ نہیں ہو سکتی۔");
  }

  const reportId = listing.id + "_" + currentUser.uid;

  try {
    await setDoc(doc(db, COLLECTIONS.reports, reportId), {
      listingId: listing.id,
      listingTitle: String(listing.title || ""),
      listingOwnerUid: String(listing.ownerUid || ""),
      targetType,
      reporterUid: currentUser.uid,
      reason: reasonId,
      details: cleanDetails,
      status: "open",
      createdAt: serverTimestamp()
    });
  } catch (err) {
    if (err && err.code === "permission-denied") {
      throw new Error("آپ اس لسٹنگ کو پہلے ہی رپورٹ کر چکے ہیں۔");
    }
    throw err;
  }
}
