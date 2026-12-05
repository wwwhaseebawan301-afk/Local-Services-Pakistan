import { reportListing, REPORT_REASONS } from "./reportService.js";

export function renderReportForm(container, listing, authState, targetType = "listing") {
  if (!container) return;

  if (!authState || !authState.user) {
    container.innerHTML = `<p style="margin-top: 10px; font-size: 0.82rem; color: #6b7280;">رپورٹ کرنے کے لیے Profile ٹیب سے لاگ ان کریں۔</p>`;
    return;
  }

  const options = REPORT_REASONS.map(
    (r) => `<option value="${r.id}">${r.label}</option>`
  ).join("");

  container.innerHTML = `
    <div style="margin-top: 10px; padding-top: 10px; border-top: 1px dashed #d1d5db;">
      <p class="rep-msg" style="margin: 0 0 6px; font-size: 0.82rem; color: #0f766e;"></p>
      <form class="rep-form" style="display: flex; flex-direction: column; gap: 6px;">
        <select class="rep-reason" style="padding: 7px 8px; border: 1px solid #d1d5db; border-radius: 8px; background: #fff; font-size: 0.85rem;">
          ${options}
        </select>
        <textarea class="rep-details" rows="2" placeholder="مزید تفصیل (اختیاری)..." style="padding: 8px 10px; border: 1px solid #d1d5db; border-radius: 8px; font-size: 0.85rem;"></textarea>
        <button type="submit" style="align-self: flex-start; padding: 6px 12px; background: #b91c1c; color: #fff; border: none; border-radius: 8px; font-size: 0.82rem; cursor: pointer;">رپورٹ بھیجیں</button>
      </form>
    </div>
  `;

  const form = container.querySelector(".rep-form");
  const msgEl = container.querySelector(".rep-msg");

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    msgEl.style.color = "#0f766e";
    msgEl.textContent = "بھیجی جا رہی ہے...";
    try {
      await reportListing(
        listing,
        container.querySelector(".rep-reason").value,
        container.querySelector(".rep-details").value,
        authState.user,
        targetType
      );
      form.style.display = "none";
      msgEl.textContent = "شکریہ، آپ کی رپورٹ موصول ہو گئی۔";
    } catch (err) {
      msgEl.style.color = "#dc2626";
      msgEl.textContent = err.message;
    }
  });
}
