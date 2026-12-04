import { MAIN_CATEGORIES } from "./categoriesSection.js";
import { renderReviewsPanel } from "./reviewSectionView.js";
import { renderInquiryForm } from "./inquiryView.js";
import { renderReportForm } from "./reportView.js";
import { getSubCategoryLabel, getSubCategoryKeywords } from "./subCategories.js";
import { distanceKm, formatDistance } from "./distanceUtils.js";

function getCategoryLabel(categoryId) {
  const found = MAIN_CATEGORIES.find((cat) => cat.id === categoryId);
  return found ? found.label : categoryId || "دیگر";
}

function onlyDigits(value) {
  return String(value || "").replace(/\D/g, "");
}

function toWhatsAppNumber(phone) {
  const digits = onlyDigits(phone);
  if (!digits) return "";
  if (digits.startsWith("92")) return digits;
  if (digits.startsWith("0")) return "92" + digits.slice(1);
  return digits;
}

function hasLocation(item) {
  return (
    item.latitude !== undefined &&
    item.longitude !== undefined &&
    item.latitude !== null &&
    item.longitude !== null &&
    Number.isFinite(Number(item.latitude)) &&
    Number.isFinite(Number(item.longitude))
  );
}

function buildContactButtons(item) {
  const phoneDigits = onlyDigits(item.phone);
  const waNumber = toWhatsAppNumber(item.phone);
  const baseStyle =
    "display: inline-block; text-decoration: none; border-radius: 8px; padding: 6px 12px; font-size: 0.85rem; font-weight: 600;";
  const parts = [];

  if (phoneDigits) {
    parts.push(
      `<a href="tel:${phoneDigits}" style="${baseStyle} background: #dcfce7; color: #166534; border: 1px solid #bbf7d0;">📞 کال کریں</a>`
    );
  }

  if (waNumber) {
    parts.push(
      `<a href="https://wa.me/${waNumber}" target="_blank" rel="noopener" style="${baseStyle} background: #d1fae5; color: #047857; border: 1px solid #a7f3d0;">💬 WhatsApp</a>`
    );
  }

  if (hasLocation(item)) {
    const lat = Number(item.latitude);
    const lng = Number(item.longitude);
    parts.push(
      `<a href="https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}" target="_blank" rel="noopener" style="${baseStyle} background: #dbeafe; color: #1e40af; border: 1px solid #bfdbfe;">🧭 راستہ</a>`
    );
  }

  if (parts.length === 0) return "";

  return `<div style="display: flex; gap: 8px; flex-wrap: wrap; margin-top: 10px;">${parts.join("")}</div>`;
}

function buildSearchText(item) {
  return [
    item.title,
    item.city,
    item.area,
    item.description,
    getCategoryLabel(item.categoryId),
    getSubCategoryLabel(item.subCategoryId),
    ...getSubCategoryKeywords(item.subCategoryId)
  ]
    .filter(Boolean)
    .join(" ")
    .toLowerCase();
}

export function filterListings(listings = [], searchState = {}) {
  const queryText = String(searchState.query || "").trim().toLowerCase();
  const tokens = queryText.split(/\s+/).filter(Boolean);
  const categoryId = searchState.categoryId || null;

  return listings.filter((item) => {
    const matchesCategory = !categoryId || item.categoryId === categoryId;
    if (!matchesCategory) return false;
        if (searchState.verifiedOnly && item.verified !== true) return false;
    if (searchState.minRating && !(Number(item.ratingAvg) >= searchState.minRating)) return false;
    
    if (tokens.length === 0) return true;

    const haystack = buildSearchText(item);
    const words = haystack.split(/\s+/);

    // ہر لفظ لسٹنگ کے متن میں ملنا چاہیے۔
    // بہت چھوٹے لفظ (جیسے "ac") پورے لفظ کے طور پر ملنے چاہئیں۔
    return tokens.every((token) =>
      token.length <= 2 ? words.includes(token) : haystack.includes(token)
    );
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
    authState = null,
    userCoords = null
  } = options;
  let filtered = filterListings(listings, searchState);

  if (userCoords) {
    filtered = filtered
      .map((item) => ({
        ...item,
        _distanceKm: hasLocation(item)
          ? distanceKm(
              userCoords.latitude,
              userCoords.longitude,
              Number(item.latitude),
              Number(item.longitude)
            )
          : null
      }))
      .sort((a, b) => {
        if (a._distanceKm === null && b._distanceKm === null) return 0;
        if (a._distanceKm === null) return 1;
        if (b._distanceKm === null) return -1;
        return a._distanceKm - b._distanceKm;
      });
  }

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
        const distanceText =
      item._distanceKm !== undefined && item._distanceKm !== null
        ? ` | 📍 ${formatDistance(item._distanceKm)}`
        : "";
    const locationText =
      [item.area, item.city].filter(Boolean).join("، ") + distanceText;
    const isFav = favoriteIds.has(item.id);

    itemCard.innerHTML = `
      <div style="display: flex; justify-content: space-between; align-items: center; gap: 8px; margin-bottom: 6px;">
                <strong style="font-size: 1rem;">${item.title || "بغیر نام"}${item.verified === true ? ' <span style="font-size: 0.74rem; background: #dcfce7; color: #166534; padding: 2px 7px; border-radius: 999px; font-weight: 600;">✅ تصدیق شدہ</span>' : ""}</strong>
        <span style="font-size: 0.78rem; background: #ecfdf5; color: #0f766e; padding: 2px 8px; border-radius: 999px;">${typeBadge}</span>
      </div>
      <p style="margin: 0 0 6px; font-size: 0.85rem; color: #4b5563;">
                <strong>کیٹیگری:</strong> ${getCategoryLabel(item.categoryId)}${getSubCategoryLabel(item.subCategoryId) ? " / " + getSubCategoryLabel(item.subCategoryId) : ""}
        ${locationText ? ` | <strong>مقام:</strong> ${locationText}` : ""}
      </p>
      ${
        item.description
          ? `<p style="margin: 0 0 6px; font-size: 0.9rem;">${item.description}</p>`
          : ""
      }
      <div style="font-size: 0.85rem; color: #0f766e;">
        ${item.phone ? `<strong>رابطہ:</strong> ${item.phone}` : ""}
      </div>
            <div style="margin-top: 8px; font-size: 0.85rem; color: ${item.ratingCount ? "#b45309" : "#9ca3af"};">
        ${item.ratingCount ? "⭐ " + item.ratingAvg + " (" + item.ratingCount + " ریویوز)" : "ابھی کوئی ریویو نہیں"}
      </div>
      ${buildContactButtons(item)}
      <div style="display: flex; gap: 6px; flex-wrap: wrap; margin-top: 10px;">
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
            <div style="margin-top: 8px;">
        <button type="button" class="report-toggle-btn" style="background: #fef2f2; color: #b91c1c; border: 1px solid #fecaca; border-radius: 8px; padding: 4px 10px; font-size: 0.78rem; cursor: pointer;">🚩 رپورٹ کریں</button>
      </div>
      <div class="inquiry-panel-mount"></div>
      <div class="reviews-panel-mount"></div>
      <div class="report-panel-mount"></div>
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
        const reportBtn = itemCard.querySelector(".report-toggle-btn");
    const reportMount = itemCard.querySelector(".report-panel-mount");
    let isReportOpen = false;

    if (reportBtn && reportMount) {
      reportBtn.addEventListener("click", () => {
        if (isReportOpen) {
          reportMount.innerHTML = "";
          isReportOpen = false;
          reportBtn.textContent = "🚩 رپورٹ کریں";
          return;
        }
        isReportOpen = true;
        reportBtn.textContent = "بند کریں";
        renderReportForm(reportMount, item, authState);
      });
    }

    section.appendChild(itemCard);
  });

  container.appendChild(section);
}
