import { getAllListings } from "./listingService.js";

export async function renderMapSection(container) {
  if (!container) return;

  const section = document.createElement("section");
  section.className = "card";
  section.innerHTML = `
    <h2>نقشہ (Map)</h2>
    <p id="map-status" style="font-size: 0.85rem; color: #4b5563;">نقشہ لوڈ ہو رہا ہے...</p>
    <div id="map-box" style="height: 60vh; width: 100%; border-radius: 10px; margin-top: 10px;"></div>
    <button id="map-my-location-btn" type="button" style="width: 100%; padding: 10px; margin-top: 10px; background: #f0fdfa; color: #0f766e; border: 1px solid #99f6e4; border-radius: 8px; font-size: 0.92rem; cursor: pointer;">
      📍 میری موجودہ لوکیشن دکھائیں
    </button>
  `;
  container.appendChild(section);

  const statusEl = section.querySelector("#map-status");
  const boxEl = section.querySelector("#map-box");
  const myLocBtn = section.querySelector("#map-my-location-btn");

  const L = window.L;
  if (!L) {
    statusEl.style.color = "#dc2626";
    statusEl.textContent = "نقشے کی لائبریری لوڈ نہیں ہو سکی۔ انٹرنیٹ چیک کرکے دوبارہ کوشش کریں۔";
    return;
  }

  const map = L.map(boxEl).setView([30.3753, 69.3451], 5);
  L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
    maxZoom: 19,
    attribution: "&copy; OpenStreetMap contributors"
  }).addTo(map);

  try {
    const listings = await getAllListings();
    const withLocation = listings.filter(
      (item) =>
        Number.isFinite(Number(item.latitude)) &&
        Number.isFinite(Number(item.longitude)) &&
        item.latitude !== undefined &&
        item.longitude !== undefined
    );

    if (withLocation.length === 0) {
      statusEl.textContent =
        "ابھی کسی لسٹنگ کے ساتھ لوکیشن محفوظ نہیں ہے۔ نئی لسٹنگ بناتے وقت 📍 بٹن دبائیں۔";
    } else {
      statusEl.textContent = `نقشے پر لسٹنگز: ${withLocation.length}`;
      const points = [];

      withLocation.forEach((item) => {
        const lat = Number(item.latitude);
        const lng = Number(item.longitude);
        points.push([lat, lng]);

        const place = [item.area, item.city].filter(Boolean).join("، ");
        const popupHtml = `
          <div style="direction: rtl; text-align: right; min-width: 150px;">
            <strong>${item.title || "بغیر نام"}</strong><br/>
            ${place ? `<span>${place}</span><br/>` : ""}
            ${item.phone ? `<span>${item.phone}</span><br/>` : ""}
            <a href="https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}" target="_blank" rel="noopener">راستہ دیکھیں</a>
          </div>
        `;

        L.marker([lat, lng]).addTo(map).bindPopup(popupHtml);
      });

      map.fitBounds(points, { padding: [30, 30], maxZoom: 15 });
    }
  } catch (err) {
    statusEl.style.color = "#dc2626";
    statusEl.textContent = "لسٹنگز لوڈ کرنے میں مسئلہ آیا: " + err.message;
  }

  myLocBtn.addEventListener("click", () => {
    if (!navigator.geolocation) {
      statusEl.style.color = "#dc2626";
      statusEl.textContent = "آپ کا براؤزر لوکیشن کی سہولت فراہم نہیں کرتا۔";
      return;
    }

    myLocBtn.disabled = true;
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        myLocBtn.disabled = false;
        const here = [pos.coords.latitude, pos.coords.longitude];
        L.circleMarker(here, {
          radius: 9,
          color: "#1d4ed8",
          fillColor: "#3b82f6",
          fillOpacity: 0.8
        })
          .addTo(map)
          .bindPopup("آپ یہاں ہیں");
        map.setView(here, 14);
      },
      () => {
        myLocBtn.disabled = false;
        statusEl.style.color = "#dc2626";
        statusEl.textContent = "لوکیشن حاصل نہیں ہو سکی۔ اجازت دیں اور GPS آن کریں۔";
      },
      { enableHighAccuracy: true, timeout: 15000, maximumAge: 0 }
    );
  });
}
