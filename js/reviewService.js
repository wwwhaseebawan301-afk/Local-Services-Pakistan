import { COLLECTIONS, createDocument, fetchDocuments } from "./firestoreService.js";

export async function getListingReviews(listingId) {
  if (!listingId) return [];
  return await fetchDocuments(COLLECTIONS.reviews, "listingId", "==", listingId);
}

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

  const payload = {
    listingId,
    userUid: currentUser.uid,
    userEmail: currentUser.email || "",
    rating: numericRating,
    comment: cleanComment
  };

  const docRef = await createDocument(COLLECTIONS.reviews, payload);
  return { id: docRef.id, ...payload };
}

export function calculateAverageRating(reviews = []) {
  if (!Array.isArray(reviews) || reviews.length === 0) {
    return { average: 0, count: 0 };
  }

  const total = reviews.reduce((sum, item) => sum + (Number(item.rating) || 0), 0);
  const average = Number((total / reviews.length).toFixed(1));
  return { average, count: reviews.length };
}
