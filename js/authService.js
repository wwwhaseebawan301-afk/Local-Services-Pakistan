import { app, db } from "./firebaseConfig.js";
import {
  getAuth,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  onAuthStateChanged
} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js";
import {
  doc,
  setDoc,
  getDoc,
  serverTimestamp
} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";
import { COLLECTIONS } from "./firestoreService.js";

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
