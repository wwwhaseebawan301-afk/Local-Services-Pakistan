import { db } from "./firebaseConfig.js";
import {
  collection,
  addDoc,
  getDocs,
  query,
  where,
  serverTimestamp
} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";

export const COLLECTIONS = {
  users: "users",
  businesses: "businesses",
  serviceProviders: "serviceProviders",
  categories: "categories",
  reviews: "reviews",
  favorites: "favorites",
  inquiries: "inquiries",
  bookings: "bookings",
  reports: "reports",
  jobs: "jobs",
  marketplaceListings: "marketplaceListings",
  properties: "properties",
  communityPosts: "communityPosts",
  notifications: "notifications",
  advertisements: "advertisements",
  adminLogs: "adminLogs"
};

// Khatarnak HTML symbols ko mehfooz banata hai (XSS se bachao).
// "&" ko jaan boojh kar nahi chheda, taake dobara safai par bhi
// matn kharab na ho.
function makeSafeText(value) {
  if (typeof value !== "string") return value;
  return value
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function makeSafeData(data) {
  const safe = {};
  Object.keys(data).forEach((key) => {
    safe[key] = makeSafeText(data[key]);
  });
  return safe;
}

export async function createDocument(collectionName, data) {
  const ref = collection(db, collectionName);
  const payload = {
    ...data,
    createdAt: serverTimestamp()
  };
  return await addDoc(ref, payload);
}

export async function fetchDocuments(collectionName, fieldName = null, op = "==", value = null) {
  const ref = collection(db, collectionName);
  const q = fieldName && value !== null ? query(ref, where(fieldName, op, value)) : ref;
  const snapshot = await getDocs(q);
  return snapshot.docs.map((doc) => ({
    id: doc.id,
    ...makeSafeData(doc.data())
  }));
}
