import {
  sendListingInquiry,
  getSentInquiries,
  getReceivedInquiries
} from "./inquiryService.js";

export function renderInquiryForm(container, listing, authState) {
  if (!container || !listing) return;

  if (!authState || !authState.user) {
    container.innerHTML = `
      <div style="margin-top: 10px; padding-top: 10px; border-top: 1px dashed #d1d5db;">
        <p style="margin: 0; font-size: 0.82rem; color: #6b7280;">
          ریکوسٹ یا انکوائری بھیجنے کے لیے پہلے Profile ٹیب سے لاگ ان کریں۔
        </p>
      </div>
    `;
    return;
  }

  container.innerHTML = `
    <div style="margin-top: 10px; padding-top: 10px; border-top: 1px dashed #d1d5db;">
      <p class="inquiry-msg" style="margin: 0 0 6px; font-size: 0.82rem; color: #0f766e;"></p>
      <form class="send-inquiry-form" style="display: flex; flex-direction: column; gap: 6px;">
        <input
          type="text"
          class="inquiry-text"
          placeholder="اپنی ضرورت یا پیغام لکھیں (مثال: آج شام اے سی سروس درکار ہے)..."
          required
          style="padding: 7px 10px; border: 1px solid #d1d5db; border-radius: 8px; font-size: 0.85rem;"
        />
        <button
          type="submit"
          style="align-self: flex-start; padding: 6px 12px; background: #1d4ed8; color: #fff; border: none; border-radius: 8px; font-size: 0.82rem; cursor: pointer;"
        >
          ریکوسٹ بھیجیں
        </button>
      </form>
    </div>
  `;

  const form = container.querySelector(".send-inquiry-form");
  const msgEl = container.querySelector(".inquiry-msg");
  const textInput = container.querySelector(".inquiry-text");

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    msgEl.style.color = "#0f766e";
    msgEl.textContent = "ریکوسٹ بھیجی جا رہی ہے...";

    try {
      await sendListingInquiry(listing, textInput.value, authState.user);
      textInput.value = "";
      msgEl.style.color = "#0f766e";
      msgEl.textContent = "آپ کی ریکوسٹ کامیابی سے بھیج دی گئی ہے۔";
    } catch (err) {
      msgEl.style.color = "#dc2626";
      msgEl.textContent = "ریکوسٹ نہیں جا سکی: " + err.message;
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

  try {
    const [received, sent] = await Promise.all([
      getReceivedInquiries(authState.user.uid),
      getSentInquiries(authState.user.uid)
    ]);

    summaryEl.textContent = `موصول شدہ: ${received.length} | بھیجی گئی: ${sent.length}`;

    receivedBox.innerHTML = `<h3 style="font-size: 0.95rem; margin-bottom: 6px;">آنے والی ریکوئسٹس (${received.length})</h3>`;
    if (received.length === 0) {
      receivedBox.innerHTML += `<p style="font-size: 0.84rem; color: #6b7280;">ابھی کوئی ریکوئسٹ موصول نہیں ہوئی۔</p>`;
    } else {
      received.forEach((item) => {
        const card = document.createElement("div");
        card.style.cssText =
          "border: 1px solid #e5e7eb; border-radius: 8px; padding: 8px 10px; margin-bottom: 6px; background: #f9fafb; font-size: 0.85rem;";
        card.innerHTML = `
          <div><strong>${item.listingTitle}</strong> — <span style="color: #6b7280;">${item.senderEmail || "صارف"}</span></div>
          <p style="margin: 4px 0 0;">${item.message}</p>
        `;
        receivedBox.appendChild(card);
      });
    }

    sentBox.innerHTML = `<h3 style="font-size: 0.95rem; margin-bottom: 6px;">بھیجی گئی ریکوئسٹس (${sent.length})</h3>`;
    if (sent.length === 0) {
      sentBox.innerHTML += `<p style="font-size: 0.84rem; color: #6b7280;">آپ نے ابھی کوئی ریکوئسٹ نہیں بھیجی۔</p>`;
    } else {
      sent.forEach((item) => {
        const card = document.createElement("div");
        card.style.cssText =
          "border: 1px solid #e5e7eb; border-radius: 8px; padding: 8px 10px; margin-bottom: 6px; background: #f9fafb; font-size: 0.85rem;";
        card.innerHTML = `
          <div><strong>${item.listingTitle}</strong> — <span style="color: #0f766e;">${item.status || "pending"}</span></div>
          <p style="margin: 4px 0 0;">${item.message}</p>
        `;
        sentBox.appendChild(card);
      });
    }
  } catch (err) {
    summaryEl.style.color = "#dc2626";
    summaryEl.textContent = "ریکوئسٹس لوڈ کرنے میں مسئلہ آیا: " + err.message;
  }
}
