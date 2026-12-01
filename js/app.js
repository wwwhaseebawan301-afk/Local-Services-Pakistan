import { initNavigation } from "./navigation.js";
import { renderTabView } from "./homeView.js";
import { startAuthListener } from "./authInit.js";

let currentTab = "home";
let currentAuthState = null;

function bootApp() {
  renderTabView(currentTab, currentAuthState);

  initNavigation((selectedTab) => {
    currentTab = selectedTab;
    renderTabView(currentTab, currentAuthState);
  });

  startAuthListener((authState) => {
    currentAuthState = authState;
    renderTabView(currentTab, currentAuthState);
  });
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", bootApp);
} else {
  bootApp();
}
