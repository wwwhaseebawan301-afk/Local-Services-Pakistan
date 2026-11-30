export const MAIN_CATEGORIES = [
  { id: "services", label: "کاریگر اور سروسز" },
  { id: "shops", label: "دکانیں اور کاروبار" },
  { id: "transport", label: "گاڑیاں اور ٹرانسپورٹ" },
  { id: "health", label: "صحت کی سہولیات" },
  { id: "community", label: "کمیونٹی" },
  { id: "jobs", label: "نوکریاں" },
  { id: "marketplace", label: "خرید و فروخت" },
  { id: "property", label: "پراپرٹی" }
];

export function renderSearchAndCategories(onSelectCategory) {
  const wrapper = document.createElement("div");

  const searchCard = document.createElement("section");
  searchCard.className = "card";
  searchCard.innerHTML = `
    <h2>تلاش کریں</h2>
    <input
      id="home-search-input"
      type="search"
      placeholder="سروس، دکان یا علاقہ تلاش کریں..."
      style="width: 100%; padding: 10px 12px; border: 1px solid #d1d5db; border-radius: 8px; font-size: 0.95rem; margin-top: 6px;"
    />
  `;

  const catCard = document.createElement("section");
  catCard.className = "card";
  catCard.innerHTML = `
    <h2>اہم کیٹیگریز</h2>
    <div id="category-buttons" style="display: flex; flex-wrap: wrap; gap: 8px; margin-top: 8px;"></div>
  `;

  const buttonsContainer = catCard.querySelector("#category-buttons");

  MAIN_CATEGORIES.forEach((cat) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.textContent = cat.label;
    btn.style.cssText =
      "background: #f0fdfa; color: #0f766e; border: 1px solid #99f6e4; border-radius: 999px; padding: 7px 14px; font-size: 0.85rem; cursor: pointer;";

    btn.addEventListener("click", () => {
      if (typeof onSelectCategory === "function") {
        onSelectCategory(cat);
      }
    });

    buttonsContainer.appendChild(btn);
  });

  wrapper.appendChild(searchCard);
  wrapper.appendChild(catCard);
  return wrapper;
}
