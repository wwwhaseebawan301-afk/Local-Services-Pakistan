import { db } from "./firebaseConfig.js";
import { COLLECTIONS, fetchDocuments } from "./firestoreService.js";
import { MAIN_CATEGORIES } from "./categoriesSection.js";
import { getSubCategoryLabel } from "./subCategories.js";
import {
  doc,
  deleteDoc,
  updateDoc
} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";

function getCategoryLabel(categoryId) {
  const found = MAIN_CATEGORIES.find((cat) => cat.id === categoryId);
  return found ? found.label : categoryId || "دیگر";
}

// ڈیٹا پڑھتے وقت خطرناک علامتیں محفوظ شکل میں آتی ہیں۔
// ترمیم کے فارم میں دکھانے کے لیے انہیں واپس عام شکل دیتے ہیں۔
function decodeText(value) {
  return String(value || "")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'");
}

const INPUT_STYLE =
  "width: 100%; padding: 8px 10px; margin-bottom: 8px; border: 1px solid #d1d5db; border-radius: 8px; font-size: 0.88rem;";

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

export async function updateListingById(listingId, collectionName, fields) {
  if (!listingId || !collectionName) {
    throw new Error("لسٹنگ کی آئی ڈی موجود نہیں ہے۔");
  }

  const clean = {
    title: String(fields.title || "").trim(),
    city: String(fields.city || "").trim(),
    area: String(fields.area || "").trim(),
    phone: String(fields.phone || "").trim(),
    description: String(fields.description || "").trim()
  };

  if (!clean.title || !clean.city) {
    throw new Error("نام اور شہر درج کرنا ضروری ہے۔");
  }
  if (clean.title.length > 100) {
    throw new Error("نام 100 حروف سے زیادہ نہیں ہو سکتا۔");
  }
  if (clean.city.length > 60) {
    throw new Error("شہر کا نام 60 حروف سے زیادہ نہیں ہو سکتا۔");
  }
  if (clean.description.length > 1000) {
    throw new Error("تفصیل 1000 حروف سے زیادہ نہیں ہو سکتی۔");
  }

  await updateDoc(doc(db, collectionName, listingId), clean);
  return clean;
}

function buildEditForm(mount, item, onSaved, onCancel) {
  mount.innerHTML = `
    <div style="margin-top: 10px; padding-top: 10px; border-top: 1px dashed #d1d5db;">
      <p class="edit-msg" style="margin: 0 0 6px; font-size: 0.82rem; color: #0f766e;"></p>
      <form class="edit-form">
        <input class="edit-title" type="text" placeholder="نام *" required style="${INPUT_STYLE}" />
        <input class="edit-city" type="text" placeholder="شہر *" required style="${INPUT_STYLE}" />
        <input class="edit-area" type="text" placeholder="علاقہ / محلہ" style="${INPUT_STYLE}" />
        <input class="edit-phone" type="tel" placeholder="فون نمبر" style="${INPUT_STYLE}" />
        <textarea class="edit-desc" rows="3" placeholder="تفصیل" style="${INPUT_STYLE}"></textarea>
        <div style="display: flex; gap: 8px;">
          <button type="submit" style="flex: 1; padding: 8px; background: #0f766e; color: #fff; border: none; border-radius: 8px; font-size: 0.85rem; cursor: pointer;">تبدیلیاں محفوظ کریں</button>
          <button type="button" class="edit-cancel" style="flex: 1; padding: 8px; background: #e5e7eb; color: #374151; border: none; border-radius: 8px; font-size: 0.85rem; cursor: pointer;">منسوخ کریں</button>
        </div>
      </form>
    </div>
  `;

  const form = mount.querySelector(".edit-form");
  const msgEl = mount.querySelector(".edit-msg");
  const titleEl = mount.querySelector(".edit-title");
  const cityEl = mount.querySelector(".edit-city");
  const areaEl = mount.querySelector(".edit-area");
  const phoneEl = mount.querySelector(".edit-phone");
  const descEl = mount.querySelector(".edit-desc");

  titleEl.value = decodeText(item.title);
  cityEl.value = decodeText(item.city);
  areaEl.value = decodeText(item.area);
  phoneEl.value = decodeText(item.phone);
  descEl.value = decodeText(item.description);

  mount.querySelector(".edit-cancel").addEventListener("click", onCancel);

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    msgEl.style.color = "#0f766e";
    msgEl.textContent = "محفوظ ہو رہا ہے...";
    try {
      await updateListingById(item.id, item._collection, {
        title: titleEl.value,
        city: cityEl.value,
        area: areaEl.value,
        phone: phoneEl.value,
        description: descEl.value
      });
      onSaved();
    } catch (err) {
      msgEl.style.color = "#dc2626";
      msgEl.textContent = "محفوظ نہیں ہو سکا: " + err.message;
    }
  });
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
        const subLabel = getSubCategoryLabel(item.subCategoryId);

        card.innerHTML = `
          <div style="display: flex; justify-content: space-between; align-items: center; gap: 8px;">
            <strong style="font-size: 0.96rem;">${item.title || "بغیر نام"}</strong>
            <div style="display: flex; gap: 6px;">
              <button type="button" class="edit-listing-btn" style="background: #eff6ff; color: #1d4ed8; border: 1px solid #bfdbfe; border-radius: 8px; padding: 4px 10px; font-size: 0.78rem; cursor: pointer;">
                ✏️ ترمیم
              </button>
              <button type="button" class="del-listing-btn" style="background: #fee2e2; color: #b91c1c; border: 1px solid #fecaca; border-radius: 8px; padding: 4px 10px; font-size: 0.78rem; cursor: pointer;">
                حذف کریں
              </button>
            </div>
          </div>
          <p style="margin: 4px 0 0; font-size: 0.82rem; color: #4b5563;">
            <strong>کیٹیگری:</strong> ${getCategoryLabel(item.categoryId)}${subLabel ? " / " + subLabel : ""}
            ${locationText ? ` | <strong>مقام:</strong> ${locationText}` : ""}
          </p>
          <div class="edit-mount"></div>
        `;

        const delBtn = card.querySelector(".del-listing-btn");
        const editBtn = card.querySelector(".edit-listing-btn");
        const editMount = card.querySelector(".edit-mount");
        let isEditOpen = false;

        editBtn.addEventListener("click", () => {
          if (isEditOpen) {
            editMount.innerHTML = "";
            isEditOpen = false;
            return;
          }
          isEditOpen = true;
          buildEditForm(
            editMount,
            item,
            async () => {
              await loadMyListings();
            },
            () => {
              editMount.innerHTML = "";
              isEditOpen = false;
            }
          );
        });

        delBtn.addEventListener("click", async () => {
          const sure = confirm("کیا آپ واقعی یہ لسٹنگ حذف کرنا چاہتے ہیں؟");
          if (!sure) return;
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
