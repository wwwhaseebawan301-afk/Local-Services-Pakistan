import { MAIN_CATEGORIES } from "./categoriesSection.js";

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

export function renderListingsSection(container, listings = [], searchState = {}) {
  if (!container) return;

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
      ${
        item.phone
          ? `<p style="margin: 0; font-size: 0.85rem; color: #0f766e;"><strong>رابطہ:</strong> ${item.phone}</p>`
          : ""
      }
    `;

    section.appendChild(itemCard);
  });

  container.appendChild(section);
}
