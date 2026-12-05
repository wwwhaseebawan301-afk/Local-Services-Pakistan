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

export const JOB_TYPES = [
  { id: "fullTime", label: "فل ٹائم" },
  { id: "partTime", label: "پارٹ ٹائم" },
  { id: "daily", label: "دیہاڑی / مزدوری" },
  { id: "skilled", label: "ہنر مند کام" },
  { id: "other", label: "دیگر" }
];

export function getJobTypeLabel(typeId) {
  const found = JOB_TYPES.find((t) => t.id === typeId);
  return found ? found.label : "دیگر";
}

function getTimeValue(job) {
  const t = job && job.createdAt;
  if (t && typeof t.toMillis === "function") return t.toMillis();
  return 0;
}

function sortNewestFirst(list) {
  return list.slice().sort((a, b) => getTimeValue(b) - getTimeValue(a));
}

export async function addJob(jobData, currentUser) {
  if (!currentUser || !currentUser.uid) {
    throw new Error("نوکری پوسٹ کرنے کے لیے پہلے لاگ ان کریں۔");
  }

  const jobType = JOB_TYPES.some((t) => t.id === jobData.jobType)
    ? jobData.jobType
    : "other";

  const payload = {
    ownerUid: currentUser.uid,
    title: String(jobData.title || "").trim(),
    jobType,
    city: String(jobData.city || "").trim(),
    area: String(jobData.area || "").trim(),
    salary: String(jobData.salary || "").trim(),
    phone: String(jobData.phone || "").trim(),
    description: String(jobData.description || "").trim(),
    status: "open"
  };

  if (!payload.title) {
    throw new Error("نوکری کا عنوان لکھنا ضروری ہے۔");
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
  if (payload.salary.length > 60) {
    throw new Error("تنخواہ کی تفصیل 60 حروف سے چھوٹی رکھیں۔");
  }
  const phoneDigits = payload.phone.replace(/\D/g, "");
  if (phoneDigits.length < 10 || payload.phone.length > 20) {
    throw new Error("رابطے کا درست فون نمبر لکھیں (مثال: 03001234567)۔");
  }
  if (!payload.description) {
    throw new Error("کام کی مختصر تفصیل لکھنا ضروری ہے۔");
  }
  if (payload.description.length > 1000) {
    throw new Error("تفصیل 1000 حروف سے زیادہ نہیں ہو سکتی۔");
  }

  const docRef = await createDocument(COLLECTIONS.jobs, payload);
  return { id: docRef.id, ...payload };
}

export async function getOpenJobs() {
  const all = await fetchDocuments(COLLECTIONS.jobs);
  return sortNewestFirst(all.filter((job) => job.status === "open"));
}

export async function getMyJobs(uid) {
  if (!uid) return [];
  const mine = await fetchDocuments(COLLECTIONS.jobs, "ownerUid", "==", uid);
  return sortNewestFirst(mine);
}

export async function setJobStatus(jobId, status) {
  if (!jobId) throw new Error("نوکری کی معلومات موجود نہیں ہیں۔");
  if (status !== "open" && status !== "closed") {
    throw new Error("غلط حالت۔");
  }
  await updateDoc(doc(db, COLLECTIONS.jobs, jobId), { status });
}

export async function deleteJob(jobId) {
  if (!jobId) throw new Error("نوکری کی معلومات موجود نہیں ہیں۔");
  await deleteDoc(doc(db, COLLECTIONS.jobs, jobId));
}
