import { db } from "./firebaseConfig.js";
import { COLLECTIONS, fetchDocuments } from "./firestoreService.js";
import {
  doc,
  setDoc,
  serverTimestamp
} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";

export async function getListingReviews(listingId) {
  if (!listingId) return [];
  return await fetchDocuments(COLLECTIONS.reviews, "listingId", "==", listingId);
}

// Ek user ek listing par sirf ek ریویو دے سکتا ہے۔
// دوبارہ لکھے تو پرانا ریویو اپڈیٹ ہو جاتا ہے۔
export async function addListingReview(listingId, rating, comment, currentUser) {
  if (!currentUser || !currentUser.uid) {
    throw new Error("ریویو دینے کے لیے پہلے لاگ ان کریں۔");
  }
  if (!listingId) {
    throw new Error("لسٹنگ کی معلومات موجود نہیں ہیں۔");
  }

  const numericRating = Number(rating);
  if (!Number.isFinite(numericRating) || numericRating < 1 || numericRating > 5) {
    throw new Error("ریٹنگ 1 سے 5 کے درمیان ہونی چاہیے۔");
  }

  const cleanComment = String(comment || "").trim();
  if (!cleanComment) {
    throw new Error("براہِ کرم مختصر تبصرہ لکھیں۔");
  }
  if (cleanComment.length > 500) {
    throw new Error("تبصرہ 500 حروف سے زیادہ نہیں ہو سکتا۔");
  }

  const payload = {
    listingId,
    userUid: currentUser.uid,
    userEmail: currentUser.email || "",
    rating: numericRating,
    comment: cleanComment
  };

  const reviewId = listingId + "_" + currentUser.uid;

  try {
    await setDoc(doc(db, COLLECTIONS.reviews, reviewId), {
      ...payload,
      createdAt: serverTimestamp()
    });
  } catch (err) {
    if (err && err.code === "permission-denied") {
      throw new Error("آپ اپنی ہی لسٹنگ پر ریویو نہیں دے سکتے۔");
    }
    throw err;
  }

  return { id: reviewId, ...payload };
}

export function calculateAverageRating(reviews = []) {
  if (!Array.isArray(reviews) || reviews.length === 0) {
    return { average: 0, count: 0 };
  }

  const total = reviews.reduce((sum, item) => sum + (Number(item.rating) || 0), 0);
  const average = Number((total / reviews.length).toFixed(1));
  return { average, count: reviews.length };
}
