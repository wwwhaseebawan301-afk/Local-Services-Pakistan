import { renderReportForm } from "./reportView.js";
import {
  PROPERTY_TYPES,
  getPropertyTypeLabel,
  addProperty,
  getOpenProperties,
  getMyProperties,
  setPropertyStatus,
  deleteProperty
} from "./propertyService.js";

const INPUT_STYLE =
  "width: 100%; padding: 10px; margin-bottom: 10px; border: 1px solid #d1d5db; border-radius: 8px; background: #fff; font-size: 0.92rem;";

const ACTION_STYLE =
  "display: inline-block; padding: 7px 12px; border-radius: 8px; font-size: 0.82rem; text-decoration: none; cursor: pointer; margin-inline-end: 6px; margin-top: 6px;";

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

function formatDate(item) {
  const t = item && item.createdAt;
  if (t && typeof t.toMillis === "function") {
    return new Date(t.toMillis()).toLocaleDateString("en-GB");
  }
  return "";
}

function buildPropertyCard(item, isMine, handlers, authState) {
  const card = document.createElement("article");
  card.style.cssText =
    "border: 1px solid #e5e7eb; border-radius: 10px; padding: 12px; margin-top: 10px; background: #fafafa;";

  const place = [item.area, item.city].filter(Boolean).join("، ");
  const dateText = formatDate(item);
  const closed = item.status === "closed";

  const callDigits = onlyDigits(item.phone);
  const waNumber = toWhatsAppNumber(item.phone);

  let contactHtml = "";
  if (!isMine && callDigits) {
    contactHtml = `
      <a href="tel:${callDigits}" style="${ACTION_STYLE} background: #dcfce7; color: #166534; border: 1px solid #bbf7d0;">📞 کال کریں</a>
      <a href="https://wa.me/${waNumber}" target="_blank" rel="noopener" style="${ACTION_STYLE} background: #d1fae5; color: #047857; border: 1px solid #a7f3d0;">💬 WhatsApp</a>
    `;
  }

  let ownerHtml = "";
  if (isMine) {
    ownerHtml = `
      <button type="button" class="property-toggle-btn" style="${ACTION_STYLE} background: #fef3c7; color: #92400e; border: 1px solid #fde68a;">
        ${closed ? "دوبارہ کھولیں" : "بند کریں (کرایہ پر چڑھ گیا / بک گیا)"}
      </button>
      <button type="button" class="property-delete-btn" style="${ACTION_STYLE} background: #fee2e2; color: #b91c1c; border: 1px solid #fecaca;">
        حذف کریں
      </button>
    `;
  }

  card.innerHTML = `
    <div style="display: flex; justify-content: space-between; align-items: flex-start; gap: 8px; margin-bottom: 6px;">
      <strong style="font-size: 1rem;">${item.title || "بغیر عنوان"}</strong>
      <span style="font-size: 0.75rem; padding: 3px 8px; border-radius: 999px; background: ${closed ? "#f3f4f6" : "#ecfdf5"}; color: ${closed ? "#6b7280" : "#047857"}; white-space: nowrap;">
        ${closed ? "بند" : getPropertyTypeLabel(item.propertyType)}
      </span>
    </div>
    <p style="margin: 0 0 4px; font-size: 0.85rem; color: #4b5563;">📍 ${place || "مقام درج نہیں"}</p>
    ${item.price ? `<p style="margin: 0 0 4px; font-size: 0.85rem; color: #0f766e;"><strong>قیمت / کرایہ:</strong> ${item.price}</p>` : ""}
    ${item.size ? `<p style="margin: 0 0 4px; font-size: 0.85rem; color: #4b5563;"><strong>رقبہ / سائز:</strong> ${item.size}</p>` : ""}
    <p style="margin: 0 0 4px; font-size: 0.9rem; line-height: 1.5;">${item.description || ""}</p>
    ${dateText ? `<p style="margin: 0; font-size: 0.75rem; color: #9ca3af;">پوسٹ کی تاریخ: ${dateText}</p>` : ""}
    <div class="actions-row">${contactHtml}${ownerHtml}</div>
    <div class="report-mount"></div>
  `;

  if (!isMine) {
    const actionsRow = card.querySelector(".actions-row");
    const reportBtn = document.createElement("button");
    reportBtn.type = "button";
    reportBtn.textContent = "🚩 رپورٹ";
    reportBtn.style.cssText =
      ACTION_STYLE + " background: #f3f4f6; color: #6b7280; border: 1px solid #e5e7eb;";
    actionsRow.appendChild(reportBtn);

    const reportMount = card.querySelector(".report-mount");
    let reportOpen = false;
    reportBtn.addEventListener("click", () => {
      if (reportOpen) {
        reportMount.innerHTML = "";
        reportOpen = false;
        return;
      }
      reportOpen = true;
      renderReportForm(reportMount, item, authState, "property");
    });
  }

  if (isMine) {
    const toggleBtn = card.querySelector(".property-toggle-btn");
    const deleteBtn = card.querySelector(".property-delete-btn");

    toggleBtn.addEventListener("click", () => handlers.onToggle(item, toggleBtn));
    deleteBtn.addEventListener("click", () => handlers.onDelete(item, deleteBtn));
  }

  return card;
}

export function renderPropertySection(container, authState) {
  if (!container) return;

  const isLoggedIn = !!(authState && authState.user);

  let allItems = [];
  let myItems = [];

  // ---------- 1) اشتہارات کی فہرست ----------
  const listCard = document.createElement("section");
  listCard.className = "card";

  const typeOptions = PROPERTY_TYPES.map(
    (t) => `<option value="${t.id}">${t.label}</option>`
  ).join("");

  listCard.innerHTML = `
    <h2>🏠 پراپرٹی</h2>
    <select id="property-type-filter" style="${INPUT_STYLE}">
      <option value="">تمام اقسام</option>
      ${typeOptions}
    </select>
    <select id="property-city-filter" style="${INPUT_STYLE}">
      <option value="">تمام شہر</option>
    </select>
    <p id="property-status" style="font-size: 0.85rem; color: #6b7280;">اشتہارات لوڈ ہو رہے ہیں...</p>
    <div id="property-list"></div>
  `;
  container.appendChild(listCard);

  const typeFilterEl = listCard.querySelector("#property-type-filter");
  const cityFilterEl = listCard.querySelector("#property-city-filter");
  const statusEl = listCard.querySelector("#property-status");
  const listEl = listCard.querySelector("#property-list");

  // ---------- 2) نیا اشتہار ----------
  const formCard = document.createElement("section");
  formCard.className = "card";

  if (!isLoggedIn) {
    formCard.innerHTML = `
      <h2>پراپرٹی کا اشتہار لگائیں</h2>
      <p>اشتہار لگانے کے لیے پہلے <strong>Profile</strong> ٹیب سے لاگ ان کریں۔</p>
    `;
  } else {
    formCard.innerHTML = `
      <h2>پراپرٹی کا اشتہار لگائیں</h2>
      <p id="property-form-msg" style="margin-bottom: 10px; color: #0f766e; font-size: 0.88rem;"></p>
      <form id="property-form">
        <select id="property-type" style="${INPUT_STYLE}">${typeOptions}</select>
        <input id="property-title" type="text" placeholder="عنوان * (مثال: 5 مرلہ مکان کرایہ کے لیے)" required style="${INPUT_STYLE}" />
        <input id="property-city" type="text" placeholder="شہر یا گاؤں *" required style="${INPUT_STYLE}" />
        <input id="property-area" type="text" placeholder="علاقہ / محلہ (اختیاری)" style="${INPUT_STYLE}" />
        <input id="property-price" type="text" placeholder="قیمت یا کرایہ (مثال: 25,000 ماہانہ یا 50 لاکھ)" style="${INPUT_STYLE}" />
        <input id="property-size" type="text" placeholder="رقبہ / سائز (مثال: 5 مرلہ)" style="${INPUT_STYLE}" />
        <input id="property-phone" type="tel" placeholder="رابطے کا فون نمبر * (مثال: 03001234567)" required style="${INPUT_STYLE}" />
        <p style="margin: -4px 0 10px; font-size: 0.78rem; color: #6b7280;">یہ نمبر اشتہار کے ساتھ سب کو نظر آئے گا۔</p>
        <textarea id="property-desc" rows="3" placeholder="تفصیل (کمرے، سہولیات، شرائط...) *" required style="${INPUT_STYLE}"></textarea>
        <button id="property-submit-btn" type="submit" style="width: 100%; padding: 11px; background: #0f766e; color: #fff; border: none; border-radius: 8px; font-size: 0.95rem; cursor: pointer;">
          اشتہار لگائیں
        </button>
      </form>
    `;
  }
  container.appendChild(formCard);

  // ---------- 3) میرے اشتہارات ----------
  let myListEl = null;
  let myStatusEl = null;

  if (isLoggedIn) {
    const myCard = document.createElement("section");
    myCard.className = "card";
    myCard.innerHTML = `
      <h2>میرے اشتہارات</h2>
      <p id="my-property-status" style="font-size: 0.85rem; color: #6b7280;">لوڈ ہو رہے ہیں...</p>
      <div id="my-property-list"></div>
    `;
    container.appendChild(myCard);
    myListEl = myCard.querySelector("#my-property-list");
    myStatusEl = myCard.querySelector("#my-property-status");
  }

  // ---------- فہرستیں دکھانے والے کام ----------
  const refreshCityOptions = () => {
    const selected = cityFilterEl.value;
    const cities = Array.from(
      new Set(allItems.map((p) => p.city).filter(Boolean))
    ).sort();

    cityFilterEl.innerHTML = `<option value="">تمام شہر</option>`;
    cities.forEach((city) => {
      const opt = document.createElement("option");
      opt.value = city;
      opt.textContent = city;
      cityFilterEl.appendChild(opt);
    });

    if (selected && cities.includes(selected)) {
      cityFilterEl.value = selected;
    }
  };

  const renderList = () => {
    const typeValue = typeFilterEl.value;
    const cityValue = cityFilterEl.value;

    const filtered = allItems.filter((item) => {
      if (typeValue && item.propertyType !== typeValue) return false;
      if (cityValue && item.city !== cityValue) return false;
      return true;
    });

    listEl.innerHTML = "";

    if (allItems.length === 0) {
      statusEl.style.color = "#6b7280";
      statusEl.textContent = "ابھی کوئی اشتہار موجود نہیں ہے۔";
      return;
    }

    if (filtered.length === 0) {
      statusEl.style.color = "#6b7280";
      statusEl.textContent = "اس فلٹر کے مطابق کوئی اشتہار نہیں ملا۔";
      return;
    }

    statusEl.style.color = "#6b7280";
    statusEl.textContent = `کل اشتہارات: ${filtered.length}`;
    filtered.forEach((item) => {
      listEl.appendChild(buildPropertyCard(item, false, null, authState));
    });
  };

  const handlers = {
    onToggle: async (item, btn) => {
      btn.disabled = true;
      try {
        await setPropertyStatus(item.id, item.status === "closed" ? "open" : "closed");
        await refreshAll();
      } catch (err) {
        btn.disabled = false;
        myStatusEl.style.color = "#dc2626";
        myStatusEl.textContent = "تبدیلی میں مسئلہ آیا: " + err.message;
      }
    },
    onDelete: async (item, btn) => {
      if (!window.confirm("کیا آپ یہ اشتہار مستقل طور پر حذف کرنا چاہتے ہیں؟")) {
        return;
      }
      btn.disabled = true;
      try {
        await deleteProperty(item.id);
        await refreshAll();
      } catch (err) {
        btn.disabled = false;
        myStatusEl.style.color = "#dc2626";
        myStatusEl.textContent = "حذف کرنے میں مسئلہ آیا: " + err.message;
      }
    }
  };

  const renderMyList = () => {
    if (!myListEl) return;
    myListEl.innerHTML = "";

    if (myItems.length === 0) {
      myStatusEl.style.color = "#6b7280";
      myStatusEl.textContent = "آپ نے ابھی کوئی اشتہار نہیں لگایا۔";
      return;
    }

    myStatusEl.style.color = "#6b7280";
    myStatusEl.textContent = `آپ کے کل اشتہارات: ${myItems.length}`;
    myItems.forEach((item) => {
      myListEl.appendChild(buildPropertyCard(item, true, handlers, authState));
    });
  };

  async function refreshAll() {
    try {
      allItems = await getOpenProperties();
      refreshCityOptions();
      renderList();
    } catch (err) {
      statusEl.style.color = "#dc2626";
      statusEl.textContent = "اشتہارات لوڈ کرنے میں مسئلہ آیا: " + err.message;
    }

    if (isLoggedIn) {
      try {
        myItems = await getMyProperties(authState.user.uid);
        renderMyList();
      } catch (err) {
        myStatusEl.style.color = "#dc2626";
        myStatusEl.textContent = "آپ کے اشتہارات لوڈ کرنے میں مسئلہ آیا: " + err.message;
      }
    }
  }

  typeFilterEl.addEventListener("change", renderList);
  cityFilterEl.addEventListener("change", renderList);

  // ---------- فارم جمع کرنا ----------
  if (isLoggedIn) {
    const form = formCard.querySelector("#property-form");
    const msgEl = formCard.querySelector("#property-form-msg");
    const submitBtn = formCard.querySelector("#property-submit-btn");

    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      msgEl.style.color = "#0f766e";
      msgEl.textContent = "اشتہار محفوظ ہو رہا ہے...";
      submitBtn.disabled = true;

      try {
        await addProperty(
          {
            propertyType: formCard.querySelector("#property-type").value,
            title: formCard.querySelector("#property-title").value,
            city: formCard.querySelector("#property-city").value,
            area: formCard.querySelector("#property-area").value,
            price: formCard.querySelector("#property-price").value,
            size: formCard.querySelector("#property-size").value,
            phone: formCard.querySelector("#property-phone").value,
            description: formCard.querySelector("#property-desc").value
          },
          authState.user
        );

        form.reset();
        msgEl.style.color = "#0f766e";
        msgEl.textContent = "✅ اشتہار شائع ہو گیا۔";
        await refreshAll();
      } catch (err) {
        msgEl.style.color = "#dc2626";
        msgEl.textContent = "اشتہار نہیں لگ سکا: " + err.message;
      } finally {
        submitBtn.disabled = false;
      }
    });
  }

  refreshAll();
}
