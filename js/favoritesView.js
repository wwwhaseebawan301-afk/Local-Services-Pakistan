import { MAIN_CATEGORIES } from "./categoriesSection.js";
import { getUserFavorites, toggleFavoriteListing } from "./favoriteService.js";

function getCategoryLabel(categoryId) {
  const found = MAIN_CATEGORIES.find((cat) => cat.id === categoryId);
  return found ? found.label : categoryId || "دیگر";
}

export async function renderFavoritesSection(container, authState) {
  if (!container) return;

  const section = document.createElement("section");
  section.className = "card";

  if (!authState || !authState.user) {
    section.innerHTML = `
      <h2>پسندیدہ لسٹنگز (Favorites)</h2>
      <p>اپنی محفوظ کردہ سروسز اور دکانیں دیکھنے کے لیے پہلے <strong>Profile</strong> ٹیب سے لاگ ان کریں۔</p>
    `;
    container.appendChild(section);
    return;
  }

  section.innerHTML = `
    <h2>پسندیدہ لسٹنگز (Favorites)</h2>
    <p id="fav-status-text" style="font-size: 0.9rem; color: #4b5563;">لوڈ ہو رہا ہے...</p>
    <div id="fav-items-list"></div>
  `;
  container.appendChild(section);

  const statusEl = section.querySelector("#fav-status-text");
  const listEl = section.querySelector("#fav-items-list");

  const loadFavorites = async () => {
    statusEl.textContent = "پسندیدہ لسٹنگز لوڈ ہو رہی ہیں...";
    listEl.innerHTML = "";

    try {
      const favs = await getUserFavorites(authState.user.uid);
      if (favs.length === 0) {
        statusEl.textContent = "آپ نے ابھی کوئی لسٹنگ پسندیدہ میں محفوظ نہیں کی۔";
        return;
      }

      statusEl.textContent = `محفوظ شدہ آئٹمز: ${favs.length}`;

      favs.forEach((fav) => {
        const card = document.createElement("article");
        card.style.cssText =
          "border: 1px solid #e5e7eb; border-radius: 10px; padding: 12px; margin-top: 10px; background: #fafafa;";

        const locationText = [fav.area, fav.city].filter(Boolean).join("، ");

        card.innerHTML = `
          <div style="display: flex; justify-content: space-between; align-items: center; gap: 8px; margin-bottom: 6px;">
            <strong style="font-size: 1rem;">${fav.title || "بغیر نام"}</strong>
            <button type="button" class="remove-fav-btn" style="background: #fee2e2; color: #b91c1c; border: 1px solid #fecaca; border-radius: 8px; padding: 4px 10px; font-size: 0.8rem; cursor: pointer;">
              ہٹائیں
            </button>
          </div>
          <p style="margin: 0 0 6px; font-size: 0.85rem; color: #4b5563;">
            <strong>کیٹیگری:</strong> ${getCategoryLabel(fav.categoryId)}
            ${locationText ? ` | <strong>مقام:</strong> ${locationText}` : ""}
          </p>
          ${
            fav.description
              ? `<p style="margin: 0 0 6px; font-size: 0.9rem;">${fav.description}</p>`
              : ""
          }
          ${
            fav.phone
              ? `<p style="margin: 0; font-size: 0.85rem; color: #0f766e;"><strong>رابطہ:</strong> ${fav.phone}</p>`
              : ""
          }
        `;

        const removeBtn = card.querySelector(".remove-fav-btn");
        removeBtn.addEventListener("click", async () => {
          removeBtn.disabled = true;
          removeBtn.textContent = "ہٹ رہا ہے...";
          try {
            await toggleFavoriteListing(authState.user.uid, {
              id: fav.listingId || fav.id,
              title: fav.title
            });
            await loadFavorites();
          } catch (err) {
            removeBtn.disabled = false;
            removeBtn.textContent = "ہٹائیں";
            statusEl.style.color = "#dc2626";
            statusEl.textContent = "ہٹانے میں مسئلہ آیا: " + err.message;
          }
        });

        listEl.appendChild(card);
      });
    } catch (err) {
      statusEl.style.color = "#dc2626";
      statusEl.textContent = "لوڈ کرنے میں مسئلہ آیا: " + err.message;
    }
  };

  await loadFavorites();
}
