import { app, db } from "./firebaseConfig.js";
import {
  getAuth,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  onAuthStateChanged,
  EmailAuthProvider,
  reauthenticateWithCredential,
  deleteUser
} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js";
import {
  doc,
  setDoc,
  getDoc,
  deleteDoc,
  serverTimestamp
} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";
import { COLLECTIONS, fetchDocuments } from "./firestoreService.js";

export const auth = getAuth(app);

export async function registerUser({ fullName, email, password, role }) {
  const userCredential = await createUserWithEmailAndPassword(auth, email, password);
  const user = userCredential.user;

  const userProfile = {
    uid: user.uid,
    fullName: String(fullName || "").trim(),
    email: String(email || "").trim().toLowerCase(),
    role: role || "customer",
    showPhonePublicly: false,
    createdAt: serverTimestamp()
  };

  await setDoc(doc(db, COLLECTIONS.users, user.uid), userProfile);
  return userProfile;
}

export async function loginUser(email, password) {
  const userCredential = await signInWithEmailAndPassword(auth, email, password);
  return userCredential.user;
}

export async function logoutUser() {
  await signOut(auth);
}

export async function getUserProfile(uid) {
  try {
    const snap = await getDoc(doc(db, COLLECTIONS.users, uid));
    return snap.exists() ? snap.data() : null;
  } catch (err) {
    return null;
  }
}

export function watchAuthState(callback) {
  return onAuthStateChanged(auth, async (user) => {
    if (!user) {
      callback(null);
      return;
    }
    const profile = await getUserProfile(user.uid);
    callback({ user, profile });
  });
}

// اکاؤنٹ اور اس کا ڈیٹا مستقل طور پر ختم کرتا ہے۔
export async function deleteMyAccount(password) {
  const user = auth.currentUser;
  if (!user) {
    throw new Error("پہلے لاگ ان کریں۔");
  }
  if (!password) {
    throw new Error("اپنا پاس ورڈ درج کریں۔");
  }

  // 1) پاس ورڈ دوبارہ جانچنا (غلط ہو تو یہیں رک جائے گا، کچھ نہیں مٹے گا)
  try {
    const credential = EmailAuthProvider.credential(user.email, password);
    await reauthenticateWithCredential(user, credential);
  } catch (err) {
    throw new Error("پاس ورڈ درست نہیں ہے۔");
  }

  const uid = user.uid;

  // 2) اس کی لسٹنگز، پسندیدہ اور ریویوز مٹانا
  const [businesses, providers, favorites, reviews, jobs, posts, properties, marketItems] = await Promise.all([
    fetchDocuments(COLLECTIONS.businesses, "ownerUid", "==", uid),
    fetchDocuments(COLLECTIONS.serviceProviders, "ownerUid", "==", uid),
    fetchDocuments(COLLECTIONS.favorites, "userUid", "==", uid),
    fetchDocuments(COLLECTIONS.reviews, "userUid", "==", uid),
    fetchDocuments(COLLECTIONS.jobs, "ownerUid", "==", uid),
    fetchDocuments(COLLECTIONS.communityPosts, "ownerUid", "==", uid),
    fetchDocuments(COLLECTIONS.properties, "ownerUid", "==", uid),
    fetchDocuments(COLLECTIONS.marketplaceListings, "ownerUid", "==", uid)
  ]);

  const deletions = [
    ...businesses.map((d) => deleteDoc(doc(db, COLLECTIONS.businesses, d.id))),
    ...providers.map((d) => deleteDoc(doc(db, COLLECTIONS.serviceProviders, d.id))),
    ...favorites.map((d) => deleteDoc(doc(db, COLLECTIONS.favorites, d.id))),
    ...reviews.map((d) => deleteDoc(doc(db, COLLECTIONS.reviews, d.id))),
    ...jobs.map((d) => deleteDoc(doc(db, COLLECTIONS.jobs, d.id))),
    ...posts.map((d) => deleteDoc(doc(db, COLLECTIONS.communityPosts, d.id))),
    ...properties.map((d) => deleteDoc(doc(db, COLLECTIONS.properties, d.id))),
    ...marketItems.map((d) => deleteDoc(doc(db, COLLECTIONS.marketplaceListings, d.id)))
  ];
  await Promise.all(deletions);

  // 3) پروفائل مٹانا، پھر لاگ ان اکاؤنٹ
  await deleteDoc(doc(db, COLLECTIONS.users, uid));
  await deleteUser(user);
}
