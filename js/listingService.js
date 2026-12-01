import { COLLECTIONS, createDocument, fetchDocuments } from "./firestoreService.js";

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
