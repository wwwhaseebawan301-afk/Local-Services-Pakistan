import { COLLECTIONS, createDocument, fetchDocuments } from "./firestoreService.js";

function toValidCoordinate(value, min, max) {
  if (value === null || value === undefined || value === "") return null;
  const num = Number(value);
  if (!Number.isFinite(num) || num < min || num > max) return null;
  return num;
}

export async function addServiceOrBusiness(listingData, currentUser) {
  if (!currentUser || !currentUser.uid) {
    throw new Error("پہلے لاگ ان کریں۔");
  }

  const targetCollection =
    listingData.type === "business"
      ? COLLECTIONS.businesses
      : COLLECTIONS.serviceProviders;

  const cleanPayload = {
    ownerUid: currentUser.uid,
    ownerEmail: currentUser.email || "",
    title: String(listingData.title || "").trim(),
    categoryId: String(listingData.categoryId || "services").trim(),
    city: String(listingData.city || "").trim(),
    area: String(listingData.area || "").trim(),
    phone: String(listingData.phone || "").trim(),
    description: String(listingData.description || "").trim(),
    type: listingData.type === "business" ? "business" : "provider"
  };

  const latitude = toValidCoordinate(listingData.latitude, -90, 90);
  const longitude = toValidCoordinate(listingData.longitude, -180, 180);
  if (latitude !== null && longitude !== null) {
    cleanPayload.latitude = latitude;
    cleanPayload.longitude = longitude;
  }

    const subCategoryId = String(listingData.subCategoryId || "").trim();
  if (subCategoryId) {
    cleanPayload.subCategoryId = subCategoryId;
  }

  if (!cleanPayload.title || !cleanPayload.city) {
    throw new Error("سروس/دکان کا نام اور شہر درج کرنا ضروری ہے۔");
  }

  const docRef = await createDocument(targetCollection, cleanPayload);
  return { id: docRef.id, ...cleanPayload };
}

export async function getAllListings() {
  const [businesses, providers, reviews] = await Promise.all([
    fetchDocuments(COLLECTIONS.businesses),
    fetchDocuments(COLLECTIONS.serviceProviders),
    fetchDocuments(COLLECTIONS.reviews).catch(() => [])
  ]);

  const stats = {};
  reviews.forEach((r) => {
    const rating = Number(r.rating);
    if (!r.listingId || !Number.isFinite(rating)) return;
    if (!stats[r.listingId]) stats[r.listingId] = { total: 0, count: 0 };
    stats[r.listingId].total += rating;
    stats[r.listingId].count += 1;
  });

  return [...businesses, ...providers].map((item) => {
    const s = stats[item.id];
    return {
      ...item,
      ratingCount: s ? s.count : 0,
      ratingAvg: s ? Number((s.total / s.count).toFixed(1)) : 0
    };
  });
}
