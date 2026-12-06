import { MAIN_CATEGORIES } from "./categoriesSection.js";
import { getAllListings } from "./listingService.js";
import { renderJobsSection } from "./jobsView.js";
import { renderCommunitySection } from "./communityView.js";
import { renderPropertySection } from "./propertyView.js";
import { renderMarketSection } from "./marketView.js";

const EXPLORE_SECTIONS = [
  { id: "summary", label: "خلاصہ" },
  { id: "jobs", label: "💼 نوکریاں" },
  { id: "community", label: "👥 کمیونٹی" },
  { id: "property", label: "🏠 پراپرٹی" },
  { id: "market", label: "🛒 خرید و فروخت" }
];

// لاگ ان وغیرہ کے بعد صفحہ دوبارہ بنے تو بھی چنا ہوا حصہ یاد رہے
let activeSection = "summary";

async function renderSummary(container) {
  const section = document.createElement("section");
  section.className = "card";
  section.innerHTML = `
    <h2>ایکسپلور (Explore)</h2>
    <p style="font-size: 0.9rem; color: #4b5563;">مختلف کیٹیگریز میں دستیاب سروسز اور کاروبار کا خلاصہ:</p>
    <div id="explore-stats-status" style="margin-top: 8px; font-size: 0.85rem; color: #6b7280;">معلومات لوڈ ہو رہی ہیں...</div>
    <div id="explore-categories-grid" style="display: grid; grid-template-columns: repeat(auto-fill, minmax(150px, 1fr)); gap: 10px; margin-top: 12px;"></div>
  `;
  container.appendChild(section);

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

export function renderExploreSection(container, authState = null) {
  if (!container) return;

  const navCard = document.createElement("section");
  navCard.className = "card";
  navCard.style.cssText += "display: flex; flex-wrap: wrap; gap: 8px;";
  container.appendChild(navCard);

  const mount = document.createElement("div");
  container.appendChild(mount);

  const buttons = {};

  const paintButtons = () => {
    EXPLORE_SECTIONS.forEach((sec) => {
      const isActive = sec.id === activeSection;
      buttons[sec.id].style.cssText = isActive
        ? "background: #0f766e; color: #ffffff; border: 1px solid #0f766e; border-radius: 999px; padding: 7px 14px; font-size: 0.85rem; cursor: pointer;"
        : "background: #f0fdfa; color: #0f766e; border: 1px solid #99f6e4; border-radius: 999px; padding: 7px 14px; font-size: 0.85rem; cursor: pointer;";
    });
  };

  const showSection = (id) => {
    activeSection = id;
    paintButtons();
    mount.innerHTML = "";

    if (id === "jobs") {
      renderJobsSection(mount, authState);
    } else if (id === "community") {
      renderCommunitySection(mount, authState);
    } else if (id === "property") {
      renderPropertySection(mount, authState);
    } else if (id === "market") {
      renderMarketSection(mount, authState);
    } else {
      renderSummary(mount);
    }
  };

  EXPLORE_SECTIONS.forEach((sec) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.textContent = sec.label;
    btn.addEventListener("click", () => showSection(sec.id));
    buttons[sec.id] = btn;
    navCard.appendChild(btn);
  });

  showSection(activeSection);
}
