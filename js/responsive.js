import { MOBILE_BREAKPOINT, getAllWindows, state } from "./core.js";
import { applyMobileWindowLayout, closeWindow, removeMobileWindowLayout } from "./window-system.js";
import { toggleStartMenu } from "./navigation-ui.js";

const MOBILE_START_WINDOW = "windowIntro";

export function setupResponsiveMode() {
  const media = window.matchMedia(`(max-width: ${MOBILE_BREAKPOINT}px)`);
  media.addEventListener("change", (event) => {
    state.isMobile = event.matches;
    if (state.isMobile) {
      applyMobileWindowLayout();
    } else {
      removeMobileWindowLayout();
    }
  });

  if (state.isMobile) {
    // Windows are full-screen on phones, so start with just one of them open.
    getAllWindows()
      .filter((win) => win.id !== MOBILE_START_WINDOW && window.getComputedStyle(win).display !== "none")
      .forEach((win) => closeWindow(win.id));
    applyMobileWindowLayout();
  }
}

export function setupGlobalKeys() {
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && state.startMenuOpen) {
      toggleStartMenu(false);
    }
  });
}
