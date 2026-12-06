import { db } from "./firebaseConfig.js";
import { COLLECTIONS, fetchDocuments } from "./firestoreService.js";
import { REPORT_REASONS } from "./reportService.js";
import {
  doc,
  deleteDoc,
  updateDoc
} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";

const STATUS_INFO = {
  open: { label: "کھلی ہوئی", bg: "#fef3c7", color: "#92400e" },
  resolved: { label: "کارروائی ہو گئی", bg: "#dcfce7", color: "#166534" },
  dismissed: { label: "مسترد", bg: "#e5e7eb", color: "#374151" }
};

function reasonLabel(reasonId) {
  const found = REPORT_REASONS.find((r) => r.id === reasonId);
  return found ? found.label : reasonId || "نامعلوم";
}

function targetTypeLabel(type) {
  if (type === "job") return "💼 نوکری";
  if (type === "communityPost") return "👥 کمیونٹی پوسٹ";
  if (type === "property") return "🏠 پراپرٹی";
  if (type === "marketItem") return "🛒 خرید و فروخت";
  return "🏪 لسٹنگ";
}

export async function renderAdminSection(container, authState) {
  if (!container || !authState || !authState.profile) return;
  if (authState.profile.role !== "admin") return;

  const section = document.createElement("section");
  section.className = "card";
  section.innerHTML = `
    <h2>🛡️ ایڈمن پینل: رپورٹس</h2>
    <p id="admin-status" style="font-size: 0.85rem; color: #4b5563;">لوڈ ہو رہی ہیں...</p>
    <div id="admin-reports"></div>
  `;
  container.appendChild(section);

  const statusEl = section.querySelector("#admin-status");
  const listEl = section.querySelector("#admin-reports");

  const loadReports = async () => {
    listEl.innerHTML = "";
    statusEl.style.color = "#4b5563";
    statusEl.textContent = "رپورٹس لوڈ ہو رہی ہیں...";

    try {
      const reports = await fetchDocuments(COLLECTIONS.reports);
      reports.sort((a, b) => {
        const aOpen = a.status === "open" ? 0 : 1;
        const bOpen = b.status === "open" ? 0 : 1;
        return aOpen - bOpen;
      });

      const openCount = reports.filter((r) => r.status === "open").length;
      statusEl.textContent = `کل رپورٹس: ${reports.length} | کھلی ہوئی: ${openCount}`;

      if (reports.length === 0) {
        statusEl.textContent = "ابھی کوئی رپورٹ موجود نہیں ہے۔";
        return;
      }

      reports.forEach((rep) => {
        const info = STATUS_INFO[rep.status] || STATUS_INFO.open;
        const isOpen = rep.status === "open";

        const card = document.createElement("div");
        card.style.cssText =
          "border: 1px solid #e5e7eb; border-radius: 8px; padding: 10px; margin-top: 8px; background: #f9fafb; font-size: 0.85rem;";
        card.innerHTML = `
          <div style="display: flex; justify-content: space-between; align-items: center; gap: 6px; flex-wrap: wrap;">
            <strong>${targetTypeLabel(rep.targetType)}: ${rep.listingTitle || "بغیر نام"}</strong>
            <span style="background: ${info.bg}; color: ${info.color}; padding: 2px 8px; border-radius: 999px; font-size: 0.76rem;">${info.label}</span>
          </div>
          <p style="margin: 6px 0 0;"><strong>وجہ:</strong> ${reasonLabel(rep.reason)}</p>
          ${rep.details ? `<p style="margin: 4px 0 0;">${rep.details}</p>` : ""}
          ${
            isOpen
              ? `<div style="display: flex; gap: 6px; flex-wrap: wrap; margin-top: 8px;">
                   <button type="button" class="adm-delete-btn" style="background: #fee2e2; color: #991b1b; border: 1px solid #fecaca; border-radius: 6px; padding: 5px 10px; font-size: 0.78rem; cursor: pointer;">لسٹنگ حذف کریں</button>
                   <button type="button" class="adm-dismiss-btn" style="background: #e5e7eb; color: #374151; border: 1px solid #d1d5db; border-radius: 6px; padding: 5px 10px; font-size: 0.78rem; cursor: pointer;">رپورٹ مسترد کریں</button>
                 </div>`
              : ""
          }
        `;

        const delBtn = card.querySelector(".adm-delete-btn");
        const disBtn = card.querySelector(".adm-dismiss-btn");

        if (delBtn) {
          delBtn.addEventListener("click", async () => {
            const sure = confirm(
              "کیا آپ واقعی یہ لسٹنگ ہمیشہ کے لیے حذف کرنا چاہتے ہیں؟"
            );
            if (!sure) return;
            delBtn.disabled = true;
            if (disBtn) disBtn.disabled = true;
            try {
              if (rep.targetType === "job") {
                await deleteDoc(doc(db, COLLECTIONS.jobs, rep.listingId));
              } else if (rep.targetType === "communityPost") {
                await deleteDoc(doc(db, COLLECTIONS.communityPosts, rep.listingId));
              } else if (rep.targetType === "property") {
                await deleteDoc(doc(db, COLLECTIONS.properties, rep.listingId));
              } else if (rep.targetType === "marketItem") {
                await deleteDoc(doc(db, COLLECTIONS.marketplaceListings, rep.listingId));
              } else {
                await deleteDoc(doc(db, COLLECTIONS.businesses, rep.listingId));
                await deleteDoc(doc(db, COLLECTIONS.serviceProviders, rep.listingId));
              }
              await updateDoc(doc(db, COLLECTIONS.reports, rep.id), {
                status: "resolved"
              });
              await loadReports();
            } catch (err) {
              delBtn.disabled = false;
              if (disBtn) disBtn.disabled = false;
              statusEl.style.color = "#dc2626";
              statusEl.textContent = "حذف نہیں ہو سکا: " + err.message;
            }
          });
        }

        if (disBtn) {
          disBtn.addEventListener("click", async () => {
            disBtn.disabled = true;
            if (delBtn) delBtn.disabled = true;
            try {
              await updateDoc(doc(db, COLLECTIONS.reports, rep.id), {
                status: "dismissed"
              });
              await loadReports();
            } catch (err) {
              disBtn.disabled = false;
              if (delBtn) delBtn.disabled = false;
              statusEl.style.color = "#dc2626";
              statusEl.textContent = "رپورٹ مسترد نہیں ہو سکی: " + err.message;
            }
          });
        }

        listEl.appendChild(card);
      });
    } catch (err) {
      statusEl.style.color = "#dc2626";
      statusEl.textContent = "رپورٹس لوڈ کرنے میں مسئلہ آیا: " + err.message;
    }
  };

  await loadReports();
}
