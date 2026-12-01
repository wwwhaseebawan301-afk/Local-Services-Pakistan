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
    ...doc.data()
  }));
}
