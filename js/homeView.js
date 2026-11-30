const TAB_INFO = {
  home: {
    title: "ہوم (Home)",
    description: "یہاں قریبی سروسز، دکانیں، گاڑیاں اور اہم کیٹیگریز کے حصے مرحلہ وار شامل ہوں گے۔"
  },
  explore: {
    title: "ایکسپلور (Explore)",
    description: "یہاں کیٹیگریز، سرچ اور فلٹرز کا حصہ آئندہ مرحلے میں جوڑا جائے گا۔"
  },
  map: {
    title: "نقشہ (Map)",
    description: "یہاں لوکیشن اور نقشے کا حصہ آئندہ مرحلے میں شامل کیا جائے گا۔"
  },
  favorites: {
    title: "پسندیدہ (Favorites)",
    description: "یہاں آپ کی محفوظ کردہ دکانیں اور سروسز دکھائی جائیں گی۔"
  },
  profile: {
    title: "پروفائل (Profile)",
    description: "یہاں اکاؤنٹ، زبان اور سیٹنگز کا حصہ آئندہ مرحلے میں شامل کیا جائے گا۔"
  }
};

export function renderTabView(tabName) {
  const container = document.getElementById("app-view");
  if (!container) return;

  const info = TAB_INFO[tabName] || TAB_INFO.home;

  container.innerHTML = `
    <section class="card">
      <h2>${info.title}</h2>
      <p>${info.description}</p>
    </section>
  `;
}
