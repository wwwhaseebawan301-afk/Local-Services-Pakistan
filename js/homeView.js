import { renderSearchAndCategories } from "./categoriesSection.js";
import { createSearchState, attachSearchListener } from "./searchFilter.js";
import { renderProfileSection } from "./profileView.js";
import { getAllListings } from "./listingService.js";
import { renderAddListingSection } from "./addListingView.js";
import { renderListingsSection } from "./listingsListView.js";
import { getUserFavorites, toggleFavoriteListing } from "./favoriteService.js";
import { renderFavoritesSection } from "./favoritesView.js";
import { renderCityFilterSection, filterByCity } from "./locationFilter.js";
import { renderUserInquiriesSection } from "./inquiryView.js";
import { renderMyListingsSection } from "./myListingsView.js";
import { renderExploreSection } from "./exploreView.js";
import { renderMapSection } from "./mapView.js";
import { renderAdminSection } from "./adminView.js";
import { renderAdminListingsSection } from "./adminListingsView.js";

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

function updateSearchSummary(state, selectedCity = "") {
  const statusEl = document.getElementById("search-summary-text");
  if (!statusEl) return;

  const cityPart = selectedCity ? `شہر: ${selectedCity}` : "شہر: تمام";
  const catPart = state.categoryLabel
    ? `کیٹیگری: ${state.categoryLabel}`
    : "کیٹیگری: تمام";
  const queryPart = state.query
    ? `تلاش: "${state.query}"`
    : "تلاش: خالی";

  statusEl.textContent = `${cityPart} | ${catPart} | ${queryPart}`;
}

export function renderTabView(tabName, authState = null) {
  const container = document.getElementById("app-view");
  if (!container) return;

  container.innerHTML = "";

  if (tabName === "profile") {
    renderProfileSection(container, authState);
    if (authState && authState.user) {
      renderMyListingsSection(container, authState);
      renderUserInquiriesSection(container, authState);
            renderAdminSection(container, authState);
            renderAdminListingsSection(container, authState);
    }
    return;
  }

  if (tabName === "favorites") {
    renderFavoritesSection(container, authState);
    return;
  }

    if (tabName === "explore") {
        renderExploreSection(container, authState);
    return;
  }

    if (tabName === "map") {
    renderMapSection(container);
    return;
  }
  
  if (tabName === "home") {
    const searchState = createSearchState();
    let allListings = [];
    let favoriteIds = new Set();
    let selectedCity = "";
        let userCoords = null;

    const cityFilterMount = document.createElement("div");
    cityFilterMount.id = "home-city-filter-mount";

    const statusBanner = document.createElement("section");
    statusBanner.className = "card";
    statusBanner.innerHTML = `
      <h2>موجودہ تلاش کی حالت</h2>
      <p id="search-summary-text">شہر: تمام | کیٹیگری: تمام | تلاش: خالی</p>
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
        refreshListView(false);
      } catch (err) {
        alert(err.message);
        btn.disabled = false;
      }
    };

    const refreshCityFilter = () => {
      cityFilterMount.innerHTML = "";
      renderCityFilterSection(cityFilterMount, allListings, selectedCity, (newCity) => {
        selectedCity = newCity;
        refreshListView(false);
      });
    };

    const refreshListView = (shouldRefreshCityOptions = false) => {
      if (shouldRefreshCityOptions) {
        refreshCityFilter();
      }
      updateSearchSummary(searchState, selectedCity);
      const cityFilteredListings = filterByCity(allListings, selectedCity);
      listMount.innerHTML = "";
      renderListingsSection(listMount, cityFilteredListings, searchState, {
        favoriteIds,
        onToggleFavorite: handleToggleFavorite,
                userCoords,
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
      refreshListView(false);
    });

    container.appendChild(searchAndCats);
        const nearbyCard = document.createElement("section");
    nearbyCard.className = "card";
    nearbyCard.innerHTML = `
      <button id="nearby-btn" type="button" style="width: 100%; padding: 10px; background: #f0fdfa; color: #0f766e; border: 1px solid #99f6e4; border-radius: 8px; font-size: 0.92rem; cursor: pointer;">
        📍 قریب ترین ترتیب سے دکھائیں
      </button>
      <p id="nearby-status" style="margin: 8px 0 0; font-size: 0.82rem; color: #6b7280;">
        آپ کی لوکیشن صرف آپ کے فون میں رہتی ہے، کہیں محفوظ نہیں ہوتی۔
      </p>
    `;
    container.appendChild(nearbyCard);

    const ratingCard = document.createElement("section");
    ratingCard.className = "card";
    ratingCard.innerHTML = `
      <label style="display: flex; align-items: center; gap: 10px; font-size: 0.95rem; cursor: pointer;">
        <input id="min-rating-check" type="checkbox" style="width: 20px; height: 20px;" />
        <span>⭐ کم از کم 4 ریٹنگ والی لسٹنگز</span>
      </label>
    `;
    container.appendChild(ratingCard);

    ratingCard
      .querySelector("#min-rating-check")
      .addEventListener("change", (e) => {
        searchState.minRating = e.target.checked ? 4 : 0;
        refreshListView(false);
      });

    const verifiedCard = document.createElement("section");
    verifiedCard.className = "card";
    verifiedCard.innerHTML = `
      <label style="display: flex; align-items: center; gap: 10px; font-size: 0.95rem; cursor: pointer;">
        <input id="verified-only-check" type="checkbox" style="width: 20px; height: 20px;" />
        <span>✅ صرف تصدیق شدہ لسٹنگز دکھائیں</span>
      </label>
    `;
    container.appendChild(verifiedCard);

    verifiedCard
      .querySelector("#verified-only-check")
      .addEventListener("change", (e) => {
        searchState.verifiedOnly = e.target.checked;
        refreshListView(false);
      });

    const nearbyBtn = nearbyCard.querySelector("#nearby-btn");
    const nearbyStatus = nearbyCard.querySelector("#nearby-status");

    nearbyBtn.addEventListener("click", () => {
      if (userCoords) {
        userCoords = null;
        nearbyBtn.textContent = "📍 قریب ترین ترتیب سے دکھائیں";
        nearbyStatus.style.color = "#6b7280";
        nearbyStatus.textContent = "عام ترتیب بحال ہو گئی۔";
        refreshListView(false);
        return;
      }

      if (!navigator.geolocation) {
        nearbyStatus.style.color = "#dc2626";
        nearbyStatus.textContent = "آپ کا براؤزر لوکیشن کی سہولت فراہم نہیں کرتا۔";
        return;
      }

      nearbyBtn.disabled = true;
      nearbyStatus.style.color = "#6b7280";
      nearbyStatus.textContent = "لوکیشن حاصل ہو رہی ہے... اجازت مانگی جائے تو Allow دبائیں۔";

      navigator.geolocation.getCurrentPosition(
        (pos) => {
          userCoords = {
            latitude: pos.coords.latitude,
            longitude: pos.coords.longitude
          };
          nearbyBtn.disabled = false;
          nearbyBtn.textContent = "❌ قریب ترین ترتیب بند کریں";
          nearbyStatus.style.color = "#0f766e";
          nearbyStatus.textContent =
            "✅ لسٹنگز اب قریب سے دور کی ترتیب میں ہیں۔ جن کی لوکیشن محفوظ نہیں وہ آخر میں ہیں۔";
          refreshListView(false);
        },
        () => {
          nearbyBtn.disabled = false;
          nearbyStatus.style.color = "#dc2626";
          nearbyStatus.textContent =
            "لوکیشن حاصل نہیں ہو سکی۔ اجازت دیں اور GPS آن کرکے دوبارہ کوشش کریں۔";
        },
        { enableHighAccuracy: true, timeout: 15000, maximumAge: 0 }
      );
    });

    container.appendChild(cityFilterMount);
    container.appendChild(statusBanner);
    container.appendChild(listMount);
    container.appendChild(addListingMount);

    refreshCityFilter();

    renderAddListingSection(addListingMount, authState, async () => {
      const statusMsg = document.getElementById("listings-status-msg");
      if (statusMsg) statusMsg.textContent = "لسٹ تازہ ہو رہی ہے...";
      allListings = await getAllListings();
      if (statusMsg) statusMsg.textContent = "تازہ ترین لسٹنگز لوڈ ہو چکی ہیں۔";
      refreshListView(true);
    });

    const searchInput = document.getElementById("home-search-input");
    attachSearchListener(searchInput, searchState, (updatedState) => {
      searchState.query = updatedState.query;
      refreshListView(false);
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
        refreshListView(true);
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
