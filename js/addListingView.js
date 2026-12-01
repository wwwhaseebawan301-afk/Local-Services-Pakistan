import { MAIN_CATEGORIES } from "./categoriesSection.js";
import { addServiceOrBusiness } from "./listingService.js";

export function renderAddListingSection(container, authState, onListingAdded) {
  if (!container) return;

  const wrapper = document.createElement("section");
  wrapper.className = "card";

  if (!authState || !authState.user) {
    wrapper.innerHTML = `
      <h2>نئی سروس یا دکان شامل کریں</h2>
      <p>سروس یا دکان پوسٹ کرنے کے لیے پہلے <strong>Profile</strong> ٹیب سے لاگ ان کریں۔</p>
    `;
    container.appendChild(wrapper);
    return;
  }

  const defaultRole = authState.profile?.role;
  const defaultType = defaultRole === "business" ? "business" : "provider";

  const categoryOptions = MAIN_CATEGORIES.map(
    (cat) => `<option value="${cat.id}">${cat.label}</option>`
  ).join("");

  wrapper.innerHTML = `
    <h2>نئی سروس یا دکان شامل کریں</h2>
    <p id="listing-form-msg" style="margin-bottom: 10px; color: #0f766e;"></p>

    <form id="add-listing-form">
      <select id="listing-type" style="width: 100%; padding: 10px; margin-bottom: 10px; border: 1px solid #d1d5db; border-radius: 8px; background: #fff;">
        <option value="provider" ${defaultType === "provider" ? "selected" : ""}>کاریگر / سروس (Service Provider)</option>
        <option value="business" ${defaultType === "business" ? "selected" : ""}>دکان / کاروبار (Business)</option>
      </select>

      <input id="listing-title" type="text" placeholder="سروس یا دکان کا نام *" required style="width: 100%; padding: 10px; margin-bottom: 10px; border: 1px solid #d1d5db; border-radius: 8px;" />

      <select id="listing-category" style="width: 100%; padding: 10px; margin-bottom: 10px; border: 1px solid #d1d5db; border-radius: 8px; background: #fff;">
        ${categoryOptions}
      </select>

      <input id="listing-city" type="text" placeholder="شہر (مثال: لاہور، اسلام آباد، کراچی) *" required style="width: 100%; padding: 10px; margin-bottom: 10px; border: 1px solid #d1d5db; border-radius: 8px;" />

      <input id="listing-area" type="text" placeholder="علاقہ / محلہ (مثال: گلبرگ، F-10، ڈی ایچ اے)" style="width: 100%; padding: 10px; margin-bottom: 10px; border: 1px solid #d1d5db; border-radius: 8px;" />

      <input id="listing-phone" type="tel" placeholder="فون نمبر (مثال: 03001234567)" style="width: 100%; padding: 10px; margin-bottom: 10px; border: 1px solid #d1d5db; border-radius: 8px;" />

      <textarea id="listing-desc" rows="3" placeholder="مختصر تفصیل لکھیں..." style="width: 100%; padding: 10px; margin-bottom: 12px; border: 1px solid #d1d5db; border-radius: 8px;"></textarea>

      <button type="submit" style="width: 100%; padding: 10px; background: #0f766e; color: #fff; border: none; border-radius: 8px; font-size: 0.95rem; cursor: pointer;">
        لسٹنگ محفوظ کریں
      </button>
    </form>
  `;

  container.appendChild(wrapper);

  const form = wrapper.querySelector("#add-listing-form");
  const msgEl = wrapper.querySelector("#listing-form-msg");

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    msgEl.style.color = "#0f766e";
    msgEl.textContent = "محفوظ ہو رہا ہے...";

    try {
      const created = await addServiceOrBusiness(
        {
          type: wrapper.querySelector("#listing-type").value,
          title: wrapper.querySelector("#listing-title").value,
          categoryId: wrapper.querySelector("#listing-category").value,
          city: wrapper.querySelector("#listing-city").value,
          area: wrapper.querySelector("#listing-area").value,
          phone: wrapper.querySelector("#listing-phone").value,
          description: wrapper.querySelector("#listing-desc").value
        },
        authState.user
      );

      form.reset();
      msgEl.style.color = "#0f766e";
      msgEl.textContent = `"${created.title}" کامیابی سے شامل ہو گیا۔`;

      if (typeof onListingAdded === "function") {
        onListingAdded(created);
      }
    } catch (err) {
      msgEl.style.color = "#dc2626";
      msgEl.textContent = "محفوظ نہیں ہو سکا: " + err.message;
    }
  });
}
