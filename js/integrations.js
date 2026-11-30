import { GITHUB_USER, elements, formatTime, state } from "./core.js";
import { getNode, saveFsState } from "./filesystem.js";
import { normalizePath, pathToUnix } from "./paths.js";
import { openWindow } from "./window-system.js";

const explorerState = {
  path: ["home", "lucy", "Desktop"],
  previewVisible: true
};

const notepadState = {
  wrap: true,
  searchIndex: 0,
  lastNeedle: ""
};

const BROWSER_HOME_URL = "https://web.archive.org/web/20001019093220if_/http://www.google.com/";
const browserState = {
  initialized: false,
  tabs: [],
  activeTabId: null,
  nextTabId: 1
};

const EXPLORER_FOLDER_ICON = "https://win98icons.alexmeub.com/icons/png/directory_closed-4.png";
const EXPLORER_FILE_ICON = "https://win98icons.alexmeub.com/icons/png/file_lines-0.png";

function setBrowserStatus(text) {
  if (!elements.browserStatus) {
    return;
  }
  elements.browserStatus.textContent = text;
}

function getActiveBrowserTab() {
  return browserState.tabs.find((tab) => tab.id === browserState.activeTabId) || null;
}

function sanitizeTabTitle(urlText) {
  try {
    const parsed = new URL(urlText);
    if (parsed.protocol === "about:") {
      return "About";
    }
    return parsed.hostname || parsed.protocol.replace(":", "");
  } catch (_error) {
    return "New Tab";
  }
}

function normalizeBrowserUrl(rawValue) {
  const input = String(rawValue || "").trim();
  if (!input) {
    return { ok: false, reason: "Enter a URL" };
  }

  if (/[\u0000-\u001F\u007F]/.test(input)) {
    return { ok: false, reason: "URL contains invalid characters" };
  }

  const withProtocol = /^[a-z][a-z0-9+.-]*:/i.test(input)
    ? input
    : `https://${input.replace(/^\/+/, "")}`;

  let parsed;
  try {
    parsed = new URL(withProtocol);
  } catch (_error) {
    return { ok: false, reason: "Invalid URL" };
  }

  const blockedProtocols = new Set(["javascript:", "data:", "vbscript:"]);
  if (blockedProtocols.has(parsed.protocol.toLowerCase())) {
    return { ok: false, reason: `Blocked protocol: ${parsed.protocol}` };
  }

  return { ok: true, url: parsed.href };
}

function renderBrowserTabs() {
  const tabList = elements.browserTabList;
  if (!tabList) {
    return;
  }

  tabList.innerHTML = "";

  browserState.tabs.forEach((tab) => {
    const tabBtn = document.createElement("button");
    tabBtn.type = "button";
    tabBtn.className = "browser-tab-btn";
    tabBtn.setAttribute("role", "tab");
    tabBtn.setAttribute("aria-selected", String(tab.id === browserState.activeTabId));
    if (tab.id === browserState.activeTabId) {
      tabBtn.classList.add("active");
    }

    const title = document.createElement("span");
    title.className = "browser-tab-title";
    title.textContent = tab.title || "New Tab";

    const close = document.createElement("button");
    close.type = "button";
    close.className = "browser-tab-close";
    close.textContent = "x";
    close.setAttribute("aria-label", `Close tab ${tab.title || "tab"}`);

    close.addEventListener("click", (event) => {
      event.stopPropagation();
      closeBrowserTab(tab.id);
    });

    tabBtn.addEventListener("click", () => {
      browserState.activeTabId = tab.id;
      syncBrowserUi();
    });

    tabBtn.appendChild(title);
    tabBtn.appendChild(close);
    tabList.appendChild(tabBtn);
  });
}

function syncBrowserUi() {
  const tab = getActiveBrowserTab();
  const address = elements.browserAddress;
  const viewport = elements.browserViewport;
  const back = elements.browserBack;
  const forward = elements.browserForward;

  renderBrowserTabs();

  if (!tab || !address || !viewport || !back || !forward) {
    return;
  }

  address.value = tab.currentUrl || "";
  back.disabled = tab.historyIndex <= 0;
  forward.disabled = tab.historyIndex >= tab.history.length - 1;

  if (tab.currentUrl && viewport.src !== tab.currentUrl) {
    viewport.src = tab.currentUrl;
  }
}

function navigateBrowser(rawUrl, { fromHistory = false } = {}) {
  const tab = getActiveBrowserTab();
  if (!tab) {
    setBrowserStatus("No active tab");
    return false;
  }

  const normalized = normalizeBrowserUrl(rawUrl);
  if (!normalized.ok) {
    setBrowserStatus(normalized.reason);
    return false;
  }

  tab.currentUrl = normalized.url;
  tab.title = sanitizeTabTitle(normalized.url);

  if (!fromHistory) {
    tab.history = tab.history.slice(0, tab.historyIndex + 1);
    tab.history.push(normalized.url);
    tab.historyIndex = tab.history.length - 1;
  }

  if (elements.browserViewport) {
    elements.browserViewport.src = normalized.url;
  }
  setBrowserStatus(`Loading ${normalized.url}`);
  syncBrowserUi();
  return true;
}

function createBrowserTab(startUrl = BROWSER_HOME_URL, { activate = true } = {}) {
  const tab = {
    id: `tab-${browserState.nextTabId}`,
    title: "New Tab",
    currentUrl: "",
    history: [],
    historyIndex: -1
  };

  browserState.nextTabId += 1;
  browserState.tabs.push(tab);
  if (activate) {
    browserState.activeTabId = tab.id;
  }

  if (startUrl) {
    navigateBrowser(startUrl);
  } else {
    syncBrowserUi();
  }

  return tab;
}

function closeBrowserTab(tabId) {
  if (browserState.tabs.length <= 1) {
    const onlyTab = browserState.tabs[0];
    if (!onlyTab) {
      createBrowserTab(BROWSER_HOME_URL);
      return;
    }
    onlyTab.title = "New Tab";
    onlyTab.currentUrl = "";
    onlyTab.history = [];
    onlyTab.historyIndex = -1;
    browserState.activeTabId = onlyTab.id;
    if (elements.browserViewport) {
      elements.browserViewport.src = "about:blank";
    }
    setBrowserStatus("Ready");
    syncBrowserUi();
    return;
  }

  const index = browserState.tabs.findIndex((tab) => tab.id === tabId);
  if (index === -1) {
    return;
  }

  browserState.tabs.splice(index, 1);
  if (browserState.activeTabId === tabId) {
    const fallback = browserState.tabs[Math.max(0, index - 1)] || browserState.tabs[0];
    browserState.activeTabId = fallback ? fallback.id : null;
  }
  syncBrowserUi();
}

function browserGoBack() {
  const tab = getActiveBrowserTab();
  if (!tab || tab.historyIndex <= 0) {
    return;
  }

  tab.historyIndex -= 1;
  tab.currentUrl = tab.history[tab.historyIndex] || "";
  navigateBrowser(tab.currentUrl, { fromHistory: true });
}

function browserGoForward() {
  const tab = getActiveBrowserTab();
  if (!tab || tab.historyIndex >= tab.history.length - 1) {
    return;
  }

  tab.historyIndex += 1;
  tab.currentUrl = tab.history[tab.historyIndex] || "";
  navigateBrowser(tab.currentUrl, { fromHistory: true });
}

function reloadBrowserTab() {
  const tab = getActiveBrowserTab();
  if (!tab || !tab.currentUrl) {
    setBrowserStatus("Nothing to refresh");
    return;
  }

  if (elements.browserViewport) {
    elements.browserViewport.src = tab.currentUrl;
  }
  setBrowserStatus(`Refreshing ${tab.currentUrl}`);
}

export function openBrowserWindow(rawUrl = "") {
  openWindow("windowBrowser");
  if (!browserState.initialized) {
    setupBrowserWindow();
  }

  if (rawUrl) {
    navigateBrowser(rawUrl);
  }

  const input = elements.browserAddress;
  if (input) {
    setTimeout(() => {
      input.focus();
      input.select();
    }, 0);
  }
}

export function navigateBrowserToUrl(rawUrl) {
  if (!rawUrl) {
    return false;
  }
  if (!browserState.initialized) {
    setupBrowserWindow();
  }
  openWindow("windowBrowser");
  return navigateBrowser(rawUrl);
}

export function setupBrowserWindow() {
  const {
    browserViewport,
    browserAddress,
    browserGo,
    browserBack,
    browserForward,
    browserRefresh: browserRefreshBtn,
    browserHome,
    browserNewTab
  } = elements;

  if (!browserViewport || !browserAddress || !browserGo || !browserBack || !browserForward || !browserRefreshBtn || !browserHome || !browserNewTab) {
    return;
  }

  if (browserState.initialized) {
    return;
  }

  browserViewport.addEventListener("load", () => {
    const tab = getActiveBrowserTab();
    if (!tab) {
      return;
    }
    setBrowserStatus(`Loaded ${tab.currentUrl}`);
  });

  browserViewport.addEventListener("error", () => {
    const tab = getActiveBrowserTab();
    const failedUrl = tab?.currentUrl || "current page";
    setBrowserStatus(`Failed to load ${failedUrl}`);
  });

  browserNewTab.addEventListener("click", () => {
    createBrowserTab(BROWSER_HOME_URL, { activate: true });
  });

  browserBack.addEventListener("click", () => {
    browserGoBack();
  });

  browserForward.addEventListener("click", () => {
    browserGoForward();
  });

  browserRefreshBtn.addEventListener("click", () => {
    reloadBrowserTab();
  });

  browserHome.addEventListener("click", () => {
    navigateBrowser(BROWSER_HOME_URL);
  });

  browserGo.addEventListener("click", () => {
    navigateBrowser(browserAddress.value);
  });

  browserAddress.addEventListener("keydown", (event) => {
    if (event.key === "Enter") {
      event.preventDefault();
      navigateBrowser(browserAddress.value);
    }
  });

  browserState.initialized = true;
  createBrowserTab(BROWSER_HOME_URL, { activate: true });
  setBrowserStatus("Ready");
}

function setNotepadStatus(text) {
  if (!elements.notepadStatus) {
    return;
  }
  elements.notepadStatus.textContent = text;
}

function updateNotepadMetrics() {
  if (!elements.notepadEditor) {
    return;
  }

  const content = elements.notepadEditor.value || "";
  const chars = content.length;
  const lines = content ? content.split("\n").length : 1;
  const path = elements.notepadPath?.value?.trim() || "(untitled)";
  setNotepadStatus(`${path} | ${lines} lines | ${chars} chars`);
}

function normalizeNotepadPathInput(rawPath) {
  const text = (rawPath || "").trim();
  const fallback = "/home/lucy/Desktop/notes.txt";
  const normalized = normalizePath(text || fallback, state.currentPath);
  if (!normalized.length) {
    return null;
  }
  return normalized;
}

function pickerResolvePath(rawPath, fallbackPath) {
  const normalized = normalizePath((rawPath || fallbackPath || "/home/lucy/Desktop").trim() || fallbackPath, state.currentPath);
  return normalized.length ? normalized : ["home", "lucy", "Desktop"];
}

function pickerCloseDialog() {
  const { notepadDialogWindow, notepadDialogInput, notepadDialogList, notepadDialogStatus } = elements;
  if (notepadDialogWindow) {
    notepadDialogWindow.style.display = "none";
  }
  if (notepadDialogInput) {
    notepadDialogInput.onkeydown = null;
    notepadDialogInput.oninput = null;
  }
  if (notepadDialogList) {
    notepadDialogList.innerHTML = "";
  }
  if (notepadDialogStatus) {
    notepadDialogStatus.textContent = "Ready";
  }
}

export function showFilePicker({
  title = "File Picker",
  message = "Select a file",
  startPath = "/home/lucy/Desktop",
  mode = "open-file"
} = {}) {
  const {
    notepadDialogWindow,
    notepadDialogTitle,
    notepadDialogMessage,
    notepadDialogUp,
    notepadDialogRefresh,
    notepadDialogInput,
    notepadDialogList,
    notepadDialogStatus,
    notepadDialogOk,
    notepadDialogCancel
  } = elements;

  if (!notepadDialogWindow || !notepadDialogTitle || !notepadDialogMessage || !notepadDialogUp || !notepadDialogRefresh || !notepadDialogInput || !notepadDialogList || !notepadDialogStatus || !notepadDialogOk || !notepadDialogCancel) {
    return Promise.resolve(null);
  }

  let currentPath = pickerResolvePath(startPath, "/home/lucy/Desktop");

  const setStatus = (text) => {
    notepadDialogStatus.textContent = text;
  };

  const updateInputFromCurrentPath = () => {
    notepadDialogInput.value = pathToUnix(currentPath);
  };

  const renderList = () => {
    const node = getNode(currentPath);
    notepadDialogList.innerHTML = "";

    if (!node || node.type !== "dir") {
      setStatus("Directory not found");
      return;
    }

    const entries = Object.entries(node.children || {}).sort(([a], [b]) => a.localeCompare(b));
    if (!entries.length) {
      setStatus("(empty folder)");
      return;
    }

    entries.forEach(([name, entry]) => {
      const li = document.createElement("li");
      li.className = "notepad-dialog-item";

      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "notepad-dialog-item-btn";

      const icon = document.createElement("img");
      icon.className = "notepad-dialog-item-icon";
      icon.alt = "";
      icon.src = entry.type === "dir" ? EXPLORER_FOLDER_ICON : EXPLORER_FILE_ICON;

      const label = document.createElement("span");
      label.className = "notepad-dialog-item-label";
      label.textContent = name;

      btn.appendChild(icon);
      btn.appendChild(label);
      btn.addEventListener("click", () => {
        if (entry.type === "dir") {
          currentPath = [...currentPath, name];
          updateInputFromCurrentPath();
          renderList();
          return;
        }

        notepadDialogInput.value = `${pathToUnix(currentPath)}/${name}`;
        setStatus(`Selected file: ${name}`);
      });

      btn.addEventListener("dblclick", () => {
        if (entry.type === "file") {
          notepadDialogOk.click();
        }
      });

      li.appendChild(btn);
      notepadDialogList.appendChild(li);
    });

    setStatus(`Browsing: ${pathToUnix(currentPath)}`);
  };

  notepadDialogTitle.textContent = title;
  notepadDialogMessage.textContent = message;
  updateInputFromCurrentPath();
  renderList();

  notepadDialogUp.onclick = () => {
    if (currentPath.length > 0) {
      currentPath = currentPath.slice(0, -1);
      updateInputFromCurrentPath();
      renderList();
    }
  };

  notepadDialogRefresh.onclick = () => {
    renderList();
  };

  notepadDialogInput.oninput = () => {
    const nextPath = pickerResolvePath(notepadDialogInput.value, pathToUnix(currentPath));
    const node = getNode(nextPath);
    if (node?.type === "dir") {
      currentPath = nextPath;
      renderList();
    }
  };

  state.zIndex += 1;
  notepadDialogWindow.style.zIndex = String(state.zIndex);
  notepadDialogWindow.style.display = "block";

  setTimeout(() => {
    notepadDialogInput.focus();
    notepadDialogInput.select();
  }, 0);

  return new Promise((resolve) => {
    const submit = () => {
      const value = notepadDialogInput.value.trim();
      if (!value) {
        setStatus("Please choose a path");
        return;
      }

      const normalized = pickerResolvePath(value, pathToUnix(currentPath));
      const node = getNode(normalized);

      if (mode === "open-file") {
        if (!node || node.type !== "file") {
          setStatus("Open requires an existing file");
          return;
        }
      }

      if (mode === "save-file" && node && node.type === "dir") {
        setStatus("Save target must be a file path");
        return;
      }

      pickerCloseDialog();
      resolve(pathToUnix(normalized));
    };

    const cancel = () => {
      pickerCloseDialog();
      resolve(null);
    };

    notepadDialogOk.onclick = submit;
    notepadDialogCancel.onclick = cancel;
    notepadDialogInput.onkeydown = (event) => {
      if (event.key === "Enter") {
        event.preventDefault();
        submit();
      }
      if (event.key === "Escape") {
        event.preventDefault();
        cancel();
        return;
      }

      if (event.key === "ArrowUp" && event.altKey) {
        event.preventDefault();
        notepadDialogUp.click();
      }
    };
  });
}

function ensureDirPath(dirPath) {
  let node = getNode([]);
  if (!node || node.type !== "dir") {
    return false;
  }

  for (const segment of dirPath) {
    if (!node.children[segment]) {
      node.children[segment] = { type: "dir", children: {} };
    }
    if (node.children[segment].type !== "dir") {
      return false;
    }
    node = node.children[segment];
  }

  return true;
}

function openNotepadPath() {
  const editor = elements.notepadEditor;
  const input = elements.notepadPath;
  if (!editor || !input) {
    return;
  }

  const normalized = normalizeNotepadPathInput(input.value);
  if (!normalized) {
    setNotepadStatus("Invalid path");
    return;
  }

  input.value = pathToUnix(normalized);
  const node = getNode(normalized);
  if (!node) {
    editor.value = "";
    updateNotepadMetrics();
    setNotepadStatus(`New file: ${input.value}`);
    return;
  }

  if (node.type !== "file") {
    setNotepadStatus("Target path is a directory");
    return;
  }

  editor.value = node.content || "";
  notepadState.searchIndex = 0;
  notepadState.lastNeedle = "";
  updateNotepadMetrics();
  setNotepadStatus(`Opened ${input.value}`);
}

function saveNotepadPath() {
  const editor = elements.notepadEditor;
  const input = elements.notepadPath;
  if (!editor || !input) {
    return;
  }

  const normalized = normalizeNotepadPathInput(input.value);
  if (!normalized || normalized.length < 1) {
    setNotepadStatus("Invalid path");
    return;
  }

  const fileName = normalized[normalized.length - 1];
  const parentPath = normalized.slice(0, -1);
  if (!fileName || fileName === "." || fileName === "..") {
    setNotepadStatus("Invalid file name");
    return;
  }

  if (!ensureDirPath(parentPath)) {
    setNotepadStatus("Could not create parent directory");
    return;
  }

  const parentNode = getNode(parentPath);
  if (!parentNode || parentNode.type !== "dir") {
    setNotepadStatus("Parent directory missing");
    return;
  }

  parentNode.children[fileName] = {
    type: "file",
    content: editor.value || ""
  };

  input.value = pathToUnix(normalized);
  saveFsState();
  updateNotepadMetrics();
  setNotepadStatus(`Saved ${input.value}`);
}

function downloadNotepadContent() {
  const editor = elements.notepadEditor;
  const input = elements.notepadPath;
  if (!editor || !input) {
    return;
  }

  const filename = (input.value.split("/").filter(Boolean).pop() || "notes.txt").trim() || "notes.txt";
  const blob = new Blob([editor.value || ""], { type: "text/plain;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
  setNotepadStatus(`Downloaded ${filename}`);
}

function toggleNotepadWrap() {
  const editor = elements.notepadEditor;
  const wrapBtn = elements.notepadWrap;
  if (!editor || !wrapBtn) {
    return;
  }

  notepadState.wrap = !notepadState.wrap;
  editor.classList.toggle("notepad-nowrap", !notepadState.wrap);
  wrapBtn.textContent = `Wrap: ${notepadState.wrap ? "On" : "Off"}`;
  setNotepadStatus(`Word wrap ${notepadState.wrap ? "enabled" : "disabled"}`);
}

function findNextInNotepad() {
  const editor = elements.notepadEditor;
  const queryInput = elements.notepadFindQuery;
  if (!editor || !queryInput) {
    return;
  }

  const haystack = editor.value || "";
  const needle = (queryInput.value || "").trim();
  if (!needle) {
    setNotepadStatus("Enter text to find");
    return;
  }

  const source = haystack.toLowerCase();
  const target = needle.toLowerCase();
  if (notepadState.lastNeedle !== target) {
    notepadState.searchIndex = 0;
  }

  let at = source.indexOf(target, notepadState.searchIndex);
  if (at === -1) {
    at = source.indexOf(target, 0);
    if (at === -1) {
      setNotepadStatus(`No matches for \"${needle}\"`);
      return;
    }
  }

  const end = at + target.length;
  editor.focus();
  editor.setSelectionRange(at, end);
  notepadState.searchIndex = end;
  notepadState.lastNeedle = target;
  setNotepadStatus(`Found \"${needle}\"`);
}

export function setupNotepadWindow() {
  const {
    notepadEditor,
    notepadPath,
    notepadNew,
    notepadOpen,
    notepadSave,
    notepadDownload,
    notepadWrap,
    notepadFindQuery,
    notepadFindNext
  } = elements;

  if (!notepadEditor || !notepadPath || !notepadNew || !notepadOpen || !notepadSave || !notepadDownload || !notepadWrap || !notepadFindQuery || !notepadFindNext) {
    return;
  }

  notepadNew.addEventListener("click", () => {
    showFilePicker({
      title: "New File",
      message: "Enter a path for the new file:",
      startPath: notepadPath.value || "/home/lucy/Desktop/notes.txt",
      mode: "save-file"
    }).then((targetPath) => {
      if (!targetPath) {
        return;
      }
      notepadPath.value = targetPath;
      notepadEditor.value = "";
      notepadState.searchIndex = 0;
      notepadState.lastNeedle = "";
      updateNotepadMetrics();
      setNotepadStatus(`New document: ${targetPath}`);
    });
  });

  notepadOpen.addEventListener("click", () => {
    showFilePicker({
      title: "Open File",
      message: "Choose a file path to open:",
      startPath: notepadPath.value || "/home/lucy/Desktop/notes.txt",
      mode: "open-file"
    }).then((targetPath) => {
      if (!targetPath) {
        return;
      }
      notepadPath.value = targetPath;
      openNotepadPath();
    });
  });

  notepadSave.addEventListener("click", () => {
    saveNotepadPath();
  });

  notepadDownload.addEventListener("click", () => {
    downloadNotepadContent();
  });

  notepadWrap.addEventListener("click", () => {
    toggleNotepadWrap();
  });

  notepadFindNext.addEventListener("click", () => {
    findNextInNotepad();
  });

  notepadFindQuery.addEventListener("keydown", (event) => {
    if (event.key === "Enter") {
      event.preventDefault();
      findNextInNotepad();
    }
  });

  notepadPath.addEventListener("keydown", (event) => {
    if (event.key === "Enter") {
      event.preventDefault();
      openNotepadPath();
    }
  });

  notepadEditor.addEventListener("input", () => {
    updateNotepadMetrics();
  });

  notepadEditor.addEventListener("keydown", (event) => {
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "s") {
      event.preventDefault();
      saveNotepadPath();
      return;
    }

    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "o") {
      event.preventDefault();
      notepadOpen.click();
      return;
    }

    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "f") {
      event.preventDefault();
      elements.notepadFindQuery?.focus();
      elements.notepadFindQuery?.select();
      return;
    }

    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "n") {
      event.preventDefault();
      notepadNew.click();
    }
  });

  updateNotepadMetrics();
}

function formatRepoDate(isoDate) {
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) {
    return "unknown";
  }
  return date.toLocaleDateString();
}

function setProjectsStatus(message, isError = false, isLoading = false, isSuccess = false) {
  const { projectsStatus } = elements;
  if (!projectsStatus) {
    return;
  }
  projectsStatus.textContent = message;
  projectsStatus.classList.toggle("error", isError);
  projectsStatus.classList.toggle("loading", isLoading);
  projectsStatus.classList.toggle("success", isSuccess);
}

function renderProjectsList(repos) {
  const { projectsList } = elements;
  if (!projectsList) {
    return;
  }

  projectsList.innerHTML = "";
  repos.forEach((repo) => {
    const item = document.createElement("li");
    item.className = "project-item";

    item.innerHTML = `
      <div class="project-name-row">
        <a class="project-name" target="_blank" rel="noopener noreferrer"></a>
        <span class="project-stars"></span>
      </div>
      <p class="project-description"></p>
      <div class="project-meta"></div>
    `;
    const link = item.querySelector(".project-name");
    link.href = `https://github.com/${GITHUB_USER}/${encodeURIComponent(repo.name)}`;
    link.textContent = repo.name;
    item.querySelector(".project-stars").textContent = `★ ${repo.stargazers_count}`;
    item.querySelector(".project-description").textContent = repo.description || "No description provided.";
    item.querySelector(".project-meta").textContent = `${repo.language || "Unknown"} • Updated ${formatRepoDate(repo.updated_at)}`;

    projectsList.appendChild(item);
  });
}

export async function loadGitHubProjects(forceRefresh = false) {
  const { projectsList, projectsStatus } = elements;
  if (!projectsList || !projectsStatus) {
    return;
  }

  if (state.projectsLoaded && !forceRefresh) {
    return;
  }
  if (state.projectsLoading) {
    return;
  }

  state.projectsLoading = true;
  setProjectsStatus("Loading repositories", false, true, false);

  try {
    const response = await fetch(`https://api.github.com/users/${GITHUB_USER}/repos?sort=updated&per_page=24&type=owner`);
    if (!response.ok) {
      throw new Error(`GitHub API error: ${response.status}`);
    }

    const repos = await response.json();
    const visibleRepos = repos
      .filter((repo) => !repo.fork && !(repo.has_pages && repo.name.endsWith(".github.io")))
      .sort((a, b) => new Date(b.updated_at) - new Date(a.updated_at))
      .slice(0, 12);

    if (!visibleRepos.length) {
      projectsList.innerHTML = "";
      setProjectsStatus("No public repositories found.", true, false, false);
    } else {
      renderProjectsList(visibleRepos);
      setProjectsStatus(`Showing ${visibleRepos.length} recent repositories from @${GITHUB_USER}.`, false, false, true);
    }

    state.projectsLoaded = true;
  } catch (error) {
    setProjectsStatus("Could not load GitHub projects right now.", true, false, false);
    projectsList.innerHTML = "";
    const fallback = document.createElement("li");
    fallback.className = "project-item";
    fallback.innerHTML = `<a class="project-name" href="https://github.com/${GITHUB_USER}" target="_blank" rel="noopener noreferrer">Open GitHub profile</a>`;
    projectsList.appendChild(fallback);
  } finally {
    state.projectsLoading = false;
  }
}

export function setupProjectsWindow() {
  const { projectsProfileLink, projectsRefresh } = elements;

  if (projectsProfileLink) {
    projectsProfileLink.href = `https://github.com/${GITHUB_USER}`;
  }

  if (projectsRefresh) {
    projectsRefresh.addEventListener("click", () => {
      loadGitHubProjects(true);
    });
  }
}

export function setupAudioPlayer() {
  const slider = document.getElementById("range23");
  const durationLabel = document.getElementById("duration-label");
  const currentTimeLabel = document.getElementById("current-time-label");
  const playBtn = document.getElementById("play-btn");
  const pauseBtn = document.getElementById("pause-btn");

  if (!slider || !durationLabel || !currentTimeLabel || !playBtn || !pauseBtn) {
    return;
  }

  const audioPlayer = new Audio("img/msc.mp3");

  audioPlayer.addEventListener("loadedmetadata", () => {
    const duration = Number.isFinite(audioPlayer.duration) ? audioPlayer.duration : 0;
    durationLabel.textContent = formatTime(duration);
  });

  audioPlayer.addEventListener("timeupdate", () => {
    const duration = audioPlayer.duration || 1;
    const progress = (audioPlayer.currentTime / duration) * 100;
    slider.value = String(Math.min(100, Math.max(0, progress)));
    currentTimeLabel.textContent = formatTime(audioPlayer.currentTime);
    durationLabel.textContent = formatTime(audioPlayer.duration || 0);
  });

  slider.addEventListener("input", (event) => {
    const next = Number(event.target.value);
    const duration = audioPlayer.duration || 0;
    audioPlayer.currentTime = (next / 100) * duration;
  });

  playBtn.addEventListener("click", () => {
    audioPlayer.play().catch(() => {});
  });

  pauseBtn.addEventListener("click", () => {
    audioPlayer.pause();
  });
}

export function setupKonami() {
  const konamiCode = ["ArrowUp", "ArrowUp", "ArrowDown", "ArrowDown", "ArrowLeft", "ArrowRight", "ArrowLeft", "ArrowRight", "b", "a"];
  let konamiPosition = 0;

  document.addEventListener("keydown", (event) => {
    if (document.activeElement === elements.cmdInput) {
      return;
    }

    const key = event.key;
    const requiredKey = konamiCode[konamiPosition];

    if (key.toLowerCase() === requiredKey.toLowerCase()) {
      konamiPosition += 1;
      if (konamiPosition === konamiCode.length) {
        const bsod = document.getElementById("bsod");
        if (bsod) {
          bsod.style.display = "flex";
          const dismiss = () => {
            bsod.style.display = "none";
            document.removeEventListener("keydown", dismiss);
            bsod.removeEventListener("click", dismiss);
          };
          // Defer so the key that completed the code does not dismiss it immediately.
          setTimeout(() => {
            document.addEventListener("keydown", dismiss);
            bsod.addEventListener("click", dismiss);
          }, 0);
        }
        konamiPosition = 0;
      }
    } else {
      konamiPosition = 0;
    }
  });
}

function setExplorerPreview(text) {
  if (!elements.explorerPreview) {
    return;
  }
  elements.explorerPreview.textContent = text;
}

function closeExplorerDialog() {
  const { explorerDialogWindow, explorerDialogInput } = elements;
  if (!explorerDialogWindow) {
    return;
  }

  explorerDialogWindow.style.display = "none";
  if (explorerDialogInput) {
    explorerDialogInput.value = "";
    explorerDialogInput.onkeydown = null;
  }
}

function openExplorerDialog({ title, message, defaultValue = "" }) {
  const {
    explorerDialogWindow,
    explorerDialogTitle,
    explorerDialogMessage,
    explorerDialogInput,
    explorerDialogOk,
    explorerDialogCancel
  } = elements;

  if (!explorerDialogWindow || !explorerDialogTitle || !explorerDialogMessage || !explorerDialogInput || !explorerDialogOk || !explorerDialogCancel) {
    return Promise.resolve(null);
  }

  explorerDialogTitle.textContent = title;
  explorerDialogMessage.textContent = message;
  explorerDialogInput.value = defaultValue;

  state.zIndex += 1;
  explorerDialogWindow.style.zIndex = String(state.zIndex);
  explorerDialogWindow.style.display = "block";

  setTimeout(() => {
    explorerDialogInput.focus();
    explorerDialogInput.select();
  }, 0);

  return new Promise((resolve) => {
    const submit = () => {
      const value = explorerDialogInput.value;
      closeExplorerDialog();
      resolve(value);
    };

    const cancel = () => {
      closeExplorerDialog();
      resolve(null);
    };

    explorerDialogOk.onclick = submit;
    explorerDialogCancel.onclick = cancel;
    explorerDialogInput.onkeydown = (event) => {
      if (event.key === "Enter") {
        event.preventDefault();
        submit();
      }
      if (event.key === "Escape") {
        event.preventDefault();
        cancel();
      }
    };
  });
}

function goToExplorerPath(pathInput, currentPath = explorerState.path) {
  const nextPath = normalizePath(pathInput, currentPath);
  const node = getNode(nextPath);
  if (!node || node.type !== "dir") {
    setExplorerPreview(`Directory not found: ${pathToUnix(nextPath)}`);
    return false;
  }

  explorerState.path = nextPath;
  renderExplorerList();
  return true;
}

function renderExplorerList() {
  const { explorerList, explorerPath } = elements;
  if (!explorerList || !explorerPath) {
    return;
  }

  const currentNode = getNode(explorerState.path);
  if (!currentNode || currentNode.type !== "dir") {
    explorerList.innerHTML = "";
    explorerPath.textContent = "/";
    setExplorerPreview("Directory not found.");
    return;
  }

  explorerPath.textContent = pathToUnix(explorerState.path);
  explorerList.innerHTML = "";

  const entries = Object.entries(currentNode.children || {}).sort(([a], [b]) => a.localeCompare(b));
  if (!entries.length) {
    const empty = document.createElement("li");
    empty.className = "explorer-list-item";
    empty.textContent = "(empty)";
    explorerList.appendChild(empty);
    setExplorerPreview("Directory is empty.");
    return;
  }

  entries.forEach(([name, node]) => {
    const item = document.createElement("li");
    item.className = "explorer-list-item";

    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "explorer-open-btn";

    const icon = document.createElement("img");
    icon.className = "explorer-open-icon";
    icon.alt = "";
    icon.src = node.type === "dir" ? EXPLORER_FOLDER_ICON : EXPLORER_FILE_ICON;

    const label = document.createElement("span");
    label.className = "explorer-open-label";
    label.textContent = name;

    btn.appendChild(icon);
    btn.appendChild(label);

    btn.addEventListener("click", () => {
      if (node.type === "dir") {
        explorerState.path = [...explorerState.path, name];
        renderExplorerList();
        return;
      }

      setExplorerPreview(node.content || "(empty file)");
    });

    item.appendChild(btn);
    explorerList.appendChild(item);
  });
}

export function refreshExplorerWindow() {
  renderExplorerList();
}

export function setupExplorerWindow() {
  if (elements.explorerUp) {
    elements.explorerUp.addEventListener("click", () => {
      if (explorerState.path.length > 0) {
        explorerState.path = explorerState.path.slice(0, -1);
      }
      renderExplorerList();
    });
  }

  if (elements.explorerRefresh) {
    elements.explorerRefresh.addEventListener("click", () => {
      renderExplorerList();
    });
  }

  if (elements.explorerMenuFile) {
    elements.explorerMenuFile.addEventListener("click", async () => {
      const fileName = await openExplorerDialog({
        title: "Create File",
        message: "Create file in current folder:",
        defaultValue: "new-file.txt"
      });
      if (!fileName) {
        return;
      }

      const cleanName = fileName.trim();
      if (!cleanName || cleanName.includes("/") || cleanName.includes("\\")) {
        setExplorerPreview("Invalid file name.");
        return;
      }

      const parent = getNode(explorerState.path);
      if (!parent || parent.type !== "dir") {
        setExplorerPreview("Current folder is unavailable.");
        return;
      }

      parent.children[cleanName] = { type: "file", content: "" };
      saveFsState();
      renderExplorerList();
      setExplorerPreview(`Created file: ${cleanName}`);
    });
  }

  if (elements.explorerMenuEdit) {
    elements.explorerMenuEdit.addEventListener("click", () => {
      setExplorerPreview("Preview cleared.");
    });
  }

  if (elements.explorerMenuView) {
    elements.explorerMenuView.addEventListener("click", () => {
      if (!elements.explorerPreview) {
        return;
      }

      explorerState.previewVisible = !explorerState.previewVisible;
      elements.explorerPreview.style.display = explorerState.previewVisible ? "block" : "none";
      setExplorerPreview(explorerState.previewVisible ? "Preview pane enabled." : "Preview pane hidden. Click View to show it again.");
    });
  }

  if (elements.explorerMenuGo) {
    elements.explorerMenuGo.addEventListener("click", async () => {
      const target = await openExplorerDialog({
        title: "Go To Path",
        message: "Enter destination path:",
        defaultValue: pathToUnix(explorerState.path)
      });
      if (!target) {
        return;
      }
      goToExplorerPath(target, explorerState.path);
    });
  }

  if (elements.explorerMenuFavorites) {
    elements.explorerMenuFavorites.addEventListener("click", () => {
      const uploadsPath = ["home", "lucy", "Desktop", "uploads"];
      if (getNode(uploadsPath)?.type === "dir") {
        goToExplorerPath("/home/lucy/Desktop/uploads", explorerState.path);
      } else {
        goToExplorerPath("/home/lucy/Desktop", explorerState.path);
      }
    });
  }

  if (elements.explorerMenuHelp) {
    elements.explorerMenuHelp.addEventListener("click", () => {
      setExplorerPreview(
        "Explorer Help\n"
        + "- Up: open parent folder\n"
        + "- Refresh: redraw current folder\n"
        + "- File: create a new empty file\n"
        + "- View: toggle preview pane\n"
        + "- Go: jump to a path\n"
        + "- Favorites: open uploads or Desktop"
      );
    });
  }

  setExplorerPreview("Select a file to preview.");
  renderExplorerList();
}

export function setupDesktopUploader() {
  const {
    desktopUploaderShortcut,
    desktopUploaderPick,
    desktopUploaderInput,
    desktopUploaderStatus
  } = elements;

  if (!desktopUploaderShortcut || !desktopUploaderPick || !desktopUploaderInput || !desktopUploaderStatus) {
    return;
  }

  desktopUploaderShortcut.addEventListener("click", () => {
    openWindow("windowUploader");
  });

  desktopUploaderPick.addEventListener("click", () => {
    desktopUploaderInput.click();
  });

  desktopUploaderInput.addEventListener("change", async () => {
    const file = desktopUploaderInput.files?.[0];
    if (!file) {
      return;
    }

    try {
      const desktopPath = ["home", "lucy", "Desktop"];
      const desktopNode = getNode(desktopPath);
      if (!desktopNode || desktopNode.type !== "dir") {
        desktopUploaderStatus.textContent = "Desktop folder missing";
        return;
      }

      if (!desktopNode.children.uploads) {
        desktopNode.children.uploads = { type: "dir", children: {} };
      }

      const uploadsPath = normalizePath("/home/lucy/Desktop/uploads", state.currentPath);
      const uploadsNode = getNode(uploadsPath);
      if (!uploadsNode || uploadsNode.type !== "dir") {
        desktopUploaderStatus.textContent = "Uploads folder error";
        return;
      }

      const content = await file.text();
      uploadsNode.children[file.name] = { type: "file", content };
      saveFsState();
      desktopUploaderStatus.textContent = `Uploaded: ${file.name}`;
      renderExplorerList();
    } catch (error) {
      desktopUploaderStatus.textContent = "Upload failed";
    } finally {
      desktopUploaderInput.value = "";
    }
  });
}
