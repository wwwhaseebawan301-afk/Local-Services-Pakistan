import {
  getListingReviews,
  addListingReview,
  calculateAverageRating
} from "./reviewService.js";

export async function renderReviewsPanel(container, listing, authState) {
  if (!container || !listing || !listing.id) return;

  container.innerHTML = `
    <div style="margin-top: 10px; padding-top: 10px; border-top: 1px dashed #d1d5db;">
      <p class="reviews-summary" style="margin: 0 0 8px; font-size: 0.85rem; font-weight: 600; color: #374151;">
        ریویوز لوڈ ہو رہے ہیں...
      </p>
      <div class="reviews-list"></div>
      <div class="review-form-mount" style="margin-top: 10px;"></div>
    </div>
  `;

  const summaryEl = container.querySelector(".reviews-summary");
  const listEl = container.querySelector(".reviews-list");
  const formMount = container.querySelector(".review-form-mount");

  const loadAndRender = async () => {
    try {
      const reviews = await getListingReviews(listing.id);
      const { average, count } = calculateAverageRating(reviews);

      summaryEl.textContent =
        count > 0
          ? `ریٹنگ: ★ ${average} / 5 (${count} ریویوز)`
          : "ابھی تک کوئی ریویو موجود نہیں ہے";

      listEl.innerHTML = "";
      reviews.forEach((rev) => {
        const row = document.createElement("div");
        row.style.cssText =
          "background: #ffffff; border: 1px solid #e5e7eb; border-radius: 8px; padding: 8px 10px; margin-bottom: 6px; font-size: 0.84rem;";
        row.innerHTML = `
          <div style="display: flex; justify-content: space-between; margin-bottom: 3px;">
            <strong style="color: #b45309;">★ ${rev.rating} / 5</strong>
            <span style="color: #6b7280; font-size: 0.78rem;">${rev.userEmail || "صارف"}</span>
          </div>
          <p style="margin: 0; color: #1f2937;">${rev.comment}</p>
        `;
        listEl.appendChild(row);
      });
    } catch (err) {
      summaryEl.style.color = "#dc2626";
      summaryEl.textContent = "ریویوز لانے میں مسئلہ آیا: " + err.message;
    }
  };

  if (authState && authState.user) {
    formMount.innerHTML = `
      <p class="review-msg" style="margin: 0 0 6px; font-size: 0.82rem; color: #0f766e;"></p>
      <form class="add-review-form" style="display: flex; flex-direction: column; gap: 6px;">
        <select class="review-rating" style="padding: 7px 8px; border: 1px solid #d1d5db; border-radius: 8px; background: #fff; font-size: 0.85rem;">
          <option value="5">★★★★★ (5 - بہترین)</option>
          <option value="4">★★★★☆ (4 - اچھا)</option>
          <option value="3">★★★☆☆ (3 - درمیانہ)</option>
          <option value="2">★★☆☆☆ (2 - کمزور)</option>
          <option value="1">★☆☆☆☆ (1 - ناقص)</option>
        </select>
        <input type="text" class="review-comment" placeholder="اپنا تجربہ یا تبصرہ لکھیں..." required style="padding: 7px 10px; border: 1px solid #d1d5db; border-radius: 8px; font-size: 0.85rem;" />
        <button type="submit" style="align-self: flex-start; padding: 6px 12px; background: #0f766e; color: #fff; border: none; border-radius: 8px; font-size: 0.82rem; cursor: pointer;">
          ریویو بھیجیں
        </button>
      </form>
    `;

    const form = formMount.querySelector(".add-review-form");
    const msgEl = formMount.querySelector(".review-msg");

    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      const ratingVal = formMount.querySelector(".review-rating").value;
      const commentInput = formMount.querySelector(".review-comment");
      msgEl.style.color = "#0f766e";
      msgEl.textContent = "محفوظ ہو رہا ہے...";

      try {
        await addListingReview(listing.id, ratingVal, commentInput.value, authState.user);
        commentInput.value = "";
        msgEl.style.color = "#0f766e";
        msgEl.textContent = "ریویو شامل ہو گیا۔";
        await loadAndRender();
      } catch (err) {
        msgEl.style.color = "#dc2626";
        msgEl.textContent = "ریویو محفوظ نہیں ہو سکا: " + err.message;
      }
    });
  } else {
    formMount.innerHTML = `<p style="margin: 0; font-size: 0.8rem; color: #6b7280;">ریویو لکھنے کے لیے Profile ٹیب سے لاگ ان کریں۔</p>`;
  }

  await loadAndRender();
}
