import { db } from "./firebaseConfig.js";
import { COLLECTIONS, createDocument, fetchDocuments } from "./firestoreService.js";
import {
  collection,
  query,
  where,
  getDocs,
  deleteDoc,
  doc
} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";

export async function getUserFavorites(userUid) {
  if (!userUid) return [];
  return await fetchDocuments(COLLECTIONS.favorites, "userUid", "==", userUid);
}

export async function toggleFavoriteListing(userUid, listing) {
  if (!userUid) {
    throw new Error("پسندیدہ میں محفوظ کرنے کے لیے پہلے لاگ ان کریں۔");
  }
  if (!listing || !listing.id) {
    throw new Error("لسٹنگ کی معلومات مکمل نہیں ہیں۔");
  }

  const ref = collection(db, COLLECTIONS.favorites);
  const q = query(
    ref,
    where("userUid", "==", userUid),
    where("listingId", "==", listing.id)
  );
  const snap = await getDocs(q);

  if (!snap.empty) {
    await Promise.all(snap.docs.map((d) => deleteDoc(doc(db, COLLECTIONS.favorites, d.id))));
    return { saved: false };
  }

  await createDocument(COLLECTIONS.favorites, {
    userUid,
    listingId: listing.id,
    title: listing.title || "",
    type: listing.type || "provider",
    categoryId: listing.categoryId || "services",
    city: listing.city || "",
    area: listing.area || "",
    phone: listing.phone || "",
    description: listing.description || ""
  });

  return { saved: true };
}
