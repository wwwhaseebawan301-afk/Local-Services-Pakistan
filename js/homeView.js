import { renderSearchAndCategories } from "./categoriesSection.js";
import { createSearchState, attachSearchListener } from "./searchFilter.js";
import { renderProfileSection } from "./profileView.js";
import { getAllListings } from "./listingService.js";
import { renderAddListingSection } from "./addListingView.js";
import { renderListingsSection } from "./listingsListView.js";
import { getUserFavorites, toggleFavoriteListing } from "./favoriteService.js";
import { renderFavoritesSection } from "./favoritesView.js";

const TAB_INFO = {
  explore: {
    title: "ایکسپلور (Explore)",
    description: "یہاں کیٹیگریز، سرچ اور فلٹرز کا حصہ آئندہ مرحلے میں جوڑا جائے گا۔"
  },
  map: {
    title: "نقشہ (Map)",
    description: "یہاں لوکیشن اور نقشے کا حصہ آئندہ مرحلے میں شامل کیا جائے گا۔"
  }
};

function updateSearchSummary(state) {
  const statusEl = document.getElementById("search-summary-text");
  if (!statusEl) return;

  const catPart = state.categoryLabel
    ? `کیٹیگری: ${state.categoryLabel}`
    : "کیٹیگری: تمام";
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

  if (tabName === "favorites") {
    renderFavoritesSection(container, authState);
    return;
  }

  if (tabName === "home") {
    const searchState = createSearchState();
    let allListings = [];
    let favoriteIds = new Set();

    const statusBanner = document.createElement("section");
    statusBanner.className = "card";
    statusBanner.innerHTML = `
      <h2>موجودہ تلاش کی حالت</h2>
      <p id="search-summary-text">کیٹیگری: تمام | تلاش: خالی</p>
      <p id="listings-status-msg" style="margin-top: 6px; font-size: 0.85rem; color: #4b5563;">لسٹنگز لوڈ ہو رہی ہیں...</p>
    `;

    const listMount = document.createElement("div");
    listMount.id = "home-listings-mount";

    const addListingMount = document.createElement("div");
    addListingMount.id = "home-add-listing-mount";

    const handleToggleFavorite = async (item, btn) => {
      if (!authState || !authState.user) {
        alert("پسندیدہ میں محفوظ کرنے کے لیے پہلے Profile ٹیب سے لاگ ان کریں۔");
        return;
      }
      btn.disabled = true;
      try {
        const res = await toggleFavoriteListing(authState.user.uid, item);
        if (res.saved) {
          favoriteIds.add(item.id);
        } else {
          favoriteIds.delete(item.id);
        }
        refreshListView();
      } catch (err) {
        alert(err.message);
        btn.disabled = false;
      }
    };

    const refreshListView = () => {
      updateSearchSummary(searchState);
      listMount.innerHTML = "";
      renderListingsSection(listMount, allListings, searchState, {
        favoriteIds,
        onToggleFavorite: handleToggleFavorite,
        authState
      });
    };

    const searchAndCats = renderSearchAndCategories((selectedCat) => {
      if (searchState.categoryId === selectedCat.id) {
        searchState.categoryId = null;
        searchState.categoryLabel = "";
      } else {
        searchState.categoryId = selectedCat.id;
        searchState.categoryLabel = selectedCat.label;
      }
      refreshListView();
    });

    container.appendChild(searchAndCats);
    container.appendChild(statusBanner);
    container.appendChild(listMount);
    container.appendChild(addListingMount);

    renderAddListingSection(addListingMount, authState, async () => {
      const statusMsg = document.getElementById("listings-status-msg");
      if (statusMsg) statusMsg.textContent = "لسٹ تازہ ہو رہی ہے...";
      allListings = await getAllListings();
      if (statusMsg) statusMsg.textContent = "تازہ ترین لسٹنگز لوڈ ہو چکی ہیں۔";
      refreshListView();
    });

    const searchInput = document.getElementById("home-search-input");
    attachSearchListener(searchInput, searchState, (updatedState) => {
      searchState.query = updatedState.query;
      refreshListView();
    });

    const loadFavsPromise =
      authState && authState.user
        ? getUserFavorites(authState.user.uid).catch(() => [])
        : Promise.resolve([]);

    Promise.all([getAllListings(), loadFavsPromise])
      .then(([items, favs]) => {
        allListings = items;
        favoriteIds = new Set(favs.map((f) => f.listingId || f.id));
        const statusMsg = document.getElementById("listings-status-msg");
        if (statusMsg) statusMsg.textContent = "لسٹنگز تیار ہیں۔";
        refreshListView();
      })
      .catch((err) => {
        const statusMsg = document.getElementById("listings-status-msg");
        if (statusMsg) {
          statusMsg.style.color = "#dc2626";
          statusMsg.textContent = "لسٹنگز لوڈ کرنے میں مسئلہ آیا: " + err.message;
        }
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
