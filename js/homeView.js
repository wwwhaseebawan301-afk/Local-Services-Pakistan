import { renderSearchAndCategories } from "./categoriesSection.js";

const TAB_INFO = {
  explore: {
    title: "ایکسپلور (Explore)",
    description: "یہاں کیٹیگریز، سرچ اور فلٹرز کا حصہ آئندہ مرحلے میں جوڑا جائے گا۔"
  },
  map: {
    title: "نقشہ (Map)",
    description: "یہاں لوکیشن اور نقشے کا حصہ آئندہ مرحلے میں شامل کیا جائے گا۔"
  },
  favorites: {
    title: "پسندیدہ (Favorites)",
    description: "یہاں آپ کی محفوظ کردہ دکانیں اور سروسز دکھائی جائیں گی۔"
  },
  profile: {
    title: "پروفائل (Profile)",
    description: "یہاں اکاؤنٹ، زبان اور سیٹنگز کا حصہ آئندہ مرحلے میں شامل کیا جائے گا۔"
  }
};

export function renderTabView(tabName) {
  const container = document.getElementById("app-view");
  if (!container) return;

  container.innerHTML = "";

  if (tabName === "home") {
    const statusBanner = document.createElement("section");
    statusBanner.className = "card";
    statusBanner.innerHTML = `
      <h2>منتخب کیٹیگری</h2>
      <p id="selected-category-text">ابھی کوئی کیٹیگری منتخب نہیں کی گئی۔</p>
    `;

    const searchAndCats = renderSearchAndCategories((selectedCat) => {
      const statusEl = document.getElementById("selected-category-text");
      if (statusEl) {
        statusEl.textContent = `منتخب کیٹیگری: ${selectedCat.label}`;
      }
    });

    container.appendChild(searchAndCats);
    container.appendChild(statusBanner);
    return;
  }

  const info = TAB_INFO[tabName] || TAB_INFO.explore;
  const card = document.createElement("section");
  card.className = "card";
  card.innerHTML = `
    <h2>${info.title}</h2>
    <p>${info.description}</p>
  `;
  container.appendChild(card);
}
