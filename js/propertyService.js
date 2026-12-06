import { db } from "./firebaseConfig.js";
import {
  COLLECTIONS,
  createDocument,
  fetchDocuments
} from "./firestoreService.js";
import {
  doc,
  updateDoc,
  deleteDoc
} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";

export const PROPERTY_TYPES = [
  { id: "houseRent", label: "گھر برائے کرایہ" },
  { id: "shopRent", label: "دکان برائے کرایہ" },
  { id: "roomRent", label: "کمرہ برائے کرایہ" },
  { id: "houseSale", label: "گھر برائے فروخت" },
  { id: "landSale", label: "زمین برائے فروخت" }
];

export function getPropertyTypeLabel(typeId) {
  const found = PROPERTY_TYPES.find((t) => t.id === typeId);
  return found ? found.label : "پراپرٹی";
}

function getTimeValue(item) {
  const t = item && item.createdAt;
  if (t && typeof t.toMillis === "function") return t.toMillis();
  return 0;
}

function sortNewestFirst(list) {
  return list.slice().sort((a, b) => getTimeValue(b) - getTimeValue(a));
}

export async function addProperty(propertyData, currentUser) {
  if (!currentUser || !currentUser.uid) {
    throw new Error("پراپرٹی کا اشتہار لگانے کے لیے پہلے لاگ ان کریں۔");
  }

  const propertyType = PROPERTY_TYPES.some((t) => t.id === propertyData.propertyType)
    ? propertyData.propertyType
    : "houseRent";

  const payload = {
    ownerUid: currentUser.uid,
    title: String(propertyData.title || "").trim(),
    propertyType,
    city: String(propertyData.city || "").trim(),
    area: String(propertyData.area || "").trim(),
    price: String(propertyData.price || "").trim(),
    size: String(propertyData.size || "").trim(),
    phone: String(propertyData.phone || "").trim(),
    description: String(propertyData.description || "").trim(),
    status: "open"
  };

  if (!payload.title) {
    throw new Error("اشتہار کا عنوان لکھنا ضروری ہے۔");
  }
  if (payload.title.length > 100) {
    throw new Error("عنوان 100 حروف سے زیادہ نہیں ہو سکتا۔");
  }
  if (!payload.city) {
    throw new Error("شہر یا گاؤں کا نام لکھنا ضروری ہے۔");
  }
  if (payload.city.length > 60 || payload.area.length > 60) {
    throw new Error("شہر اور علاقے کا نام 60 حروف سے چھوٹا رکھیں۔");
  }
  if (payload.price.length > 60) {
    throw new Error("قیمت یا کرایہ کی تفصیل 60 حروف سے چھوٹی رکھیں۔");
  }
  if (payload.size.length > 60) {
    throw new Error("رقبے کی تفصیل 60 حروف سے چھوٹی رکھیں۔");
  }
  const phoneDigits = payload.phone.replace(/\D/g, "");
  if (phoneDigits.length < 10 || payload.phone.length > 20) {
    throw new Error("رابطے کا درست فون نمبر لکھیں (مثال: 03001234567)۔");
  }
  if (!payload.description) {
    throw new Error("تفصیل لکھنا ضروری ہے۔");
  }
  if (payload.description.length > 1000) {
    throw new Error("تفصیل 1000 حروف سے زیادہ نہیں ہو سکتی۔");
  }

  const docRef = await createDocument(COLLECTIONS.properties, payload);
  return { id: docRef.id, ...payload };
}

export async function getOpenProperties() {
  const all = await fetchDocuments(COLLECTIONS.properties);
  return sortNewestFirst(all.filter((item) => item.status === "open"));
}

export async function getMyProperties(uid) {
  if (!uid) return [];
  const mine = await fetchDocuments(COLLECTIONS.properties, "ownerUid", "==", uid);
  return sortNewestFirst(mine);
}

export async function setPropertyStatus(propertyId, status) {
  if (!propertyId) throw new Error("اشتہار کی معلومات موجود نہیں ہیں۔");
  if (status !== "open" && status !== "closed") {
    throw new Error("غلط حالت۔");
  }
  await updateDoc(doc(db, COLLECTIONS.properties, propertyId), { status });
}

export async function deleteProperty(propertyId) {
  if (!propertyId) throw new Error("اشتہار کی معلومات موجود نہیں ہیں۔");
  await deleteDoc(doc(db, COLLECTIONS.properties, propertyId));
}
