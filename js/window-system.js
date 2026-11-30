import { getAllWindows, apps, elements, state } from "./core.js";

const hooks = {
  onTerminalOpen: null,
  onProjectsOpen: null,
  onExplorerOpen: null,
  onBrowserOpen: null
};

const WINDOW_MARGIN = 4;

export function setWindowHooks(nextHooks = {}) {
  hooks.onTerminalOpen = nextHooks.onTerminalOpen || null;
  hooks.onProjectsOpen = nextHooks.onProjectsOpen || null;
  hooks.onExplorerOpen = nextHooks.onExplorerOpen || null;
  hooks.onBrowserOpen = nextHooks.onBrowserOpen || null;
}

// A window is "open" when it is visible or minimized to the taskbar.
export function isWindowOpen(win) {
  return win.classList.contains("is-minimized") || window.getComputedStyle(win).display !== "none";
}

function isWindowVisible(win) {
  return !win.classList.contains("is-minimized") && window.getComputedStyle(win).display !== "none";
}

function setActiveWindow(windowId) {
  state.activeWindowId = windowId;
  getAllWindows().forEach((entry) => entry.classList.toggle("is-active", entry.id === windowId));
}

export function bringToFront(win) {
  state.zIndex += 1;
  win.style.zIndex = String(state.zIndex);
  if (state.activeWindowId !== win.id) {
    setActiveWindow(win.id);
    updateTaskbarButtons();
  }
}

export function updateActiveWindowAfterClose() {
  const visibleWindows = getAllWindows().filter(isWindowVisible);
  if (!visibleWindows.length) {
    setActiveWindow(null);
    return;
  }

  const nextActive = visibleWindows
    .slice()
    .sort((a, b) => {
      const az = parseInt(window.getComputedStyle(a).zIndex, 10) || 0;
      const bz = parseInt(window.getComputedStyle(b).zIndex, 10) || 0;
      return bz - az;
    })[0];

  setActiveWindow(nextActive.id);
}

export function closeWindow(windowId) {
  const win = document.getElementById(windowId);
  if (!win) {
    return;
  }
  win.classList.remove("is-minimized", "is-maximized");
  win.querySelector(".btn-maximize")?.setAttribute("aria-label", "Maximize");
  win.style.display = "none";
  if (state.activeWindowId === windowId) {
    updateActiveWindowAfterClose();
  }
  updateTaskbarButtons();
}

export function minimizeWindow(windowId) {
  const win = document.getElementById(windowId);
  if (!win || !isWindowOpen(win)) {
    return;
  }
  win.classList.add("is-minimized");
  if (state.activeWindowId === windowId) {
    updateActiveWindowAfterClose();
  }
  updateTaskbarButtons();
}

export function toggleMaximizeWindow(windowId) {
  const win = document.getElementById(windowId);
  if (!win || state.isMobile) {
    return;
  }
  const maximized = win.classList.toggle("is-maximized");
  win.querySelector(".btn-maximize")?.setAttribute("aria-label", maximized ? "Restore" : "Maximize");
  bringToFront(win);
}

export function openWindow(windowId) {
  const win = document.getElementById(windowId);
  if (!win) {
    return;
  }
  const wasOpen = isWindowOpen(win);
  win.classList.remove("hidden-window", "is-minimized");
  win.style.display = "";
  if (!wasOpen) {
    clampWindowToDesktop(win);
  }
  bringToFront(win);
  if (windowId === "cmd" && hooks.onTerminalOpen) {
    hooks.onTerminalOpen();
  }
  if (windowId === "windowProjects" && hooks.onProjectsOpen) {
    hooks.onProjectsOpen();
  }
  if (windowId === "windowExplorer" && hooks.onExplorerOpen) {
    hooks.onExplorerOpen();
  }
  if (windowId === "windowBrowser" && hooks.onBrowserOpen) {
    hooks.onBrowserOpen();
  }
  updateTaskbarButtons();
}

function getWindowIcon(win, app) {
  if (app?.icon) {
    return app.icon;
  }
  return win.querySelector(".title-bar-icon")?.getAttribute("src") || "";
}

export function updateTaskbarButtons() {
  const { taskbarWindows } = elements;
  if (!taskbarWindows) {
    return;
  }

  taskbarWindows.innerHTML = "";
  const openWindows = getAllWindows().filter(isWindowOpen);

  openWindows.forEach((win) => {
    const appId = win.dataset.appId;
    const app = apps.find((entry) => entry.id === appId);
    const fallbackTitle = win.querySelector(".title-bar-text span")?.textContent?.trim() || win.id;
    const title = app ? app.title : fallbackTitle;
    const isActive = win.id === state.activeWindowId && isWindowVisible(win);

    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "taskbar-app-btn";
    btn.title = title;
    btn.classList.toggle("active", isActive);
    btn.setAttribute("aria-pressed", String(isActive));

    const iconSrc = getWindowIcon(win, app);
    if (iconSrc) {
      const icon = document.createElement("img");
      icon.className = "taskbar-app-icon";
      icon.src = iconSrc;
      icon.alt = "";
      btn.appendChild(icon);
    }

    const label = document.createElement("span");
    label.className = "taskbar-app-label";
    label.textContent = title;
    btn.appendChild(label);

    btn.addEventListener("click", () => {
      if (isActive) {
        minimizeWindow(win.id);
      } else {
        openWindow(win.id);
      }
    });
    taskbarWindows.appendChild(btn);
  });
}

function getDesktopBounds() {
  const desktop = elements.desktop;
  const taskbar = elements.taskbar;
  const width = desktop ? desktop.clientWidth : window.innerWidth;
  const height = desktop ? desktop.clientHeight : window.innerHeight;
  const taskbarHeight = taskbar ? taskbar.offsetHeight : 0;
  return { width, height: height - taskbarHeight };
}

// Keeps a window's title bar reachable after resizes or on first open.
export function clampWindowToDesktop(win) {
  if (state.isMobile || win.classList.contains("is-maximized") || !isWindowVisible(win)) {
    return;
  }

  const bounds = getDesktopBounds();
  const maxLeft = Math.max(WINDOW_MARGIN, bounds.width - win.offsetWidth - WINDOW_MARGIN);
  const maxTop = Math.max(WINDOW_MARGIN, bounds.height - win.offsetHeight - WINDOW_MARGIN);
  const left = Math.max(WINDOW_MARGIN, Math.min(maxLeft, win.offsetLeft));
  const top = Math.max(WINDOW_MARGIN, Math.min(maxTop, win.offsetTop));

  if (left !== win.offsetLeft) {
    win.style.left = `${left}px`;
  }
  if (top !== win.offsetTop) {
    win.style.top = `${top}px`;
  }
}

function createTitleButton(label, onClick) {
  const button = document.createElement("button");
  button.type = "button";
  button.setAttribute("aria-label", label);
  button.addEventListener("click", (event) => {
    event.stopPropagation();
    onClick();
  });
  return button;
}

function ensureTitleBarButtons(win) {
  const controls = win.querySelector(".title-bar-controls");
  if (!controls || !win.dataset.appId || controls.querySelector('[aria-label="Minimize"]')) {
    return;
  }

  const closeBtn = controls.querySelector(".btn-close");
  const minimizeBtn = createTitleButton("Minimize", () => minimizeWindow(win.id));
  const maximizeBtn = createTitleButton("Maximize", () => toggleMaximizeWindow(win.id));
  maximizeBtn.classList.add("btn-maximize");
  controls.insertBefore(minimizeBtn, closeBtn);
  controls.insertBefore(maximizeBtn, closeBtn);
}

export function attachWindowBehavior(win) {
  const header = win.querySelector(".title-bar");
  const closeBtn = win.querySelector(".btn-close");

  ensureTitleBarButtons(win);

  win.addEventListener("mousedown", () => bringToFront(win));
  win.addEventListener("touchstart", () => bringToFront(win), { passive: true });

  if (closeBtn) {
    closeBtn.addEventListener("click", () => closeWindow(win.id));
  }

  if (!header) {
    return;
  }

  let dragging = false;
  let offsetX = 0;
  let offsetY = 0;

  header.addEventListener("dblclick", (event) => {
    if (event.target.closest(".title-bar-controls") || !win.dataset.appId) {
      return;
    }
    toggleMaximizeWindow(win.id);
  });

  header.addEventListener("mousedown", (event) => {
    if (state.isMobile || event.button !== 0 || event.target.closest(".title-bar-controls") || win.classList.contains("is-maximized")) {
      return;
    }
    dragging = true;
    bringToFront(win);
    const winRect = win.getBoundingClientRect();
    offsetX = event.clientX - winRect.left;
    offsetY = event.clientY - winRect.top;
    document.body.classList.add("is-dragging");
    event.preventDefault();
  });

  document.addEventListener("mousemove", (event) => {
    if (!dragging || state.isMobile) {
      return;
    }

    const desktopRect = elements.desktop?.getBoundingClientRect() || { left: 0, top: 0 };
    const bounds = getDesktopBounds();
    const maxLeft = Math.max(0, bounds.width - win.offsetWidth);
    const maxTop = Math.max(0, bounds.height - win.offsetHeight);
    const desiredLeft = event.clientX - desktopRect.left - offsetX;
    const desiredTop = event.clientY - desktopRect.top - offsetY;

    win.style.left = `${Math.max(0, Math.min(maxLeft, desiredLeft))}px`;
    win.style.top = `${Math.max(0, Math.min(maxTop, desiredTop))}px`;
  });

  document.addEventListener("mouseup", () => {
    if (!dragging) {
      return;
    }
    document.body.classList.remove("is-dragging");
    dragging = false;
  });
}

// Mobile layout is handled in CSS (full-screen windows); only the stacking needs care.
export function applyMobileWindowLayout() {
  if (!state.isMobile) {
    return;
  }
  getAllWindows().forEach((win) => {
    win.classList.remove("is-maximized");
    win.querySelector(".btn-maximize")?.setAttribute("aria-label", "Maximize");
  });
}

export function removeMobileWindowLayout() {
  getAllWindows().forEach((win) => clampWindowToDesktop(win));
}

export function setupWindowButtons() {
  const allWindowElements = Array.from(document.querySelectorAll(".window"));
  allWindowElements.forEach((win) => {
    attachWindowBehavior(win);
  });
  getAllWindows().forEach((win) => clampWindowToDesktop(win));

  window.addEventListener("resize", () => {
    getAllWindows().forEach((win) => clampWindowToDesktop(win));
  });

  updateTaskbarButtons();
}
