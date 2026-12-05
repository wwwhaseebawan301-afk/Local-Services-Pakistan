import { renderReportForm } from "./reportView.js";
import {
  JOB_TYPES,
  getJobTypeLabel,
  addJob,
  getOpenJobs,
  getMyJobs,
  setJobStatus,
  deleteJob
} from "./jobService.js";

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

function formatDate(job) {
  const t = job && job.createdAt;
  if (t && typeof t.toMillis === "function") {
    return new Date(t.toMillis()).toLocaleDateString("en-GB");
  }
  return "";
}

function buildJobCard(job, isMine, handlers, authState) {
  const card = document.createElement("article");
  card.style.cssText =
    "border: 1px solid #e5e7eb; border-radius: 10px; padding: 12px; margin-top: 10px; background: #fafafa;";

  const place = [job.area, job.city].filter(Boolean).join("، ");
  const dateText = formatDate(job);
  const closed = job.status === "closed";

  const callDigits = onlyDigits(job.phone);
  const waNumber = toWhatsAppNumber(job.phone);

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
      <button type="button" class="job-toggle-btn" style="${ACTION_STYLE} background: #fef3c7; color: #92400e; border: 1px solid #fde68a;">
        ${closed ? "دوبارہ کھولیں" : "بند کریں (بھرتی مکمل)"}
      </button>
      <button type="button" class="job-delete-btn" style="${ACTION_STYLE} background: #fee2e2; color: #b91c1c; border: 1px solid #fecaca;">
        حذف کریں
      </button>
    `;
  }

  card.innerHTML = `
    <div style="display: flex; justify-content: space-between; align-items: flex-start; gap: 8px; margin-bottom: 6px;">
      <strong style="font-size: 1rem;">${job.title || "بغیر عنوان"}</strong>
      <span style="font-size: 0.75rem; padding: 3px 8px; border-radius: 999px; background: ${closed ? "#f3f4f6" : "#ecfdf5"}; color: ${closed ? "#6b7280" : "#047857"}; white-space: nowrap;">
        ${closed ? "بند" : getJobTypeLabel(job.jobType)}
      </span>
    </div>
    <p style="margin: 0 0 4px; font-size: 0.85rem; color: #4b5563;">📍 ${place || "مقام درج نہیں"}</p>
    ${job.salary ? `<p style="margin: 0 0 4px; font-size: 0.85rem; color: #0f766e;"><strong>تنخواہ:</strong> ${job.salary}</p>` : ""}
    <p style="margin: 0 0 4px; font-size: 0.9rem; line-height: 1.5;">${job.description || ""}</p>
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
      renderReportForm(reportMount, job, authState, "job");
    });
  }
  `;

  if (isMine) {
    const toggleBtn = card.querySelector(".job-toggle-btn");
    const deleteBtn = card.querySelector(".job-delete-btn");

    toggleBtn.addEventListener("click", () => handlers.onToggle(job, toggleBtn));
    deleteBtn.addEventListener("click", () => handlers.onDelete(job, deleteBtn));
  }

  return card;
}

export function renderJobsSection(container, authState) {
  if (!container) return;

  const isLoggedIn = !!(authState && authState.user);

  let allJobs = [];
  let myJobs = [];

  // ---------- 1) نوکریوں کی فہرست ----------
  const listCard = document.createElement("section");
  listCard.className = "card";

  const typeOptions = JOB_TYPES.map(
    (t) => `<option value="${t.id}">${t.label}</option>`
  ).join("");

  listCard.innerHTML = `
    <h2>💼 نوکریاں (Jobs)</h2>
    <select id="jobs-type-filter" style="${INPUT_STYLE}">
      <option value="">تمام اقسام</option>
      ${typeOptions}
    </select>
    <select id="jobs-city-filter" style="${INPUT_STYLE}">
      <option value="">تمام شہر</option>
    </select>
    <p id="jobs-status" style="font-size: 0.85rem; color: #6b7280;">نوکریاں لوڈ ہو رہی ہیں...</p>
    <div id="jobs-list"></div>
  `;
  container.appendChild(listCard);

  const typeFilterEl = listCard.querySelector("#jobs-type-filter");
  const cityFilterEl = listCard.querySelector("#jobs-city-filter");
  const statusEl = listCard.querySelector("#jobs-status");
  const listEl = listCard.querySelector("#jobs-list");

  // ---------- 2) نئی نوکری پوسٹ کرنا ----------
  const formCard = document.createElement("section");
  formCard.className = "card";

  if (!isLoggedIn) {
    formCard.innerHTML = `
      <h2>نئی نوکری پوسٹ کریں</h2>
      <p>نوکری پوسٹ کرنے کے لیے پہلے <strong>Profile</strong> ٹیب سے لاگ ان کریں۔</p>
    `;
  } else {
    formCard.innerHTML = `
      <h2>نئی نوکری پوسٹ کریں</h2>
      <p id="job-form-msg" style="margin-bottom: 10px; color: #0f766e; font-size: 0.88rem;"></p>
      <form id="job-form">
        <input id="job-title" type="text" placeholder="نوکری کا عنوان * (مثال: دکان پر سیلز مین چاہیے)" required style="${INPUT_STYLE}" />
        <select id="job-type" style="${INPUT_STYLE}">${typeOptions}</select>
        <input id="job-city" type="text" placeholder="شہر یا گاؤں *" required style="${INPUT_STYLE}" />
        <input id="job-area" type="text" placeholder="علاقہ / محلہ (اختیاری)" style="${INPUT_STYLE}" />
        <input id="job-salary" type="text" placeholder="تنخواہ (مثال: 25,000 ماہانہ یا 1,500 روزانہ)" style="${INPUT_STYLE}" />
        <input id="job-phone" type="tel" placeholder="رابطے کا فون نمبر * (مثال: 03001234567)" required style="${INPUT_STYLE}" />
        <p style="margin: -4px 0 10px; font-size: 0.78rem; color: #6b7280;">یہ نمبر نوکری کے ساتھ سب کو نظر آئے گا۔</p>
        <textarea id="job-desc" rows="3" placeholder="کام کی تفصیل، شرائط، اوقات... *" required style="${INPUT_STYLE}"></textarea>
        <button id="job-submit-btn" type="submit" style="width: 100%; padding: 11px; background: #0f766e; color: #fff; border: none; border-radius: 8px; font-size: 0.95rem; cursor: pointer;">
          نوکری پوسٹ کریں
        </button>
      </form>
    `;
  }
  container.appendChild(formCard);

  // ---------- 3) میری پوسٹ کی ہوئی نوکریاں ----------
  let myCard = null;
  let myListEl = null;
  let myStatusEl = null;

  if (isLoggedIn) {
    myCard = document.createElement("section");
    myCard.className = "card";
    myCard.innerHTML = `
      <h2>میری پوسٹ کی ہوئی نوکریاں</h2>
      <p id="my-jobs-status" style="font-size: 0.85rem; color: #6b7280;">لوڈ ہو رہی ہیں...</p>
      <div id="my-jobs-list"></div>
    `;
    container.appendChild(myCard);
    myListEl = myCard.querySelector("#my-jobs-list");
    myStatusEl = myCard.querySelector("#my-jobs-status");
  }

  // ---------- فہرستیں دکھانے والے کام ----------
  const refreshCityOptions = () => {
    const selected = cityFilterEl.value;
    const cities = Array.from(
      new Set(allJobs.map((j) => j.city).filter(Boolean))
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

    const filtered = allJobs.filter((job) => {
      if (typeValue && job.jobType !== typeValue) return false;
      if (cityValue && job.city !== cityValue) return false;
      return true;
    });

    listEl.innerHTML = "";

    if (allJobs.length === 0) {
      statusEl.style.color = "#6b7280";
      statusEl.textContent = "ابھی کوئی نوکری پوسٹ نہیں ہوئی۔";
      return;
    }

    if (filtered.length === 0) {
      statusEl.style.color = "#6b7280";
      statusEl.textContent = "اس فلٹر کے مطابق کوئی نوکری نہیں ملی۔";
      return;
    }

    statusEl.style.color = "#6b7280";
    statusEl.textContent = `کل نوکریاں: ${filtered.length}`;
    filtered.forEach((job) => {
            listEl.appendChild(buildJobCard(job, false, null, authState));
    });
  };

  const handlers = {
    onToggle: async (job, btn) => {
      btn.disabled = true;
      try {
        await setJobStatus(job.id, job.status === "closed" ? "open" : "closed");
        await refreshAll();
      } catch (err) {
        btn.disabled = false;
        myStatusEl.style.color = "#dc2626";
        myStatusEl.textContent = "تبدیلی میں مسئلہ آیا: " + err.message;
      }
    },
    onDelete: async (job, btn) => {
      if (!window.confirm("کیا آپ یہ نوکری مستقل طور پر حذف کرنا چاہتے ہیں؟")) {
        return;
      }
      btn.disabled = true;
      try {
        await deleteJob(job.id);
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

    if (myJobs.length === 0) {
      myStatusEl.style.color = "#6b7280";
      myStatusEl.textContent = "آپ نے ابھی کوئی نوکری پوسٹ نہیں کی۔";
      return;
    }

    myStatusEl.style.color = "#6b7280";
    myStatusEl.textContent = `آپ کی کل نوکریاں: ${myJobs.length}`;
    myJobs.forEach((job) => {
      myListEl.appendChild(buildJobCard(job, true, handlers));
    });
  };

  async function refreshAll() {
    try {
      allJobs = await getOpenJobs();
      refreshCityOptions();
      renderList();
    } catch (err) {
      statusEl.style.color = "#dc2626";
      statusEl.textContent = "نوکریاں لوڈ کرنے میں مسئلہ آیا: " + err.message;
    }

    if (isLoggedIn) {
      try {
        myJobs = await getMyJobs(authState.user.uid);
        renderMyList();
      } catch (err) {
        myStatusEl.style.color = "#dc2626";
        myStatusEl.textContent = "آپ کی نوکریاں لوڈ کرنے میں مسئلہ آیا: " + err.message;
      }
    }
  }

  typeFilterEl.addEventListener("change", renderList);
  cityFilterEl.addEventListener("change", renderList);

  // ---------- فارم جمع کرنا ----------
  if (isLoggedIn) {
    const form = formCard.querySelector("#job-form");
    const msgEl = formCard.querySelector("#job-form-msg");
    const submitBtn = formCard.querySelector("#job-submit-btn");

    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      msgEl.style.color = "#0f766e";
      msgEl.textContent = "نوکری محفوظ ہو رہی ہے...";
      submitBtn.disabled = true;

      try {
        await addJob(
          {
            title: formCard.querySelector("#job-title").value,
            jobType: formCard.querySelector("#job-type").value,
            city: formCard.querySelector("#job-city").value,
            area: formCard.querySelector("#job-area").value,
            salary: formCard.querySelector("#job-salary").value,
            phone: formCard.querySelector("#job-phone").value,
            description: formCard.querySelector("#job-desc").value
          },
          authState.user
        );

        form.reset();
        msgEl.style.color = "#0f766e";
        msgEl.textContent = "✅ نوکری پوسٹ ہو گئی۔";
        await refreshAll();
      } catch (err) {
        msgEl.style.color = "#dc2626";
        msgEl.textContent = "نوکری پوسٹ نہیں ہو سکی: " + err.message;
      } finally {
        submitBtn.disabled = false;
      }
    });
  }

  refreshAll();
}
