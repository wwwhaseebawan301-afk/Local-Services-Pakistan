import { MAIN_CATEGORIES } from "./categoriesSection.js";
import { renderReviewsPanel } from "./reviewSectionView.js";
import { renderInquiryForm } from "./inquiryView.js";

function getCategoryLabel(categoryId) {
  const found = MAIN_CATEGORIES.find((cat) => cat.id === categoryId);
  return found ? found.label : categoryId || "دیگر";
}

export function filterListings(listings = [], searchState = {}) {
  const query = String(searchState.query || "").trim().toLowerCase();
  const categoryId = searchState.categoryId || null;

  return listings.filter((item) => {
    const matchesCategory = !categoryId || item.categoryId === categoryId;
    if (!matchesCategory) return false;

    if (!query) return true;

    const haystack = [
      item.title,
      item.city,
      item.area,
      item.description,
      getCategoryLabel(item.categoryId)
    ]
      .filter(Boolean)
      .join(" ")
      .toLowerCase();

    return haystack.includes(query);
  });
}

export function renderListingsSection(
  container,
  listings = [],
  searchState = {},
  options = {}
) {
  if (!container) return;

  const {
    favoriteIds = new Set(),
    onToggleFavorite = null,
    authState = null
  } = options;
  const filtered = filterListings(listings, searchState);

  const section = document.createElement("section");
  section.className = "card";

  const heading = document.createElement("h2");
  heading.textContent = `دستیاب سروسز اور دکانیں (${filtered.length})`;
  section.appendChild(heading);

  if (filtered.length === 0) {
    const emptyMsg = document.createElement("p");
    emptyMsg.textContent = "اس فلٹر کے مطابق ابھی کوئی لسٹنگ موجود نہیں ہے۔";
    section.appendChild(emptyMsg);
    container.appendChild(section);
    return;
  }

  filtered.forEach((item) => {
    const itemCard = document.createElement("article");
    itemCard.style.cssText =
      "border: 1px solid #e5e7eb; border-radius: 10px; padding: 12px; margin-top: 10px; background: #fafafa;";

    const typeBadge = item.type === "business" ? "دکان / کاروبار" : "سروس / کاریگر";
    const locationText = [item.area, item.city].filter(Boolean).join("، ");
    const isFav = favoriteIds.has(item.id);

    itemCard.innerHTML = `
      <div style="display: flex; justify-content: space-between; align-items: center; gap: 8px; margin-bottom: 6px;">
        <strong style="font-size: 1rem;">${item.title || "بغیر نام"}</strong>
        <span style="font-size: 0.78rem; background: #ecfdf5; color: #0f766e; padding: 2px 8px; border-radius: 999px;">${typeBadge}</span>
      </div>
      <p style="margin: 0 0 6px; font-size: 0.85rem; color: #4b5563;">
        <strong>کیٹیگری:</strong> ${getCategoryLabel(item.categoryId)}
        ${locationText ? ` | <strong>مقام:</strong> ${locationText}` : ""}
      </p>
      ${
        item.description
          ? `<p style="margin: 0 0 6px; font-size: 0.9rem;">${item.description}</p>`
          : ""
      }
      <div style="display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 8px; margin-top: 8px;">
        <span style="font-size: 0.85rem; color: #0f766e;">
          ${item.phone ? `<strong>رابطہ:</strong> ${item.phone}` : ""}
        </span>
        <div style="display: flex; gap: 6px; flex-wrap: wrap;">
          <button type="button" class="inquiry-toggle-btn" style="background: #eef2ff; color: #3730a3; border: 1px solid #c7d2fe; border-radius: 8px; padding: 5px 10px; font-size: 0.82rem; cursor: pointer;">
            ریکوسٹ
          </button>
          <button type="button" class="reviews-toggle-btn" style="background: #eff6ff; color: #1d4ed8; border: 1px solid #bfdbfe; border-radius: 8px; padding: 5px 10px; font-size: 0.82rem; cursor: pointer;">
            ریویوز
          </button>
          <button type="button" class="fav-toggle-btn" style="background: ${
            isFav ? "#fef3c7" : "#f3f4f6"
          }; color: ${
      isFav ? "#b45309" : "#374151"
    }; border: 1px solid #d1d5db; border-radius: 8px; padding: 5px 10px; font-size: 0.82rem; cursor: pointer;">
            ${isFav ? "★ محفوظ شدہ" : "☆ پسندیدہ"}
          </button>
        </div>
      </div>
      <div class="inquiry-panel-mount"></div>
      <div class="reviews-panel-mount"></div>
    `;

    const favBtn = itemCard.querySelector(".fav-toggle-btn");
    if (favBtn && typeof onToggleFavorite === "function") {
      favBtn.addEventListener("click", () => onToggleFavorite(item, favBtn));
    }

    const inquiryBtn = itemCard.querySelector(".inquiry-toggle-btn");
    const inquiryMount = itemCard.querySelector(".inquiry-panel-mount");
    let isInquiryOpen = false;

    if (inquiryBtn && inquiryMount) {
      inquiryBtn.addEventListener("click", () => {
        if (isInquiryOpen) {
          inquiryMount.innerHTML = "";
          isInquiryOpen = false;
          inquiryBtn.textContent = "ریکوسٹ";
          return;
        }
        isInquiryOpen = true;
        inquiryBtn.textContent = "بند کریں";
        renderInquiryForm(inquiryMount, item, authState);
      });
    }

    const reviewsBtn = itemCard.querySelector(".reviews-toggle-btn");
    const reviewsMount = itemCard.querySelector(".reviews-panel-mount");
    let isReviewsOpen = false;

    if (reviewsBtn && reviewsMount) {
      reviewsBtn.addEventListener("click", async () => {
        if (isReviewsOpen) {
          reviewsMount.innerHTML = "";
          isReviewsOpen = false;
          reviewsBtn.textContent = "ریویوز";
          return;
        }
        isReviewsOpen = true;
        reviewsBtn.textContent = "بند کریں";
        await renderReviewsPanel(reviewsMount, item, authState);
      });
    }

    section.appendChild(itemCard);
  });

  container.appendChild(section);
}
