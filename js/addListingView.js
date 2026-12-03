import { MAIN_CATEGORIES } from "./categoriesSection.js";
import { getSubCategories } from "./subCategories.js";
import { addServiceOrBusiness } from "./listingService.js";

const INPUT_STYLE =
  "width: 100%; padding: 10px; margin-bottom: 10px; border: 1px solid #d1d5db; border-radius: 8px;";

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
      <select id="listing-type" style="${INPUT_STYLE} background: #fff;">
        <option value="provider" ${defaultType === "provider" ? "selected" : ""}>کاریگر / سروس (Service Provider)</option>
        <option value="business" ${defaultType === "business" ? "selected" : ""}>دکان / کاروبار (Business)</option>
      </select>

      <input id="listing-title" type="text" placeholder="سروس یا دکان کا نام *" required style="${INPUT_STYLE}" />

      <select id="listing-category" style="${INPUT_STYLE} background: #fff;">
        ${categoryOptions}
      </select>

      <select id="listing-subcategory" style="${INPUT_STYLE} background: #fff;"></select>

      <input id="listing-city" type="text" placeholder="شہر (مثال: لاہور، اسلام آباد، کراچی) *" required style="${INPUT_STYLE}" />

      <input id="listing-area" type="text" placeholder="علاقہ / محلہ (مثال: گلبرگ، F-10، ڈی ایچ اے)" style="${INPUT_STYLE}" />

      <input id="listing-phone" type="tel" placeholder="فون نمبر (مثال: 03001234567)" style="${INPUT_STYLE}" />

      <textarea id="listing-desc" rows="3" placeholder="مختصر تفصیل لکھیں..." style="${INPUT_STYLE}"></textarea>

      <button id="listing-location-btn" type="button" style="width: 100%; padding: 10px; margin-bottom: 6px; background: #f0fdfa; color: #0f766e; border: 1px solid #99f6e4; border-radius: 8px; font-size: 0.92rem; cursor: pointer;">
        📍 میری موجودہ لوکیشن شامل کریں (اختیاری)
      </button>
      <p id="listing-location-status" style="margin: 0 0 12px; font-size: 0.82rem; color: #6b7280;">
        لوکیشن صرف تب محفوظ ہوگی جب آپ یہ بٹن دبائیں گے اور اجازت دیں گے۔
      </p>

      <button type="submit" style="width: 100%; padding: 10px; background: #0f766e; color: #fff; border: none; border-radius: 8px; font-size: 0.95rem; cursor: pointer;">
        لسٹنگ محفوظ کریں
      </button>
    </form>
  `;

  container.appendChild(wrapper);

  const form = wrapper.querySelector("#add-listing-form");
  const msgEl = wrapper.querySelector("#listing-form-msg");
  const locBtn = wrapper.querySelector("#listing-location-btn");
  const locStatus = wrapper.querySelector("#listing-location-status");
  const categorySelect = wrapper.querySelector("#listing-category");
  const subSelect = wrapper.querySelector("#listing-subcategory");

  const refreshSubCategories = () => {
    const subs = getSubCategories(categorySelect.value);
    if (subs.length === 0) {
      subSelect.style.display = "none";
      subSelect.innerHTML = `<option value=""></option>`;
      return;
    }
    subSelect.style.display = "block";
    subSelect.innerHTML =
      `<option value="">ذیلی کیٹیگری منتخب کریں (اختیاری)</option>` +
      subs.map((s) => `<option value="${s.id}">${s.label}</option>`).join("");
  };

  categorySelect.addEventListener("change", refreshSubCategories);
  refreshSubCategories();

  let savedCoords = null;

  locBtn.addEventListener("click", () => {
    if (!navigator.geolocation) {
      locStatus.style.color = "#dc2626";
      locStatus.textContent = "آپ کا براؤزر لوکیشن کی سہولت فراہم نہیں کرتا۔";
      return;
    }

    locBtn.disabled = true;
    locStatus.style.color = "#6b7280";
    locStatus.textContent = "لوکیشن حاصل ہو رہی ہے... اجازت مانگی جائے تو Allow دبائیں۔";

    navigator.geolocation.getCurrentPosition(
      (position) => {
        savedCoords = {
          latitude: position.coords.latitude,
          longitude: position.coords.longitude
        };
        locBtn.disabled = false;
        locStatus.style.color = "#0f766e";
        locStatus.textContent = "✅ لوکیشن حاصل ہو گئی۔ اب لسٹنگ محفوظ کریں۔";
      },
      (err) => {
        savedCoords = null;
        locBtn.disabled = false;
        locStatus.style.color = "#dc2626";
        locStatus.textContent =
          err && err.code === 1
            ? "آپ نے لوکیشن کی اجازت نہیں دی۔ Chrome کی سائٹ سیٹنگز میں Location کو Allow کریں۔"
            : "لوکیشن حاصل نہیں ہو سکی۔ GPS آن کرکے دوبارہ کوشش کریں۔";
      },
      { enableHighAccuracy: true, timeout: 15000, maximumAge: 0 }
    );
  });

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    msgEl.style.color = "#0f766e";
    msgEl.textContent = "محفوظ ہو رہا ہے...";

    try {
      const created = await addServiceOrBusiness(
        {
          type: wrapper.querySelector("#listing-type").value,
          title: wrapper.querySelector("#listing-title").value,
          categoryId: categorySelect.value,
          subCategoryId: subSelect.value,
          city: wrapper.querySelector("#listing-city").value,
          area: wrapper.querySelector("#listing-area").value,
          phone: wrapper.querySelector("#listing-phone").value,
          description: wrapper.querySelector("#listing-desc").value,
          latitude: savedCoords ? savedCoords.latitude : null,
          longitude: savedCoords ? savedCoords.longitude : null
        },
        authState.user
      );

      form.reset();
      refreshSubCategories();
      savedCoords = null;
      locStatus.style.color = "#6b7280";
      locStatus.textContent =
        "لوکیشن صرف تب محفوظ ہوگی جب آپ یہ بٹن دبائیں گے اور اجازت دیں گے۔";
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
