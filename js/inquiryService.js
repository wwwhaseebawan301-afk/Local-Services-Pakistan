import { db } from "./firebaseConfig.js";
import { createDocument, fetchDocuments } from "./firestoreService.js";
import { doc, updateDoc } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";

const INQUIRIES_COLLECTION = "inquiries";

export async function sendListingInquiry(listing, message, senderUser) {
  if (!senderUser || !senderUser.uid) {
    throw new Error("ریکوسٹ بھیجنے کے لیے پہلے لاگ ان کریں۔");
  }
  if (!listing || !listing.id) {
    throw new Error("لسٹنگ کی معلومات مکمل نہیں ہیں۔");
  }

  const cleanMessage = String(message || "").trim();
  if (!cleanMessage) {
    throw new Error("براہِ کرم اپنا پیغام یا ضرورت لکھیں۔");
  }

  const payload = {
    listingId: listing.id,
    listingTitle: listing.title || "بغیر نام",
    ownerUid: listing.ownerUid || "",
    senderUid: senderUser.uid,
    senderEmail: senderUser.email || "",
    message: cleanMessage,
    status: "pending"
  };

  const docRef = await createDocument(INQUIRIES_COLLECTION, payload);
  return { id: docRef.id, ...payload };
}

export async function getSentInquiries(userUid) {
  if (!userUid) return [];
  return await fetchDocuments(INQUIRIES_COLLECTION, "senderUid", "==", userUid);
}

export async function getReceivedInquiries(ownerUid) {
  if (!ownerUid) return [];
  return await fetchDocuments(INQUIRIES_COLLECTION, "ownerUid", "==", ownerUid);
}

export async function updateInquiryStatus(inquiryId, newStatus) {
  if (!inquiryId) {
    throw new Error("ریکوسٹ کی آئی ڈی موجود نہیں ہے۔");
  }

  const allowedStatuses = ["pending", "accepted", "rejected", "completed"];
  if (!allowedStatuses.includes(newStatus)) {
    throw new Error("غلط اسٹیٹس منتخب کیا گیا ہے۔");
  }

  const ref = doc(db, INQUIRIES_COLLECTION, inquiryId);
  await updateDoc(ref, { status: newStatus });
  return { id: inquiryId, status: newStatus };
}
