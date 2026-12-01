import { watchAuthState } from "./authService.js";

export function startAuthListener(onAuthChange) {
  try {
    watchAuthState((authState) => {
      if (typeof onAuthChange === "function") {
        onAuthChange(authState);
      }
    });
  } catch (err) {
    if (typeof onAuthChange === "function") {
      onAuthChange(null);
    }
  }
}
