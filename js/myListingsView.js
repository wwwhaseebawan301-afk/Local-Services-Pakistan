import { db } from "./firebaseConfig.js";
import { COLLECTIONS, fetchDocuments } from "./firestoreService.js";
import { MAIN_CATEGORIES } from "./categoriesSection.js";
import { doc, deleteDoc } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";

function getCategoryLabel(categoryId) {
  const found = MAIN_CATEGORIES.find((cat) => cat.id === categoryId);
  return found ? found.label : categoryId || "دیگر";
}

export async function getUserOwnedListings(userUid) {
  if (!userUid) return [];
  const [businesses, providers] = await Promise.all([
    fetchDocuments(COLLECTIONS.businesses, "ownerUid", "==", userUid),
    fetchDocuments(COLLECTIONS.serviceProviders, "ownerUid", "==", userUid)
  ]);
  return [
    ...businesses.map((b) => ({ ...b, _collection: COLLECTIONS.businesses })),
    ...providers.map((p) => ({ ...p, _collection: COLLECTIONS.serviceProviders }))
  ];
}

export async function deleteListingById(listingId, collectionName) {
  if (!listingId || !collectionName) {
    throw new Error("لسٹنگ کی آئی ڈی موجود نہیں ہے۔");
  }
  await deleteDoc(doc(db, collectionName, listingId));
}

export async function renderMyListingsSection(container, authState) {
  if (!container || !authState || !authState.user) return;

  const section = document.createElement("section");
  section.className = "card";
  section.innerHTML = `
    <h2>میری شامل کردہ لسٹنگز</h2>
    <p id="my-listings-status" style="font-size: 0.85rem; color: #4b5563;">لوڈ ہو رہی ہیں...</p>
    <div id="my-listings-list"></div>
  `;
  container.appendChild(section);

  const statusEl = section.querySelector("#my-listings-status");
  const listEl = section.querySelector("#my-listings-list");

  const loadMyListings = async () => {
    listEl.innerHTML = "";
    statusEl.style.color = "#4b5563";
    statusEl.textContent = "لسٹنگز لوڈ ہو رہی ہیں...";

    try {
      const items = await getUserOwnedListings(authState.user.uid);
      if (items.length === 0) {
        statusEl.textContent = "آپ نے ابھی کوئی لسٹنگ شامل نہیں کی۔";
        return;
      }

      statusEl.textContent = `کل لسٹنگز: ${items.length}`;

      items.forEach((item) => {
        const card = document.createElement("article");
        card.style.cssText =
          "border: 1px solid #e5e7eb; border-radius: 10px; padding: 10px 12px; margin-top: 8px; background: #fafafa;";

        const locationText = [item.area, item.city].filter(Boolean).join("، ");

        card.innerHTML = `
          <div style="display: flex; justify-content: space-between; align-items: center; gap: 8px;">
            <strong style="font-size: 0.96rem;">${item.title || "بغیر نام"}</strong>
            <button type="button" class="del-listing-btn" style="background: #fee2e2; color: #b91c1c; border: 1px solid #fecaca; border-radius: 8px; padding: 4px 10px; font-size: 0.78rem; cursor: pointer;">
              حذف کریں
            </button>
          </div>
          <p style="margin: 4px 0 0; font-size: 0.82rem; color: #4b5563;">
            <strong>کیٹیگری:</strong> ${getCategoryLabel(item.categoryId)}
            ${locationText ? ` | <strong>مقام:</strong> ${locationText}` : ""}
          </p>
        `;

        const delBtn = card.querySelector(".del-listing-btn");
        delBtn.addEventListener("click", async () => {
          delBtn.disabled = true;
          delBtn.textContent = "حذف ہو رہا ہے...";
          try {
            await deleteListingById(item.id, item._collection);
            await loadMyListings();
          } catch (err) {
            delBtn.disabled = false;
            delBtn.textContent = "حذف کریں";
            statusEl.style.color = "#dc2626";
            statusEl.textContent = "حذف کرنے میں مسئلہ آیا: " + err.message;
          }
        });

        listEl.appendChild(card);
      });
    } catch (err) {
      statusEl.style.color = "#dc2626";
      statusEl.textContent = "لوڈ کرنے میں مسئلہ آیا: " + err.message;
    }
  };

  await loadMyListings();
}
