export function initNavigation(onTabChange) {
  const buttons = document.querySelectorAll(".nav-btn");

  buttons.forEach((btn) => {
    btn.addEventListener("click", () => {
      const selectedTab = btn.dataset.tab;

      buttons.forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");

      if (typeof onTabChange === "function") {
        onTabChange(selectedTab);
      }
    });
  });
}
