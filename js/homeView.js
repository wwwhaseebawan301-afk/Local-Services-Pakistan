import { renderSearchAndCategories } from "./categoriesSection.js";
import { createSearchState, attachSearchListener } from "./searchFilter.js";
import { renderProfileSection } from "./profileView.js";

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
  }
};

function updateSearchSummary(state) {
  const statusEl = document.getElementById("search-summary-text");
  if (!statusEl) return;

  const catPart = state.categoryLabel
    ? `کیٹیگری: ${state.categoryLabel}`
    : "کیٹیگری: کوئی نہیں";
  const queryPart = state.query
    ? `تلاش: "${state.query}"`
    : "تلاش: خالی";

  statusEl.textContent = `${catPart} | ${queryPart}`;
}

export function renderTabView(tabName, authState = null) {
  const container = document.getElementById("app-view");
  if (!container) return;

  container.innerHTML = "";

  if (tabName === "profile") {
    renderProfileSection(container, authState);
    return;
  }

  if (tabName === "home") {
    const searchState = createSearchState();

    const statusBanner = document.createElement("section");
    statusBanner.className = "card";
    statusBanner.innerHTML = `
      <h2>موجودہ تلاش کی حالت</h2>
      <p id="search-summary-text">کیٹیگری: کوئی نہیں | تلاش: خالی</p>
    `;

    const searchAndCats = renderSearchAndCategories((selectedCat) => {
      searchState.categoryId = selectedCat.id;
      searchState.categoryLabel = selectedCat.label;
      updateSearchSummary(searchState);
    });

    container.appendChild(searchAndCats);
    container.appendChild(statusBanner);

    const searchInput = document.getElementById("home-search-input");
    attachSearchListener(searchInput, searchState, (updatedState) => {
      updateSearchSummary(updatedState);
    });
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
