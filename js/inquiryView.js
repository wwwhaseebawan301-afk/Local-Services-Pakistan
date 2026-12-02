import {
  sendListingInquiry,
  getSentInquiries,
  getReceivedInquiries,
  updateInquiryStatus
} from "./inquiryService.js";

export function formatStatusBadge(status) {
  const map = {
    pending: { label: "زیرِ غور", bg: "#fef3c7", color: "#92400e" },
    accepted: { label: "قبول شدہ", bg: "#dcfce7", color: "#166534" },
    rejected: { label: "مسترد", bg: "#fee2e2", color: "#991b1b" },
    completed: { label: "مکمل", bg: "#dbeafe", color: "#1e40af" }
  };
  return map[status] || map.pending;
}

export function renderInquiryForm(container, listing, authState) {
  if (!container) return;

  if (!authState || !authState.user) {
    container.innerHTML = `<p style="margin-top: 10px; font-size: 0.82rem; color: #6b7280;">ریکوسٹ بھیجنے کے لیے Profile ٹیب سے لاگ ان کریں۔</p>`;
    return;
  }

  container.innerHTML = `
    <div style="margin-top: 10px; padding-top: 10px; border-top: 1px dashed #d1d5db;">
      <p class="inq-form-msg" style="margin: 0 0 6px; font-size: 0.82rem; color: #0f766e;"></p>
      <form class="inq-form" style="display: flex; flex-direction: column; gap: 6px;">
        <textarea class="inq-text" rows="3" required placeholder="اپنی ضرورت یا پیغام لکھیں..." style="padding: 8px 10px; border: 1px solid #d1d5db; border-radius: 8px; font-size: 0.85rem;"></textarea>
        <button type="submit" style="align-self: flex-start; padding: 6px 12px; background: #3730a3; color: #fff; border: none; border-radius: 8px; font-size: 0.82rem; cursor: pointer;">ریکوسٹ بھیجیں</button>
      </form>
    </div>
  `;

  const form = container.querySelector(".inq-form");
  const msgEl = container.querySelector(".inq-form-msg");
  const textEl = container.querySelector(".inq-text");

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    msgEl.style.color = "#0f766e";
    msgEl.textContent = "بھیجی جا رہی ہے...";
    try {
      await sendListingInquiry(listing, textEl.value, authState.user);
      textEl.value = "";
      msgEl.textContent = "ریکوسٹ کامیابی سے بھیج دی گئی۔";
    } catch (err) {
      msgEl.style.color = "#dc2626";
      msgEl.textContent = "ریکوسٹ نہیں بھیجی جا سکی: " + err.message;
    }
  });
}

export async function renderUserInquiriesSection(container, authState) {
  if (!container || !authState || !authState.user) return;

  const section = document.createElement("section");
  section.className = "card";
  section.innerHTML = `
    <h2>میری ریکوئسٹس اور انکوائریز</h2>
    <p id="inq-summary" style="font-size: 0.85rem; color: #4b5563;">لوڈ ہو رہی ہیں...</p>
    <div id="inq-received-box" style="margin-top: 10px;"></div>
    <div id="inq-sent-box" style="margin-top: 12px;"></div>
  `;
  container.appendChild(section);

  const summaryEl = section.querySelector("#inq-summary");
  const receivedBox = section.querySelector("#inq-received-box");
  const sentBox = section.querySelector("#inq-sent-box");

  const loadAllInquiries = async () => {
    try {
      const uid = authState.user.uid;
      const [received, sent] = await Promise.all([
        getReceivedInquiries(uid),
        getSentInquiries(uid)
      ]);

      summaryEl.style.color = "#4b5563";
      summaryEl.textContent = `موصول شدہ: ${received.length} | بھیجی گئی: ${sent.length}`;

      receivedBox.innerHTML = `<h3 style="font-size: 0.95rem; margin-bottom: 6px;">آنے والی ریکوئسٹس (${received.length})</h3>`;
      if (received.length === 0) {
        receivedBox.innerHTML += `<p style="font-size: 0.84rem; color: #6b7280;">ابھی کوئی ریکوئسٹ موصول نہیں ہوئی۔ (نوٹ: صرف آپ کے اکاؤنٹ سے بنائی گئی لسٹنگز کی ریکوئسٹس یہاں آئیں گی)</p>`;
      } else {
        received.forEach((item) => {
          const badge = formatStatusBadge(item.status);
          const card = document.createElement("div");
          card.style.cssText =
            "border: 1px solid #e5e7eb; border-radius: 8px; padding: 10px; margin-bottom: 8px; background: #f9fafb; font-size: 0.85rem;";
          card.innerHTML = `
            <div style="display: flex; justify-content: space-between; align-items: center; gap: 6px; flex-wrap: wrap;">
              <strong>${item.listingTitle}</strong>
              <span style="background: ${badge.bg}; color: ${badge.color}; padding: 2px 8px; border-radius: 999px; font-size: 0.76rem;">
                ${badge.label}
              </span>
            </div>
            <div style="color: #6b7280; font-size: 0.78rem; margin-top: 2px;">از: ${item.senderEmail || "صارف"}</div>
            <p style="margin: 6px 0 8px;">${item.message}</p>
            <div style="display: flex; gap: 6px; flex-wrap: wrap;">
              <button type="button" data-status="accepted" class="inq-status-btn" style="background: #dcfce7; color: #166534; border: 1px solid #bbf7d0; border-radius: 6px; padding: 4px 8px; font-size: 0.78rem; cursor: pointer;">
                قبول کریں
              </button>
              <button type="button" data-status="completed" class="inq-status-btn" style="background: #dbeafe; color: #1e40af; border: 1px solid #bfdbfe; border-radius: 6px; padding: 4px 8px; font-size: 0.78rem; cursor: pointer;">
                مکمل
              </button>
              <button type="button" data-status="rejected" class="inq-status-btn" style="background: #fee2e2; color: #991b1b; border: 1px solid #fecaca; border-radius: 6px; padding: 4px 8px; font-size: 0.78rem; cursor: pointer;">
                مسترد
              </button>
            </div>
          `;

          card.querySelectorAll(".inq-status-btn").forEach((btn) => {
            btn.addEventListener("click", async () => {
              const nextStatus = btn.getAttribute("data-status");
              btn.disabled = true;
              try {
                await updateInquiryStatus(item.id, nextStatus);
                await loadAllInquiries();
              } catch (err) {
                alert("اسٹیٹس تبدیل نہیں ہو سکا: " + err.message);
                btn.disabled = false;
              }
            });
          });

          receivedBox.appendChild(card);
        });
      }

      sentBox.innerHTML = `<h3 style="font-size: 0.95rem; margin-bottom: 6px;">بھیجی گئی ریکوئسٹس (${sent.length})</h3>`;
      if (sent.length === 0) {
        sentBox.innerHTML += `<p style="font-size: 0.84rem; color: #6b7280;">آپ نے ابھی کوئی ریکوئسٹ نہیں بھیجی۔</p>`;
      } else {
        sent.forEach((item) => {
          const badge = formatStatusBadge(item.status);
          const card = document.createElement("div");
          card.style.cssText =
            "border: 1px solid #e5e7eb; border-radius: 8px; padding: 10px; margin-bottom: 8px; background: #f9fafb; font-size: 0.85rem;";
          card.innerHTML = `
            <div style="display: flex; justify-content: space-between; align-items: center; gap: 6px; flex-wrap: wrap;">
              <strong>${item.listingTitle}</strong>
              <span style="background: ${badge.bg}; color: ${badge.color}; padding: 2px 8px; border-radius: 999px; font-size: 0.76rem;">
                ${badge.label}
              </span>
            </div>
            <p style="margin: 6px 0 0;">${item.message}</p>
          `;
          sentBox.appendChild(card);
        });
      }
    } catch (err) {
      summaryEl.style.color = "#dc2626";
      summaryEl.textContent = "ریکوئسٹس لوڈ کرنے میں مسئلہ آیا: " + err.message;
    }
  };

  await loadAllInquiries();
}
