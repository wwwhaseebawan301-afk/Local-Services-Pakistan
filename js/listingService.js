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
  const [businesses, providers] = await Promise.all([
    fetchDocuments(COLLECTIONS.businesses),
    fetchDocuments(COLLECTIONS.serviceProviders)
  ]);

  return [...businesses, ...providers];
}
