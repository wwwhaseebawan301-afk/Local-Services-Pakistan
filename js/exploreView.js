import { MAIN_CATEGORIES } from "./categoriesSection.js";
import { getAllListings } from "./listingService.js";
import { renderJobsSection } from "./jobsView.js";

export async function renderExploreSection(container, authState = null) {
  if (!container) return;

  const section = document.createElement("section");
  section.className = "card";
  section.innerHTML = `
    <h2>ایکسپلور (Explore)</h2>
    <p style="font-size: 0.9rem; color: #4b5563;">مختلف کیٹیگریز میں دستیاب سروسز اور کاروبار کا خلاصہ:</p>
    <div id="explore-stats-status" style="margin-top: 8px; font-size: 0.85rem; color: #6b7280;">معلومات لوڈ ہو رہی ہیں...</div>
    <div id="explore-categories-grid" style="display: grid; grid-template-columns: repeat(auto-fill, minmax(150px, 1fr)); gap: 10px; margin-top: 12px;"></div>
  `;
  container.appendChild(section);

  // نوکریوں کا حصہ فوراً شامل کریں تاکہ ترتیب درست رہے
  renderJobsSection(container, authState);

  const statusEl = section.querySelector("#explore-stats-status");
  const gridEl = section.querySelector("#explore-categories-grid");

  try {
    const listings = await getAllListings();
    statusEl.textContent = `کل دستیاب لسٹنگز: ${listings.length}`;

    MAIN_CATEGORIES.forEach((cat) => {
      const count = listings.filter((item) => item.categoryId === cat.id).length;
      const box = document.createElement("div");
      box.style.cssText =
        "border: 1px solid #e5e7eb; border-radius: 10px; padding: 12px; background: #fafafa;";
      box.innerHTML = `
        <div style="font-weight: 700; font-size: 0.95rem; margin-bottom: 4px;">${cat.label}</div>
        <div style="font-size: 0.82rem; color: #0f766e;">${count} لسٹنگز دستیاب</div>
      `;
      gridEl.appendChild(box);
    });
  } catch (err) {
    statusEl.style.color = "#dc2626";
    statusEl.textContent = "معلومات لوڈ کرنے میں مسئلہ آیا: " + err.message;
  }
}
