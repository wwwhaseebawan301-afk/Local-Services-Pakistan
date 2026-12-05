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

export const POST_TYPES = [
  { id: "news", label: "مقامی خبر" },
  { id: "announcement", label: "اہم اعلان" },
  { id: "lost", label: "گمشدہ / ملی ہوئی چیز" },
  { id: "blood", label: "خون کا عطیہ" },
  { id: "help", label: "مدد درکار" },
  { id: "event", label: "مقامی تقریب" }
];

export function getPostTypeLabel(typeId) {
  const found = POST_TYPES.find((t) => t.id === typeId);
  return found ? found.label : "دیگر";
}

function getTimeValue(post) {
  const t = post && post.createdAt;
  if (t && typeof t.toMillis === "function") return t.toMillis();
  return 0;
}

function sortNewestFirst(list) {
  return list.slice().sort((a, b) => getTimeValue(b) - getTimeValue(a));
}

export async function addCommunityPost(postData, currentUser) {
  if (!currentUser || !currentUser.uid) {
    throw new Error("پوسٹ کرنے کے لیے پہلے لاگ ان کریں۔");
  }

  const postType = POST_TYPES.some((t) => t.id === postData.postType)
    ? postData.postType
    : "news";

  const payload = {
    ownerUid: currentUser.uid,
    title: String(postData.title || "").trim(),
    postType,
    city: String(postData.city || "").trim(),
    area: String(postData.area || "").trim(),
    phone: String(postData.phone || "").trim(),
    description: String(postData.description || "").trim(),
    status: "open"
  };

  if (!payload.title) {
    throw new Error("پوسٹ کا عنوان لکھنا ضروری ہے۔");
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
  if (payload.phone) {
    const phoneDigits = payload.phone.replace(/\D/g, "");
    if (phoneDigits.length < 10 || payload.phone.length > 20) {
      throw new Error("فون نمبر درست لکھیں (مثال: 03001234567) یا خالی چھوڑ دیں۔");
    }
  }
  if (!payload.description) {
    throw new Error("تفصیل لکھنا ضروری ہے۔");
  }
  if (payload.description.length > 1000) {
    throw new Error("تفصیل 1000 حروف سے زیادہ نہیں ہو سکتی۔");
  }

  const docRef = await createDocument(COLLECTIONS.communityPosts, payload);
  return { id: docRef.id, ...payload };
}

export async function getOpenCommunityPosts() {
  const all = await fetchDocuments(COLLECTIONS.communityPosts);
  return sortNewestFirst(all.filter((post) => post.status === "open"));
}

export async function getMyCommunityPosts(uid) {
  if (!uid) return [];
  const mine = await fetchDocuments(
    COLLECTIONS.communityPosts,
    "ownerUid",
    "==",
    uid
  );
  return sortNewestFirst(mine);
}

export async function setCommunityPostStatus(postId, status) {
  if (!postId) throw new Error("پوسٹ کی معلومات موجود نہیں ہیں۔");
  if (status !== "open" && status !== "closed") {
    throw new Error("غلط حالت۔");
  }
  await updateDoc(doc(db, COLLECTIONS.communityPosts, postId), { status });
}

export async function deleteCommunityPost(postId) {
  if (!postId) throw new Error("پوسٹ کی معلومات موجود نہیں ہیں۔");
  await deleteDoc(doc(db, COLLECTIONS.communityPosts, postId));
}
