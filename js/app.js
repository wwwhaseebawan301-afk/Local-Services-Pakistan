import { initNavigation } from "./navigation.js";
import { renderTabView } from "./homeView.js";
import { watchAuthState } from "./authService.js";

let currentTab = "home";
let currentAuthState = null;

document.addEventListener("DOMContentLoaded", () => {
  renderTabView(currentTab, currentAuthState);

  initNavigation((selectedTab) => {
    currentTab = selectedTab;
    renderTabView(currentTab, currentAuthState);
  });

  watchAuthState((authState) => {
    currentAuthState = authState;
    renderTabView(currentTab, currentAuthState);
  });
});
