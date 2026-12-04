import { db } from "./firebaseConfig.js";
import { COLLECTIONS, fetchDocuments } from "./firestoreService.js";
import { doc, updateDoc } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";

export async function renderAdminListingsSection(container, authState) {
  if (!container || !authState || !authState.profile) return;
  if (authState.profile.role !== "admin") return;

  const section = document.createElement("section");
  section.className = "card";
  section.innerHTML = `
    <h2>✅ ایڈمن پینل: لسٹنگز کی تصدیق</h2>
    <p id="adm-ver-status" style="font-size: 0.85rem; color: #4b5563;">لوڈ ہو رہی ہیں...</p>
    <div id="adm-ver-list"></div>
  `;
  container.appendChild(section);

  const statusEl = section.querySelector("#adm-ver-status");
  const listEl = section.querySelector("#adm-ver-list");

  const load = async () => {
    listEl.innerHTML = "";
    try {
      const [businesses, providers] = await Promise.all([
        fetchDocuments(COLLECTIONS.businesses),
        fetchDocuments(COLLECTIONS.serviceProviders)
      ]);
      const items = [
        ...businesses.map((b) => ({ ...b, _collection: COLLECTIONS.businesses })),
        ...providers.map((p) => ({ ...p, _collection: COLLECTIONS.serviceProviders }))
      ];

      const verifiedCount = items.filter((i) => i.verified === true).length;
      statusEl.style.color = "#4b5563";
      statusEl.textContent = `کل لسٹنگز: ${items.length} | تصدیق شدہ: ${verifiedCount}`;

      items.forEach((item) => {
        const isVerified = item.verified === true;
        const row = document.createElement("div");
        row.style.cssText =
          "border: 1px solid #e5e7eb; border-radius: 8px; padding: 10px; margin-top: 8px; background: #f9fafb; font-size: 0.85rem; display: flex; justify-content: space-between; align-items: center; gap: 8px;";
        row.innerHTML = `
          <div>
            <strong>${item.title || "بغیر نام"}</strong>
            <div style="color: #6b7280; font-size: 0.78rem;">${[item.area, item.city].filter(Boolean).join("، ")}</div>
          </div>
          <button type="button" style="white-space: nowrap; border-radius: 6px; padding: 6px 10px; font-size: 0.78rem; cursor: pointer; border: 1px solid ${isVerified ? "#d1d5db" : "#bbf7d0"}; background: ${isVerified ? "#f3f4f6" : "#dcfce7"}; color: ${isVerified ? "#374151" : "#166534"};">
            ${isVerified ? "تصدیق ہٹائیں" : "✅ تصدیق کریں"}
          </button>
        `;

        const btn = row.querySelector("button");
        btn.addEventListener("click", async () => {
          btn.disabled = true;
          try {
            await updateDoc(doc(db, item._collection, item.id), {
              verified: !isVerified
            });
            await load();
          } catch (err) {
            btn.disabled = false;
            statusEl.style.color = "#dc2626";
            statusEl.textContent = "تبدیلی نہیں ہو سکی: " + err.message;
          }
        });

        listEl.appendChild(row);
      });
    } catch (err) {
      statusEl.style.color = "#dc2626";
      statusEl.textContent = "لوڈ کرنے میں مسئلہ آیا: " + err.message;
    }
  };

  await load();
}
