import { initNavigation } from "./navigation.js";
import { renderTabView } from "./homeView.js";

document.addEventListener("DOMContentLoaded", () => {
  renderTabView("home");

  initNavigation((selectedTab) => {
    renderTabView(selectedTab);
  });
});
