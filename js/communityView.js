import { renderReportForm } from "./reportView.js";
import {
  POST_TYPES,
  getPostTypeLabel,
  addCommunityPost,
  getOpenCommunityPosts,
  getMyCommunityPosts,
  setCommunityPostStatus,
  deleteCommunityPost
} from "./communityService.js";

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

function formatDate(post) {
  const t = post && post.createdAt;
  if (t && typeof t.toMillis === "function") {
    return new Date(t.toMillis()).toLocaleDateString("en-GB");
  }
  return "";
}

function buildPostCard(post, isMine, handlers, authState) {
  const card = document.createElement("article");
  card.style.cssText =
    "border: 1px solid #e5e7eb; border-radius: 10px; padding: 12px; margin-top: 10px; background: #fafafa;";

  const place = [post.area, post.city].filter(Boolean).join("، ");
  const dateText = formatDate(post);
  const closed = post.status === "closed";

  const callDigits = onlyDigits(post.phone);
  const waNumber = toWhatsAppNumber(post.phone);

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
      <button type="button" class="post-toggle-btn" style="${ACTION_STYLE} background: #fef3c7; color: #92400e; border: 1px solid #fde68a;">
        ${closed ? "دوبارہ کھولیں" : "بند کریں (کام مکمل)"}
      </button>
      <button type="button" class="post-delete-btn" style="${ACTION_STYLE} background: #fee2e2; color: #b91c1c; border: 1px solid #fecaca;">
        حذف کریں
      </button>
    `;
  }

  card.innerHTML = `
    <div style="display: flex; justify-content: space-between; align-items: flex-start; gap: 8px; margin-bottom: 6px;">
      <strong style="font-size: 1rem;">${post.title || "بغیر عنوان"}</strong>
      <span style="font-size: 0.75rem; padding: 3px 8px; border-radius: 999px; background: ${closed ? "#f3f4f6" : "#ecfdf5"}; color: ${closed ? "#6b7280" : "#047857"}; white-space: nowrap;">
        ${closed ? "بند" : getPostTypeLabel(post.postType)}
      </span>
    </div>
    <p style="margin: 0 0 4px; font-size: 0.85rem; color: #4b5563;">📍 ${place || "مقام درج نہیں"}</p>
    <p style="margin: 0 0 4px; font-size: 0.9rem; line-height: 1.5;">${post.description || ""}</p>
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
      renderReportForm(reportMount, post, authState, "communityPost");
    });
  }
  `;

  if (isMine) {
    const toggleBtn = card.querySelector(".post-toggle-btn");
    const deleteBtn = card.querySelector(".post-delete-btn");

    toggleBtn.addEventListener("click", () => handlers.onToggle(post, toggleBtn));
    deleteBtn.addEventListener("click", () => handlers.onDelete(post, deleteBtn));
  }

  return card;
}

export function renderCommunitySection(container, authState) {
  if (!container) return;

  const isLoggedIn = !!(authState && authState.user);

  let allPosts = [];
  let myPosts = [];

  // ---------- 1) پوسٹس کی فہرست ----------
  const listCard = document.createElement("section");
  listCard.className = "card";

  const typeOptions = POST_TYPES.map(
    (t) => `<option value="${t.id}">${t.label}</option>`
  ).join("");

  listCard.innerHTML = `
    <h2>👥 کمیونٹی</h2>
    <select id="community-type-filter" style="${INPUT_STYLE}">
      <option value="">تمام اقسام</option>
      ${typeOptions}
    </select>
    <select id="community-city-filter" style="${INPUT_STYLE}">
      <option value="">تمام شہر</option>
    </select>
    <p id="community-status" style="font-size: 0.85rem; color: #6b7280;">پوسٹس لوڈ ہو رہی ہیں...</p>
    <div id="community-list"></div>
  `;
  container.appendChild(listCard);

  const typeFilterEl = listCard.querySelector("#community-type-filter");
  const cityFilterEl = listCard.querySelector("#community-city-filter");
  const statusEl = listCard.querySelector("#community-status");
  const listEl = listCard.querySelector("#community-list");

  // ---------- 2) نئی پوسٹ ----------
  const formCard = document.createElement("section");
  formCard.className = "card";

  if (!isLoggedIn) {
    formCard.innerHTML = `
      <h2>نئی پوسٹ لکھیں</h2>
      <p>پوسٹ لکھنے کے لیے پہلے <strong>Profile</strong> ٹیب سے لاگ ان کریں۔</p>
    `;
  } else {
    formCard.innerHTML = `
      <h2>نئی پوسٹ لکھیں</h2>
      <p id="community-form-msg" style="margin-bottom: 10px; color: #0f766e; font-size: 0.88rem;"></p>
      <form id="community-form">
        <select id="community-type" style="${INPUT_STYLE}">${typeOptions}</select>
        <input id="community-title" type="text" placeholder="عنوان * (مثال: O منفی خون کی ضرورت ہے)" required style="${INPUT_STYLE}" />
        <input id="community-city" type="text" placeholder="شہر یا گاؤں *" required style="${INPUT_STYLE}" />
        <input id="community-area" type="text" placeholder="علاقہ / محلہ (اختیاری)" style="${INPUT_STYLE}" />
        <input id="community-phone" type="tel" placeholder="رابطے کا فون نمبر (اختیاری)" style="${INPUT_STYLE}" />
        <p style="margin: -4px 0 10px; font-size: 0.78rem; color: #6b7280;">اگر نمبر لکھیں گے تو وہ پوسٹ کے ساتھ سب کو نظر آئے گا۔</p>
        <textarea id="community-desc" rows="3" placeholder="تفصیل لکھیں... *" required style="${INPUT_STYLE}"></textarea>
        <button id="community-submit-btn" type="submit" style="width: 100%; padding: 11px; background: #0f766e; color: #fff; border: none; border-radius: 8px; font-size: 0.95rem; cursor: pointer;">
          پوسٹ کریں
        </button>
      </form>
    `;
  }
  container.appendChild(formCard);

  // ---------- 3) میری پوسٹس ----------
  let myListEl = null;
  let myStatusEl = null;

  if (isLoggedIn) {
    const myCard = document.createElement("section");
    myCard.className = "card";
    myCard.innerHTML = `
      <h2>میری پوسٹس</h2>
      <p id="my-community-status" style="font-size: 0.85rem; color: #6b7280;">لوڈ ہو رہی ہیں...</p>
      <div id="my-community-list"></div>
    `;
    container.appendChild(myCard);
    myListEl = myCard.querySelector("#my-community-list");
    myStatusEl = myCard.querySelector("#my-community-status");
  }

  // ---------- فہرستیں دکھانے والے کام ----------
  const refreshCityOptions = () => {
    const selected = cityFilterEl.value;
    const cities = Array.from(
      new Set(allPosts.map((p) => p.city).filter(Boolean))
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

    const filtered = allPosts.filter((post) => {
      if (typeValue && post.postType !== typeValue) return false;
      if (cityValue && post.city !== cityValue) return false;
      return true;
    });

    listEl.innerHTML = "";

    if (allPosts.length === 0) {
      statusEl.style.color = "#6b7280";
      statusEl.textContent = "ابھی کوئی پوسٹ موجود نہیں ہے۔";
      return;
    }

    if (filtered.length === 0) {
      statusEl.style.color = "#6b7280";
      statusEl.textContent = "اس فلٹر کے مطابق کوئی پوسٹ نہیں ملی۔";
      return;
    }

    statusEl.style.color = "#6b7280";
    statusEl.textContent = `کل پوسٹس: ${filtered.length}`;
    filtered.forEach((post) => {
            listEl.appendChild(buildPostCard(post, false, null, authState));
    });
  };

  const handlers = {
    onToggle: async (post, btn) => {
      btn.disabled = true;
      try {
        await setCommunityPostStatus(
          post.id,
          post.status === "closed" ? "open" : "closed"
        );
        await refreshAll();
      } catch (err) {
        btn.disabled = false;
        myStatusEl.style.color = "#dc2626";
        myStatusEl.textContent = "تبدیلی میں مسئلہ آیا: " + err.message;
      }
    },
    onDelete: async (post, btn) => {
      if (!window.confirm("کیا آپ یہ پوسٹ مستقل طور پر حذف کرنا چاہتے ہیں؟")) {
        return;
      }
      btn.disabled = true;
      try {
        await deleteCommunityPost(post.id);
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

    if (myPosts.length === 0) {
      myStatusEl.style.color = "#6b7280";
      myStatusEl.textContent = "آپ نے ابھی کوئی پوسٹ نہیں کی۔";
      return;
    }

    myStatusEl.style.color = "#6b7280";
    myStatusEl.textContent = `آپ کی کل پوسٹس: ${myPosts.length}`;
    myPosts.forEach((post) => {
      myListEl.appendChild(buildPostCard(post, true, handlers));
    });
  };

  async function refreshAll() {
    try {
      allPosts = await getOpenCommunityPosts();
      refreshCityOptions();
      renderList();
    } catch (err) {
      statusEl.style.color = "#dc2626";
      statusEl.textContent = "پوسٹس لوڈ کرنے میں مسئلہ آیا: " + err.message;
    }

    if (isLoggedIn) {
      try {
        myPosts = await getMyCommunityPosts(authState.user.uid);
        renderMyList();
      } catch (err) {
        myStatusEl.style.color = "#dc2626";
        myStatusEl.textContent = "آپ کی پوسٹس لوڈ کرنے میں مسئلہ آیا: " + err.message;
      }
    }
  }

  typeFilterEl.addEventListener("change", renderList);
  cityFilterEl.addEventListener("change", renderList);

  // ---------- فارم جمع کرنا ----------
  if (isLoggedIn) {
    const form = formCard.querySelector("#community-form");
    const msgEl = formCard.querySelector("#community-form-msg");
    const submitBtn = formCard.querySelector("#community-submit-btn");

    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      msgEl.style.color = "#0f766e";
      msgEl.textContent = "پوسٹ محفوظ ہو رہی ہے...";
      submitBtn.disabled = true;

      try {
        await addCommunityPost(
          {
            postType: formCard.querySelector("#community-type").value,
            title: formCard.querySelector("#community-title").value,
            city: formCard.querySelector("#community-city").value,
            area: formCard.querySelector("#community-area").value,
            phone: formCard.querySelector("#community-phone").value,
            description: formCard.querySelector("#community-desc").value
          },
          authState.user
        );

        form.reset();
        msgEl.style.color = "#0f766e";
        msgEl.textContent = "✅ پوسٹ شائع ہو گئی۔";
        await refreshAll();
      } catch (err) {
        msgEl.style.color = "#dc2626";
        msgEl.textContent = "پوسٹ نہیں ہو سکی: " + err.message;
      } finally {
        submitBtn.disabled = false;
      }
    });
  }

  refreshAll();
  }
