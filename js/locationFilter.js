export function extractCities(listings = []) {
  const cities = listings
    .map((item) => String(item.city || "").trim())
    .filter(Boolean);

  return [...new Set(cities)].sort((a, b) => a.localeCompare(b, "ur"));
}

export function filterByCity(listings = [], selectedCity = "") {
  const city = String(selectedCity || "").trim().toLowerCase();
  if (!city) return listings;

  return listings.filter(
    (item) => String(item.city || "").trim().toLowerCase() === city
  );
}

export function renderCityFilterSection(container, listings = [], selectedCity = "", onCityChange) {
  if (!container) return;

  const cities = extractCities(listings);
  const section = document.createElement("section");
  section.className = "card";

  const optionsHtml = cities
    .map(
      (city) =>
        `<option value="${city}" ${
          selectedCity.toLowerCase() === city.toLowerCase() ? "selected" : ""
        }>${city}</option>`
    )
    .join("");

  section.innerHTML = `
    <h2>شہر کے لحاظ سے فلٹر</h2>
    <select id="city-filter-select" style="width: 100%; padding: 10px 12px; border: 1px solid #d1d5db; border-radius: 8px; background: #fff; font-size: 0.95rem; margin-top: 6px;">
      <option value="">تمام شہر</option>
      ${optionsHtml}
    </select>
  `;

  container.appendChild(section);

  const selectEl = section.querySelector("#city-filter-select");
  if (selectEl && typeof onCityChange === "function") {
    selectEl.addEventListener("change", (e) => {
      onCityChange(e.target.value);
    });
  }
}
