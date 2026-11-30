(() => {
  // js/paths.js
  var DEFAULT_HOME_PATH = ["home", "lucy"];
  function pathToUnix(pathArr) {
    return `/${(pathArr || []).join("/")}`;
  }
  function pathToPromptPath(pathArr, homePath = DEFAULT_HOME_PATH) {
    const safePath = Array.isArray(pathArr) ? pathArr : [];
    const isInHome = homePath.every((part, idx) => safePath[idx] === part);
    if (isInHome) {
      const relative = safePath.slice(homePath.length).join("/");
      return relative ? `~/${relative}` : "~";
    }
    return pathToUnix(safePath);
  }
  function pathToPrompt(user, hostname, pathArr, homePath = DEFAULT_HOME_PATH) {
    return `${user}@${hostname}:${pathToPromptPath(pathArr, homePath)}$`;
  }
  function expandPathShortcuts(targetPath, homePath = DEFAULT_HOME_PATH) {
    if (!targetPath || targetPath === "~") {
      return `/${homePath.join("/")}`;
    }
    if (targetPath.startsWith("~/")) {
      return `/${homePath.join("/")}/${targetPath.slice(2)}`;
    }
    return targetPath;
  }
  function normalizePath(targetPath, currentPath = [], homePath = DEFAULT_HOME_PATH) {
    const expanded = expandPathShortcuts(targetPath || ".", homePath);
    const pathBits = expanded.startsWith("/") ? expanded.split("/").filter(Boolean) : [...currentPath, ...expanded.split("/").filter(Boolean)];
    const normalized = [];
    pathBits.forEach((bit) => {
      if (bit === "." || bit === "") {
        return;
      }
      if (bit === "..") {
        normalized.pop();
      } else {
        normalized.push(bit);
      }
    });
    return normalized;
  }
  function getBasename(pathArray) {
    return pathArray[pathArray.length - 1] || "";
  }

  // js/core.js
  var MOBILE_BREAKPOINT = 900;
  var BOOT_MS = 600;
  var GITHUB_USER = "lroe13";
  var state = {
    zIndex: 10,
    history: [],
    historyIndex: -1,
    isMobile: window.matchMedia(`(max-width: ${MOBILE_BREAKPOINT}px)`).matches,
    startMenuOpen: false,
    selectedMenuIndex: -1,
    currentPath: ["home", "lucy", "Desktop"],
    previousPath: ["home", "lucy", "Desktop"],
    projectsLoaded: false,
    projectsLoading: false,
    activeWindowId: null
  };
  var HOME_PATH = ["home", "lucy"];
  var SHELL_PATH = "/bin/bash";
  var FS_STORAGE_KEY = "lucy-mock-fs-v1";
  var DEFAULT_PATH_DIRS = ["/bin"];
  var BUILTIN_COMMANDS = [
    "help",
    "clear",
    "cls",
    "exit",
    "pwd",
    "ls",
    "cd",
    "cat",
    "touch",
    "mkdir",
    "rm",
    "cp",
    "mv",
    "echo",
    "history",
    "tree",
    "head",
    "tail",
    "grep",
    "wc",
    "nano",
    "download",
    "resetfs",
    "formatfs",
    "uname",
    "whoami",
    "id",
    "which",
    "man",
    "date",
    "ps",
    "neofetch",
    "fastfetch",
    "browser",
    "open",
    "owo"
  ];
  var terminalTips = [
    "Run help to see available commands.",
    "Run ls to explore the sample files.",
    "Run /bin/projects to open the project list."
  ];
  var apps = [
    {
      id: "about",
      title: "About",
      icon: "https://win98icons.alexmeub.com/icons/png/address_book_user.png",
      type: "window",
      target: "windowIntro"
    },
    {
      id: "about-details",
      title: "About Details",
      icon: "https://win98icons.alexmeub.com/icons/png/address_book_pad_users.png",
      type: "window",
      target: "windowIntro2"
    },
    {
      id: "music",
      title: "Music",
      icon: "https://win98icons.alexmeub.com/icons/png/cd_audio_cd-0.png",
      type: "window",
      target: "window3"
    },
    {
      id: "terminal",
      title: "Terminal",
      icon: "https://win98icons.alexmeub.com/icons/png/console_prompt-0.png",
      type: "window",
      target: "cmd"
    },
    {
      id: "projects",
      title: "Projects",
      icon: "https://win98icons.alexmeub.com/icons/png/directory_closed-0.png",
      type: "window",
      target: "windowProjects"
    },
    {
      id: "featured-projects",
      title: "Featured Projects",
      icon: "https://win98icons.alexmeub.com/icons/png/directory_closed-0.png",
      type: "window",
      target: "windowFeaturedProjects"
    },
    {
      id: "explorer",
      title: "Explorer",
      icon: "https://win98icons.alexmeub.com/icons/png/directory_open_file_mydocs-0.png",
      type: "window",
      target: "windowExplorer"
    },
    {
      id: "notepad",
      title: "Notepad",
      icon: "https://win98icons.alexmeub.com/icons/png/file_lines-0.png",
      type: "window",
      target: "windowNotepad"
    },
    {
      id: "browser",
      title: "Browser",
      icon: "https://win98icons.alexmeub.com/icons/png/msie1-4.png",
      type: "window",
      target: "windowBrowser"
    },
    {
      id: "contact",
      title: "Contact",
      icon: "https://win98icons.alexmeub.com/icons/png/address_book-0.png",
      type: "window",
      target: "windowContact"
    },
    {
      id: "github",
      title: "GitHub",
      icon: "https://images-wixmp-ed30a86b8c4ca887773594c2.wixmp.com/f/56ddcf59-3cb4-4f3d-851e-91ec86e67871/df9xsq7-bf213b05-8c95-4b5e-a8aa-718d329ab707.png?token=eyJ0eXAiOiJKV1QiLCJhbGciOiJIUzI1NiJ9.eyJzdWIiOiJ1cm46YXBwOjdlMGQxODg5ODIyNjQzNzNhNWYwZDQxNWVhMGQyNmUwIiwiaXNzIjoidXJuOmFwcDo3ZTBkMTg4OTgyMjY0MzczYTVmMGQ0MTVlYTBkMjZlMCIsIm9iaiI6W1t7InBhdGgiOiIvZi81NmRkY2Y1OS0zY2I0LTRmM2QtODUxZS05MWVjODZlNjc4NzEvZGY5eHNxNy1iZjIxM2IwNS04Yzk1LTRiNWUtYThhYS03MThkMzI5YWI3MDcucG5nIn1dXSwiYXVkIjpbInVybjpzZXJ2aWNlOmZpbGUuZG93bmxvYWQiXX0.Oe3yS_4pdoJoWWONm1KfoNPB0kZebMY1ByqeSer_zIY",
      type: "link",
      target: `https://github.com/${GITHUB_USER}`
    }
  ];
  var terminalState = {
    osName: "Bimbows 95",
    hostname: "lucy-pc",
    kernel: "1.0.0",
    user: "lucy",
    shellName: "bash",
    pathDirs: [...DEFAULT_PATH_DIRS]
  };
  function createDefaultBinChildren() {
    const children = {};
    BUILTIN_COMMANDS.forEach((commandName) => {
      children[commandName] = {
        type: "file",
        content: "# builtin command\n",
        executable: true,
        builtinCommand: commandName
      };
    });
    ["about", "browser", "contact", "explorer", "github", "music", "notepad", "projects", "featured-projects", "terminal"].forEach((appId) => {
      children[appId] = {
        type: "file",
        content: "# app launcher\n",
        executable: true,
        appId
      };
    });
    return children;
  }
  var defaultFsRoot = {
    type: "dir",
    children: {
      bin: {
        type: "dir",
        children: createDefaultBinChildren()
      },
      home: {
        type: "dir",
        children: {
          lucy: {
            type: "dir",
            children: {
              Desktop: {
                type: "dir",
                children: {
                  "readme.txt": {
                    type: "file",
                    content: "Welcome to the portfolio terminal. Try help, ls, cat readme.txt, and neofetch."
                  },
                  "todo.md": {
                    type: "file",
                    content: "- Add music tracks\n- Explore desktop themes\n- Expand the terminal tutorial"
                  },
                  "open-projects": {
                    type: "file",
                    content: "# executable script\n/bin/projects\n",
                    executable: true
                  },
                  "tutorial-shell": {
                    type: "file",
                    content: "# Run this with: ./tutorial-shell\n# This script is a walkthrough for the mock shell.\necho === Welcome to Shell Tutorial ===\necho\necho 1) Where am I?\npwd\necho\necho 2) List files in this folder:\nls\necho\necho 3) Show what command binaries exist:\nls /bin\necho\necho 4) PATH lets you run commands by name:\necho $PATH\nwhich ls\necho\necho 5) Built-in command via absolute path:\n/bin/help\necho\necho 6) Create and read a file:\necho hello-from-tutorial > tutorial-note.txt\ncat tutorial-note.txt\necho\necho 7) Clean up:\nrm tutorial-note.txt\necho\necho 8) To reset everything at any time:\necho use: formatfs\necho === Tutorial Complete ===\n",
                    executable: true
                  },
                  "script-playground": {
                    type: "file",
                    content: '# Run this with: ./script-playground 5\n# Uses script variables, flow control, and window tools.\nset limit $1\nifeq "$limit" "" goto use_default\ngoto start\n:use_default\nset limit 3\n:start\nset i 1\necho counting to $limit\n:loop\necho step $i\nadd i 1\nifneq $i $limit goto loop\necho done at $i\nwin.create playground "Script Playground"\nwin.html playground "<h2>Script Playground</h2><p>Counting finished.</p><p>limit=$limit</p><p>final_i=$i</p>"\nwin.title playground "Playground Result"\nwin.open playground\n',
                    executable: true
                  },
                  projects: {
                    type: "dir",
                    children: {
                      "desktop-os.txt": {
                        type: "file",
                        content: "Retro desktop UI with terminal, start menu, and draggable windows."
                      }
                    }
                  }
                }
              }
            }
          }
        }
      },
      etc: {
        type: "dir",
        children: {
          hosts: {
            type: "file",
            content: "127.0.0.1 localhost"
          }
        }
      }
    }
  };
  var elements = {
    get desktop() {
      return document.getElementById("desktop");
    },
    get cmdWindow() {
      return document.getElementById("cmd");
    },
    get cmdHistory() {
      return document.getElementById("cmd-history");
    },
    get cmdInput() {
      return document.getElementById("commandInput");
    },
    get promptPrefix() {
      return document.getElementById("prompt-prefix");
    },
    get desktopIcons() {
      return document.getElementById("desktop-icons");
    },
    get startButton() {
      return document.getElementById("start-button");
    },
    get startMenu() {
      return document.getElementById("start-menu");
    },
    get startSearch() {
      return document.getElementById("start-search");
    },
    get startMenuItems() {
      return document.getElementById("start-menu-items");
    },
    get startMenuClose() {
      return document.getElementById("start-menu-close");
    },
    get taskbarWindows() {
      return document.getElementById("taskbar-windows");
    },
    get taskbar() {
      return document.getElementById("taskbar");
    },
    get projectsList() {
      return document.getElementById("projects-list");
    },
    get projectsStatus() {
      return document.getElementById("projects-status");
    },
    get projectsRefresh() {
      return document.getElementById("projects-refresh");
    },
    get projectsProfileLink() {
      return document.getElementById("projects-profile-link");
    },
    get explorerPath() {
      return document.getElementById("explorer-path");
    },
    get explorerList() {
      return document.getElementById("explorer-list");
    },
    get explorerPreview() {
      return document.getElementById("explorer-preview");
    },
    get explorerUp() {
      return document.getElementById("explorer-up");
    },
    get explorerRefresh() {
      return document.getElementById("explorer-refresh");
    },
    get explorerMenuFile() {
      return document.getElementById("explorer-menu-file");
    },
    get explorerMenuEdit() {
      return document.getElementById("explorer-menu-edit");
    },
    get explorerMenuView() {
      return document.getElementById("explorer-menu-view");
    },
    get explorerMenuGo() {
      return document.getElementById("explorer-menu-go");
    },
    get explorerMenuFavorites() {
      return document.getElementById("explorer-menu-favorites");
    },
    get explorerMenuHelp() {
      return document.getElementById("explorer-menu-help");
    },
    get explorerDialogWindow() {
      return document.getElementById("explorerDialogWindow");
    },
    get explorerDialogTitle() {
      return document.getElementById("explorer-dialog-title");
    },
    get explorerDialogMessage() {
      return document.getElementById("explorer-dialog-message");
    },
    get explorerDialogInput() {
      return document.getElementById("explorer-dialog-input");
    },
    get explorerDialogOk() {
      return document.getElementById("explorer-dialog-ok");
    },
    get explorerDialogCancel() {
      return document.getElementById("explorer-dialog-cancel");
    },
    get desktopUploaderShortcut() {
      return document.getElementById("desktop-uploader-shortcut");
    },
    get desktopUploaderPick() {
      return document.getElementById("desktop-uploader-pick");
    },
    get desktopUploaderInput() {
      return document.getElementById("desktop-uploader-input");
    },
    get desktopUploaderStatus() {
      return document.getElementById("desktop-uploader-status");
    },
    get notepadEditor() {
      return document.getElementById("notepad-editor");
    },
    get notepadPath() {
      return document.getElementById("notepad-path");
    },
    get notepadNew() {
      return document.getElementById("notepad-new");
    },
    get notepadOpen() {
      return document.getElementById("notepad-open");
    },
    get notepadSave() {
      return document.getElementById("notepad-save");
    },
    get notepadDownload() {
      return document.getElementById("notepad-download");
    },
    get notepadWrap() {
      return document.getElementById("notepad-wrap");
    },
    get notepadFindQuery() {
      return document.getElementById("notepad-find-query");
    },
    get notepadFindNext() {
      return document.getElementById("notepad-find-next");
    },
    get notepadStatus() {
      return document.getElementById("notepad-status");
    },
    get browserTabList() {
      return document.getElementById("browser-tab-list");
    },
    get browserNewTab() {
      return document.getElementById("browser-new-tab");
    },
    get browserBack() {
      return document.getElementById("browser-back");
    },
    get browserForward() {
      return document.getElementById("browser-forward");
    },
    get browserRefresh() {
      return document.getElementById("browser-refresh");
    },
    get browserHome() {
      return document.getElementById("browser-home");
    },
    get browserAddress() {
      return document.getElementById("browser-address");
    },
    get browserGo() {
      return document.getElementById("browser-go");
    },
    get browserViewport() {
      return document.getElementById("browser-viewport");
    },
    get browserStatus() {
      return document.getElementById("browser-status");
    },
    get notepadDialogWindow() {
      return document.getElementById("notepadDialogWindow");
    },
    get notepadDialogTitle() {
      return document.getElementById("notepad-dialog-title");
    },
    get notepadDialogMessage() {
      return document.getElementById("notepad-dialog-message");
    },
    get notepadDialogUp() {
      return document.getElementById("notepad-dialog-up");
    },
    get notepadDialogRefresh() {
      return document.getElementById("notepad-dialog-refresh");
    },
    get notepadDialogInput() {
      return document.getElementById("notepad-dialog-input");
    },
    get notepadDialogList() {
      return document.getElementById("notepad-dialog-list");
    },
    get notepadDialogStatus() {
      return document.getElementById("notepad-dialog-status");
    },
    get notepadDialogOk() {
      return document.getElementById("notepad-dialog-ok");
    },
    get notepadDialogCancel() {
      return document.getElementById("notepad-dialog-cancel");
    }
  };
  function getAllWindows() {
    return Array.from(document.querySelectorAll(".window[data-app-id]"));
  }
  function updateTime() {
    const timeEl = document.getElementById("time");
    if (!timeEl) {
      return;
    }
    const now = /* @__PURE__ */ new Date();
    const hours = String(now.getHours()).padStart(2, "0");
    const minutes = String(now.getMinutes()).padStart(2, "0");
    timeEl.textContent = `${hours}:${minutes}`;
  }
  function pathToUnix2(pathArr) {
    return pathToUnix(pathArr);
  }
  function parseTokens(input) {
    var _a, _b;
    const tokens = [];
    const regex = /"([^"]*)"|'([^']*)'|(\S+)/g;
    let match;
    while ((match = regex.exec(input)) !== null) {
      tokens.push((_b = (_a = match[1]) != null ? _a : match[2]) != null ? _b : match[3]);
    }
    return tokens;
  }
  function splitByOperator(input, operator) {
    const parts = [];
    let quote = null;
    let segment = "";
    for (let i = 0; i < input.length; i += 1) {
      const char = input[i];
      if ((char === '"' || char === "'") && (quote === null || quote === char)) {
        quote = quote === char ? null : char;
        segment += char;
        continue;
      }
      if (!quote && char === operator) {
        if (segment.trim()) {
          parts.push(segment.trim());
        }
        segment = "";
        continue;
      }
      segment += char;
    }
    if (segment.trim()) {
      parts.push(segment.trim());
    }
    return parts;
  }
  function expandEnvVars(text) {
    if (!text) {
      return "";
    }
    return text.replace(/\$(\w+)|\$\{([^}]+)\}/g, (_, a, b) => {
      var _a;
      const key = a || b;
      const env = {
        USER: terminalState.user,
        HOME: `/${HOME_PATH.join("/")}`,
        PWD: pathToUnix2(state.currentPath),
        SHELL: SHELL_PATH,
        PATH: (terminalState.pathDirs || []).join(":"),
        HOSTNAME: terminalState.hostname,
        OS: terminalState.osName
      };
      return (_a = env[key]) != null ? _a : "";
    });
  }
  function formatTime(seconds) {
    if (!Number.isFinite(seconds) || seconds < 0) {
      return "00:00";
    }
    const mins = String(Math.floor(seconds / 60)).padStart(2, "0");
    const secs = String(Math.floor(seconds % 60)).padStart(2, "0");
    return `${mins}:${secs}`;
  }

  // js/filesystem.js
  var fsRoot = cloneNode(defaultFsRoot);
  function cloneNode(node) {
    if (!node) {
      return null;
    }
    if (node.type === "file") {
      const fileNode = {
        type: "file",
        content: typeof node.content === "string" ? node.content : ""
      };
      if (node.executable) {
        fileNode.executable = true;
      }
      if (typeof node.appId === "string") {
        fileNode.appId = node.appId;
      }
      if (typeof node.builtinCommand === "string") {
        fileNode.builtinCommand = node.builtinCommand;
      }
      return fileNode;
    }
    const children = {};
    Object.entries(node.children || {}).forEach(([name, child]) => {
      children[name] = cloneNode(child);
    });
    return { type: "dir", children };
  }
  function saveFsState() {
    try {
      sessionStorage.setItem(FS_STORAGE_KEY, JSON.stringify(fsRoot));
    } catch (error) {
      console.warn("filesystem state could not be saved", error);
    }
  }
  function loadFsState() {
    try {
      const raw = sessionStorage.getItem(FS_STORAGE_KEY);
      if (!raw) {
        fsRoot = cloneNode(defaultFsRoot);
        return;
      }
      const parsed = JSON.parse(raw);
      if (!parsed || parsed.type !== "dir" || !parsed.children) {
        fsRoot = cloneNode(defaultFsRoot);
        return;
      }
      fsRoot = parsed;
    } catch (error) {
      fsRoot = cloneNode(defaultFsRoot);
    }
  }
  function resetFsState() {
    try {
      sessionStorage.removeItem(FS_STORAGE_KEY);
    } catch (error) {
      console.warn("filesystem state could not be cleared", error);
    }
    fsRoot = cloneNode(defaultFsRoot);
    saveFsState();
  }
  function formatLsLong(name, node) {
    const mode = node.type === "dir" ? "drwxr-xr-x" : node.executable ? "-rwxr-xr-x" : "-rw-r--r--";
    const size = node.type === "file" ? (node.content || "").length : Object.keys(node.children || {}).length;
    const stamp = (/* @__PURE__ */ new Date()).toLocaleDateString(void 0, { month: "short", day: "2-digit" });
    return `${mode} 1 ${terminalState.user} ${terminalState.user} ${String(size).padStart(6, " ")} ${stamp} ${name}`;
  }
  function getNode(pathArray) {
    let node = fsRoot;
    for (const part of pathArray) {
      if (!node.children || !node.children[part]) {
        return null;
      }
      node = node.children[part];
    }
    return node;
  }
  function getParent(pathArray) {
    if (!pathArray.length) {
      return null;
    }
    const parentPath = pathArray.slice(0, -1);
    const parentNode = getNode(parentPath);
    return { parentNode, leaf: pathArray[pathArray.length - 1] };
  }

  // js/window-system.js
  var hooks = {
    onTerminalOpen: null,
    onProjectsOpen: null,
    onExplorerOpen: null,
    onBrowserOpen: null
  };
  var WINDOW_MARGIN = 4;
  function setWindowHooks(nextHooks = {}) {
    hooks.onTerminalOpen = nextHooks.onTerminalOpen || null;
    hooks.onProjectsOpen = nextHooks.onProjectsOpen || null;
    hooks.onExplorerOpen = nextHooks.onExplorerOpen || null;
    hooks.onBrowserOpen = nextHooks.onBrowserOpen || null;
  }
  function isWindowOpen(win) {
    return win.classList.contains("is-minimized") || window.getComputedStyle(win).display !== "none";
  }
  function isWindowVisible(win) {
    return !win.classList.contains("is-minimized") && window.getComputedStyle(win).display !== "none";
  }
  function setActiveWindow(windowId) {
    state.activeWindowId = windowId;
    getAllWindows().forEach((entry) => entry.classList.toggle("is-active", entry.id === windowId));
  }
  function bringToFront(win) {
    state.zIndex += 1;
    win.style.zIndex = String(state.zIndex);
    if (state.activeWindowId !== win.id) {
      setActiveWindow(win.id);
      updateTaskbarButtons();
    }
  }
  function updateActiveWindowAfterClose() {
    const visibleWindows = getAllWindows().filter(isWindowVisible);
    if (!visibleWindows.length) {
      setActiveWindow(null);
      return;
    }
    const nextActive = visibleWindows.slice().sort((a, b) => {
      const az = parseInt(window.getComputedStyle(a).zIndex, 10) || 0;
      const bz = parseInt(window.getComputedStyle(b).zIndex, 10) || 0;
      return bz - az;
    })[0];
    setActiveWindow(nextActive.id);
  }
  function closeWindow(windowId) {
    var _a;
    const win = document.getElementById(windowId);
    if (!win) {
      return;
    }
    win.classList.remove("is-minimized", "is-maximized");
    (_a = win.querySelector(".btn-maximize")) == null ? void 0 : _a.setAttribute("aria-label", "Maximize");
    win.style.display = "none";
    if (state.activeWindowId === windowId) {
      updateActiveWindowAfterClose();
    }
    updateTaskbarButtons();
  }
  function minimizeWindow(windowId) {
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
  function toggleMaximizeWindow(windowId) {
    var _a;
    const win = document.getElementById(windowId);
    if (!win || state.isMobile) {
      return;
    }
    const maximized = win.classList.toggle("is-maximized");
    (_a = win.querySelector(".btn-maximize")) == null ? void 0 : _a.setAttribute("aria-label", maximized ? "Restore" : "Maximize");
    bringToFront(win);
  }
  function openWindow(windowId) {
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
    var _a;
    if (app == null ? void 0 : app.icon) {
      return app.icon;
    }
    return ((_a = win.querySelector(".title-bar-icon")) == null ? void 0 : _a.getAttribute("src")) || "";
  }
  function updateTaskbarButtons() {
    const { taskbarWindows } = elements;
    if (!taskbarWindows) {
      return;
    }
    taskbarWindows.innerHTML = "";
    const openWindows = getAllWindows().filter(isWindowOpen);
    openWindows.forEach((win) => {
      var _a, _b;
      const appId = win.dataset.appId;
      const app = apps.find((entry) => entry.id === appId);
      const fallbackTitle = ((_b = (_a = win.querySelector(".title-bar-text span")) == null ? void 0 : _a.textContent) == null ? void 0 : _b.trim()) || win.id;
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
  function clampWindowToDesktop(win) {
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
  function attachWindowBehavior(win) {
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
      var _a;
      if (!dragging || state.isMobile) {
        return;
      }
      const desktopRect = ((_a = elements.desktop) == null ? void 0 : _a.getBoundingClientRect()) || { left: 0, top: 0 };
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
  function applyMobileWindowLayout() {
    if (!state.isMobile) {
      return;
    }
    getAllWindows().forEach((win) => {
      var _a;
      win.classList.remove("is-maximized");
      (_a = win.querySelector(".btn-maximize")) == null ? void 0 : _a.setAttribute("aria-label", "Maximize");
    });
  }
  function removeMobileWindowLayout() {
    getAllWindows().forEach((win) => clampWindowToDesktop(win));
  }
  function setupWindowButtons() {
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

  // js/navigation-ui.js
  function launchAppById(appId) {
    const app = apps.find((entry) => entry.id === appId);
    if (!app) {
      return;
    }
    if (app.type === "link") {
      window.open(app.target, "_blank", "noopener");
      return;
    }
    openWindow(app.target);
  }
  function renderDesktopIcons() {
    const { desktopIcons } = elements;
    if (!desktopIcons) {
      return;
    }
    desktopIcons.innerHTML = "";
    apps.forEach((app) => {
      const icon = document.createElement("button");
      icon.className = "desktop-icon";
      icon.type = "button";
      icon.setAttribute("data-app-id", app.id);
      icon.innerHTML = `
      <img src="${app.icon}" alt="" />
      <span class="icon-label-bottom">${app.title}</span>
    `;
      icon.addEventListener("dblclick", () => launchAppById(app.id));
      icon.addEventListener("click", () => {
        document.querySelectorAll(".desktop-icon.active").forEach((el) => el.classList.remove("active"));
        icon.classList.add("active");
        if (state.isMobile) {
          launchAppById(app.id);
        }
      });
      icon.addEventListener("keydown", (event) => {
        if (event.key === "Enter") {
          launchAppById(app.id);
        }
      });
      desktopIcons.appendChild(icon);
    });
    const { desktop } = elements;
    if (desktop && !desktop.dataset.iconDeselect) {
      desktop.dataset.iconDeselect = "true";
      desktop.addEventListener("mousedown", (event) => {
        if (!event.target.closest(".desktop-icon")) {
          document.querySelectorAll(".desktop-icon.active").forEach((el) => el.classList.remove("active"));
        }
      });
    }
  }
  function getFilteredStartItems() {
    var _a;
    const query = ((_a = elements.startSearch) == null ? void 0 : _a.value.trim().toLowerCase()) || "";
    return apps.filter((app) => app.title.toLowerCase().includes(query));
  }
  function runStartAction(appId) {
    launchAppById(appId);
    toggleStartMenu(false);
  }
  function renderStartMenuItems() {
    const { startMenuItems } = elements;
    if (!startMenuItems) {
      return;
    }
    const filtered = getFilteredStartItems();
    startMenuItems.innerHTML = "";
    if (!filtered.length) {
      const emptyItem = document.createElement("li");
      emptyItem.className = "start-menu-item-empty";
      emptyItem.textContent = "No results";
      startMenuItems.appendChild(emptyItem);
      state.selectedMenuIndex = -1;
      return;
    }
    if (state.selectedMenuIndex >= filtered.length) {
      state.selectedMenuIndex = 0;
    }
    filtered.forEach((item, index) => {
      const li = document.createElement("li");
      li.className = "start-menu-item";
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "start-menu-launch";
      btn.dataset.appId = item.id;
      btn.innerHTML = `<img src="${item.icon}" alt="" /><span class="start-item-label">${item.title}</span>`;
      btn.setAttribute("aria-selected", String(index === state.selectedMenuIndex));
      if (index === state.selectedMenuIndex) {
        btn.classList.add("active");
      }
      btn.addEventListener("click", () => runStartAction(item.id));
      li.appendChild(btn);
      startMenuItems.appendChild(li);
    });
    const selected = startMenuItems.querySelector(".start-menu-launch.active");
    if (selected) {
      selected.scrollIntoView({ block: "nearest" });
    }
  }
  function moveStartSelection(delta) {
    const filtered = getFilteredStartItems();
    if (!filtered.length) {
      state.selectedMenuIndex = -1;
      renderStartMenuItems();
      return;
    }
    if (state.selectedMenuIndex < 0) {
      state.selectedMenuIndex = 0;
    } else {
      state.selectedMenuIndex = (state.selectedMenuIndex + delta + filtered.length) % filtered.length;
    }
    renderStartMenuItems();
  }
  function toggleStartMenu(forceValue) {
    const { startButton, startMenu, startSearch } = elements;
    if (!startButton || !startMenu || !startSearch) {
      return;
    }
    const next = typeof forceValue === "boolean" ? forceValue : !state.startMenuOpen;
    state.startMenuOpen = next;
    startMenu.classList.toggle("open", next);
    startMenu.setAttribute("aria-hidden", String(!next));
    startButton.setAttribute("aria-expanded", String(next));
    if (next) {
      state.selectedMenuIndex = 0;
      renderStartMenuItems();
      alignStartMenuToTaskbar();
      startSearch.focus();
      startSearch.select();
    }
  }
  function alignStartMenuToTaskbar() {
    const { desktop, startButton, startMenu, taskbar } = elements;
    if (state.isMobile) {
      if (!startMenu) {
        return;
      }
      startMenu.style.left = "";
      startMenu.style.right = "";
      startMenu.style.top = "";
      startMenu.style.bottom = "";
      return;
    }
    if (!desktop || !startButton || !startMenu || !taskbar) {
      return;
    }
    const desktopRect = desktop.getBoundingClientRect();
    const startRect = startButton.getBoundingClientRect();
    const taskbarRect = taskbar.getBoundingClientRect();
    const menuWidth = startMenu.offsetWidth || 308;
    const menuHeight = startMenu.offsetHeight || 348;
    const maxLeft = Math.max(2, desktopRect.width - menuWidth - 2);
    const desiredLeft = Math.max(2, Math.min(maxLeft, startRect.left - desktopRect.left));
    const desiredTop = Math.max(2, taskbarRect.top - desktopRect.top - menuHeight - 2);
    startMenu.style.left = `${Math.round(desiredLeft)}px`;
    startMenu.style.top = `${Math.round(desiredTop)}px`;
    startMenu.style.bottom = "auto";
    startMenu.style.right = "auto";
  }
  function setupStartMenu() {
    var _a, _b;
    const { startButton, startMenuClose, startSearch, startMenu, startButton: startBtn } = elements;
    if (!startButton || !startSearch || !startMenu || !startBtn) {
      return;
    }
    startButton.addEventListener("click", (event) => {
      event.stopPropagation();
      toggleStartMenu();
    });
    if (startMenuClose) {
      startMenuClose.addEventListener("click", () => toggleStartMenu(false));
    }
    startSearch.addEventListener("input", () => {
      state.selectedMenuIndex = 0;
      renderStartMenuItems();
    });
    startSearch.addEventListener("keydown", (event) => {
      if (event.key === "ArrowDown") {
        event.preventDefault();
        moveStartSelection(1);
      }
      if (event.key === "ArrowUp") {
        event.preventDefault();
        moveStartSelection(-1);
      }
      if (event.key === "Enter") {
        const filtered = getFilteredStartItems();
        if (filtered[state.selectedMenuIndex]) {
          runStartAction(filtered[state.selectedMenuIndex].id);
        }
      }
    });
    (_a = document.getElementById("start-restart")) == null ? void 0 : _a.addEventListener("click", () => {
      toggleStartMenu(false);
      alert("Restart simulation complete.");
    });
    (_b = document.getElementById("start-shutdown")) == null ? void 0 : _b.addEventListener("click", () => {
      toggleStartMenu(false);
      alert("Shutdown simulation complete.");
    });
    document.addEventListener("click", (event) => {
      if (!state.startMenuOpen) {
        return;
      }
      if (!startMenu.contains(event.target) && !startButton.contains(event.target)) {
        toggleStartMenu(false);
      }
    });
    window.addEventListener("resize", () => {
      if (state.startMenuOpen) {
        alignStartMenuToTaskbar();
      }
    });
  }
  function setupLinks() {
    document.querySelectorAll(".link-btn").forEach((button) => {
      button.addEventListener("click", () => {
        const { launchApp, url } = button.dataset;
        if (launchApp) {
          launchAppById(launchApp);
          return;
        }


        if (url) {
          window.open(url, "_blank", "noopener");
        }
      });
    });
  }

  // js/integrations.js
  var explorerState = {
    path: ["home", "lucy", "Desktop"],
    previewVisible: true
  };
  var notepadState = {
    wrap: true,
    searchIndex: 0,
    lastNeedle: ""
  };
  var BROWSER_HOME_URL = "https://web.archive.org/web/20001019093220if_/http://www.google.com/";
  var browserState = {
    initialized: false,
    tabs: [],
    activeTabId: null,
    nextTabId: 1
  };
  var EXPLORER_FOLDER_ICON = "https://win98icons.alexmeub.com/icons/png/directory_closed-4.png";
  var EXPLORER_FILE_ICON = "https://win98icons.alexmeub.com/icons/png/file_lines-0.png";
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
    const withProtocol = /^[a-z][a-z0-9+.-]*:/i.test(input) ? input : `https://${input.replace(/^\/+/, "")}`;
    let parsed;
    try {
      parsed = new URL(withProtocol);
    } catch (_error) {
      return { ok: false, reason: "Invalid URL" };
    }
    const blockedProtocols = /* @__PURE__ */ new Set(["javascript:", "data:", "vbscript:"]);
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
  function openBrowserWindow(rawUrl = "") {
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
  function navigateBrowserToUrl(rawUrl) {
    if (!rawUrl) {
      return false;
    }
    if (!browserState.initialized) {
      setupBrowserWindow();
    }
    openWindow("windowBrowser");
    return navigateBrowser(rawUrl);
  }
  function setupBrowserWindow() {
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
      const failedUrl = (tab == null ? void 0 : tab.currentUrl) || "current page";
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
    var _a, _b;
    if (!elements.notepadEditor) {
      return;
    }
    const content = elements.notepadEditor.value || "";
    const chars = content.length;
    const lines = content ? content.split("\n").length : 1;
    const path = ((_b = (_a = elements.notepadPath) == null ? void 0 : _a.value) == null ? void 0 : _b.trim()) || "(untitled)";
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
  function showFilePicker({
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
      if ((node == null ? void 0 : node.type) === "dir") {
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
        setNotepadStatus(`No matches for "${needle}"`);
        return;
      }
    }
    const end = at + target.length;
    editor.focus();
    editor.setSelectionRange(at, end);
    notepadState.searchIndex = end;
    notepadState.lastNeedle = target;
    setNotepadStatus(`Found "${needle}"`);
  }
  function setupNotepadWindow() {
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
      var _a, _b;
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
        (_a = elements.notepadFindQuery) == null ? void 0 : _a.focus();
        (_b = elements.notepadFindQuery) == null ? void 0 : _b.select();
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

  async function loadGitHubProjects(forceRefresh = false) {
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

  function setupProjectsWindow() {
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
  function setupAudioPlayer() {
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
      const progress = audioPlayer.currentTime / duration * 100;
      slider.value = String(Math.min(100, Math.max(0, progress)));
      currentTimeLabel.textContent = formatTime(audioPlayer.currentTime);
      durationLabel.textContent = formatTime(audioPlayer.duration || 0);
    });
    slider.addEventListener("input", (event) => {
      const next = Number(event.target.value);
      const duration = audioPlayer.duration || 0;
      audioPlayer.currentTime = next / 100 * duration;
    });
    playBtn.addEventListener("click", () => {
      audioPlayer.play().catch(() => {
      });
    });
    pauseBtn.addEventListener("click", () => {
      audioPlayer.pause();
    });
  }
  function setupKonami() {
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
  function refreshExplorerWindow() {
    renderExplorerList();
  }
  function setupExplorerWindow() {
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
        var _a;
        const uploadsPath = ["home", "lucy", "Desktop", "uploads"];
        if (((_a = getNode(uploadsPath)) == null ? void 0 : _a.type) === "dir") {
          goToExplorerPath("/home/lucy/Desktop/uploads", explorerState.path);
        } else {
          goToExplorerPath("/home/lucy/Desktop", explorerState.path);
        }
      });
    }
    if (elements.explorerMenuHelp) {
      elements.explorerMenuHelp.addEventListener("click", () => {
        setExplorerPreview(
          "Explorer Help\n- Up: open parent folder\n- Refresh: redraw current folder\n- File: create a new empty file\n- View: toggle preview pane\n- Go: jump to a path\n- Favorites: open uploads or Desktop"
        );
      });
    }
    setExplorerPreview("Select a file to preview.");
    renderExplorerList();
  }
  function setupDesktopUploader() {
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
      var _a;
      const file = (_a = desktopUploaderInput.files) == null ? void 0 : _a[0];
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

  // js/terminal.js
  var nanoSession = {
    container: null,
    header: null,
    textarea: null,
    footer: null,
    path: null,
    originalContent: ""
  };
  var nanoOpen = false;
  var scriptExecutionDepth = 0;
  function appendTerminalLine(text, className = "") {
    const { cmdHistory } = elements;
    if (!cmdHistory) {
      return;
    }
    const line = document.createElement("p");
    line.className = `terminal-line ${className}`.trim();
    line.textContent = text;
    cmdHistory.appendChild(line);
  }
  function appendTerminalBlock(lines, className = "") {
    lines.forEach((line) => appendTerminalLine(line, className));
  }
  function clearTerminal() {
    const { cmdHistory } = elements;
    if (!cmdHistory) {
      return;
    }
    cmdHistory.innerHTML = "";
  }
  function ensureNanoUi() {
    if (nanoSession.container) {
      return;
    }
    const cmdwind = document.getElementById("cmdwind");
    if (!cmdwind) {
      return;
    }
    const container = document.createElement("div");
    container.setAttribute("aria-hidden", "true");
    container.style.position = "absolute";
    container.style.inset = "6px";
    container.style.display = "none";
    container.style.flexDirection = "column";
    container.style.background = "#10131a";
    container.style.border = "1px solid #4e5b7a";
    container.style.boxShadow = "inset 1px 1px 0 rgba(255,255,255,0.12)";
    container.style.zIndex = "6";
    const header = document.createElement("div");
    header.style.padding = "4px 6px";
    header.style.background = "#0a1f4d";
    header.style.color = "#d9e7ff";
    header.style.fontFamily = '"Courier New", monospace';
    header.style.fontSize = "12px";
    header.style.borderBottom = "1px solid #2c406e";
    const textarea = document.createElement("textarea");
    textarea.spellcheck = false;
    textarea.wrap = "off";
    textarea.style.flex = "1";
    textarea.style.resize = "none";
    textarea.style.border = "0";
    textarea.style.outline = "none";
    textarea.style.padding = "8px";
    textarea.style.background = "#0f1522";
    textarea.style.color = "#dff7ff";
    textarea.style.fontFamily = '"Courier New", monospace';
    textarea.style.fontSize = "12px";
    textarea.style.lineHeight = "1.35";
    textarea.style.whiteSpace = "pre";
    const footer = document.createElement("div");
    footer.style.padding = "3px 6px";
    footer.style.background = "#0a1f4d";
    footer.style.color = "#d9e7ff";
    footer.style.fontFamily = '"Courier New", monospace';
    footer.style.fontSize = "11px";
    footer.style.borderTop = "1px solid #2c406e";
    textarea.addEventListener("input", () => {
      if (!nanoOpen) {
        return;
      }
      const dirty = textarea.value !== nanoSession.originalContent;
      footer.textContent = dirty ? "^O Write Out   ^X Exit   ^S Save   (modified)" : "^O Write Out   ^X Exit   ^S Save";
    });
    textarea.addEventListener("keydown", (event) => {
      if (!nanoOpen) {
        return;
      }
      const key = event.key.toLowerCase();
      if ((event.ctrlKey || event.metaKey) && (key === "o" || key === "s")) {
        event.preventDefault();
        saveNanoBuffer();
        return;
      }
      if ((event.ctrlKey || event.metaKey) && key === "x") {
        event.preventDefault();
        closeNanoEditor();
      }
    });
    container.appendChild(header);
    container.appendChild(textarea);
    container.appendChild(footer);
    (cmdwind.parentElement || cmdwind).appendChild(container);
    nanoSession.container = container;
    nanoSession.header = header;
    nanoSession.textarea = textarea;
    nanoSession.footer = footer;
  }
  function openNanoEditor(pathArray) {
    ensureNanoUi();
    if (!nanoSession.container || !nanoSession.textarea || !nanoSession.header || !nanoSession.footer) {
      appendTerminalLine("nano: editor UI could not be initialized", "terminal-error");
      return;
    }
    const node = getNode(pathArray);
    if (!node || node.type !== "file") {
      appendTerminalLine("nano: target is not a file", "terminal-error");
      return;
    }
    nanoOpen = true;
    nanoSession.path = [...pathArray];
    nanoSession.originalContent = node.content || "";
    nanoSession.header.textContent = `GNU nano 6.0   ${pathToUnix(pathArray)}`;
    nanoSession.textarea.value = node.content || "";
    nanoSession.footer.textContent = "^O Write Out   ^X Exit   ^S Save";
    nanoSession.container.style.display = "flex";
    nanoSession.container.setAttribute("aria-hidden", "false");
    elements.cmdInput.disabled = true;
    nanoSession.textarea.focus();
  }
  function saveNanoBuffer() {
    if (!nanoOpen || !nanoSession.path || !nanoSession.textarea || !nanoSession.footer) {
      return;
    }
    const node = getNode(nanoSession.path);
    if (!node || node.type !== "file") {
      nanoSession.footer.textContent = "Write failed: file no longer exists";
      return;
    }
    node.content = nanoSession.textarea.value;
    nanoSession.originalContent = node.content;
    const lineCount = node.content ? node.content.split("\n").length : 0;
    nanoSession.footer.textContent = `[ Wrote ${lineCount} lines ]  ^X Exit`;
    saveFsState();
  }
  function closeNanoEditor() {
    if (!nanoOpen || !nanoSession.container || !nanoSession.textarea) {
      return;
    }
    const hadUnsavedChanges = nanoSession.textarea.value !== nanoSession.originalContent;
    nanoSession.container.style.display = "none";
    nanoSession.container.setAttribute("aria-hidden", "true");
    nanoOpen = false;
    nanoSession.path = null;
    nanoSession.originalContent = "";
    elements.cmdInput.disabled = false;
    focusTerminalInput();
    if (hadUnsavedChanges) {
      appendTerminalLine("nano: unsaved changes discarded (use ^O or ^S to save)", "terminal-error");
    }
  }
  function ensurePrompt() {
    if (elements.promptPrefix) {
      elements.promptPrefix.textContent = pathToPrompt(terminalState.user, terminalState.hostname, state.currentPath, HOME_PATH);
    }
  }
  function focusTerminalInput() {
    const { cmdInput } = elements;
    if (!cmdInput) {
      return;
    }
    cmdInput.focus();
    cmdInput.selectionStart = cmdInput.value.length;
  }
  function scrollTerminalToBottom() {
    const cmdwind = document.getElementById("cmdwind");
    if (!cmdwind) {
      return;
    }
    cmdwind.scrollTop = cmdwind.scrollHeight;
  }
  function cmdHelp() {
    appendTerminalBlock([
      "Bash-like mock shell commands:",
      "help, clear, cls, exit, history, resetfs, formatfs",
      "pwd, ls [-la] [path], cd [path|-], tree [path]",
      "cat <file...>, touch <file...>, head [-n N] <file>, tail [-n N] <file>",
      "mkdir [-p] <dir...>, rm [-rf] <path...>, cp [-r] <src> <dst>, mv <src> <dst>",
      "echo [text], grep [-in] <pattern> <file...>, wc <file...>, nano <file>, download <file> [as-name]",
      "uname [-a], whoami, id, which <cmd>, man <cmd>, date, ps",
      "browser [url], open <url>",
      "neofetch, fastfetch",
      "Run executables: ./<name> or /bin/<name>",
      "PATH lookup enabled for bare commands (default: /bin)",
      "Script directives: set, add, goto, ifeq, ifneq, labels (:name)",
      "File picker directive: pick.file <varName> [startPath] [open-file|save-file]",
      "Window directives: win.create, win.html, win.open, win.close, win.title, win.remove"
    ]);
  }
  function isPathLikeCommand(commandToken) {
    return commandToken.includes("/") || commandToken.startsWith(".");
  }
  function resolveInPath(commandToken) {
    const pathDirs = terminalState.pathDirs || ["/bin"];
    for (const dir of pathDirs) {
      const candidatePath = normalizePath(`${dir}/${commandToken}`, state.currentPath);
      const node = getNode(candidatePath);
      if (node) {
        return {
          resolvedPath: candidatePath,
          node
        };
      }
    }
    return null;
  }
  function resolveExecutableNode(commandToken) {
    let resolvedPath = null;
    let node = null;
    if (isPathLikeCommand(commandToken)) {
      resolvedPath = normalizePath(commandToken, state.currentPath);
      node = getNode(resolvedPath);
    } else {
      const pathMatch = resolveInPath(commandToken);
      if (!pathMatch) {
        return { shouldHandle: false };
      }
      resolvedPath = pathMatch.resolvedPath;
      node = pathMatch.node;
    }
    if (!node) {
      return {
        shouldHandle: true,
        status: "missing",
        resolvedPath
      };
    }
    if (node.type !== "file") {
      return {
        shouldHandle: true,
        status: "not-file",
        resolvedPath
      };
    }
    if (!node.executable) {
      return {
        shouldHandle: true,
        status: "not-executable",
        resolvedPath
      };
    }
    if (typeof node.builtinCommand === "string") {
      return {
        shouldHandle: true,
        status: "builtin",
        resolvedPath,
        builtinCommand: node.builtinCommand
      };
    }
    if (!node.appId) {
      return {
        shouldHandle: true,
        status: "script",
        resolvedPath,
        scriptContent: typeof node.content === "string" ? node.content : ""
      };
    }
    const app = apps.find((entry) => entry.id === node.appId);
    if (!app) {
      return {
        shouldHandle: true,
        status: "invalid-target",
        resolvedPath
      };
    }
    return {
      shouldHandle: true,
      status: "app",
      resolvedPath,
      app
    };
  }
  function normalizeScriptLabel(name) {
    return (name || "").trim().toLowerCase();
  }
  function substituteScriptVars(text, scriptContext) {
    return (text || "").replace(/\$\{([A-Za-z0-9_*.-]+)\}|\$([A-Za-z0-9_*.-]+)/g, (_, bracedKey, plainKey) => {
      const key = bracedKey || plainKey;
      if (Object.prototype.hasOwnProperty.call(scriptContext, key)) {
        return String(scriptContext[key]);
      }
      return bracedKey ? `\${${key}}` : `$${key}`;
    });
  }
  function getScriptWindowById(windowId) {
    return document.getElementById(windowId);
  }
  function createScriptWindow(windowId, titleText) {
    const desktop = elements.desktop;
    if (!desktop) {
      return { ok: false, reason: "desktop container not found" };
    }
    if (!windowId || !/^[A-Za-z0-9_-]+$/.test(windowId)) {
      return { ok: false, reason: "invalid window id (use letters, numbers, _ or -)" };
    }
    if (getScriptWindowById(windowId)) {
      return { ok: false, reason: "window id already exists" };
    }
    const win = document.createElement("div");
    win.id = windowId;
    win.className = "window app-window theme-terminal";
    win.dataset.appId = `script-${windowId}`;
    win.style.position = "absolute";
    win.style.display = "block";
    win.style.left = "120px";
    win.style.top = "120px";
    win.style.width = "420px";
    win.style.minHeight = "180px";
    const safeTitle = titleText || windowId;
    win.innerHTML = `
    <div class="title-bar">
      <div class="title-bar-text">
        <span>${safeTitle}</span>
      </div>
      <div class="title-bar-controls">
        <button class="btn-close" aria-label="Close"></button>
      </div>
    </div>
    <div class="window-body script-window-body"></div>
  `;
    desktop.appendChild(win);
    attachWindowBehavior(win);
    openWindow(windowId);
    return { ok: true, window: win };
  }
  function setScriptWindowHtml(windowId, htmlContent) {
    const win = getScriptWindowById(windowId);
    if (!win) {
      return { ok: false, reason: "window not found" };
    }
    const body = win.querySelector(".window-body");
    if (!body) {
      return { ok: false, reason: "window body not found" };
    }
    body.innerHTML = htmlContent;
    return { ok: true };
  }
  function setScriptWindowTitle(windowId, titleText) {
    const win = getScriptWindowById(windowId);
    if (!win) {
      return { ok: false, reason: "window not found" };
    }
    const titleEl = win.querySelector(".title-bar-text span");
    if (!titleEl) {
      return { ok: false, reason: "title element not found" };
    }
    titleEl.textContent = titleText;
    return { ok: true };
  }
  function removeScriptWindow(windowId) {
    const win = getScriptWindowById(windowId);
    if (!win) {
      return { ok: false, reason: "window not found" };
    }
    win.remove();
    return { ok: true };
  }
  async function runExecutableScript(commandToken, scriptContent, args = []) {
    const lines = scriptContent.split("\n").map((line) => line.trim()).filter((line) => line && !line.startsWith("#"));
    if (!lines.length) {
      appendTerminalLine(`${commandToken}: script is empty`);
      return;
    }
    const labels = {};
    lines.forEach((line, index) => {
      if (line.startsWith(":")) {
        labels[normalizeScriptLabel(line.slice(1))] = index;
        return;
      }
      if (line.toLowerCase().startsWith("label ")) {
        labels[normalizeScriptLabel(line.slice(6))] = index;
      }
    });
    const scriptContext = {
      argc: String(args.length),
      "*": args.join(" "),
      script: commandToken
    };
    args.forEach((value, index) => {
      scriptContext[String(index + 1)] = value;
    });
    scriptExecutionDepth += 1;
    try {
      let pointer = 0;
      while (pointer < lines.length) {
        const line = lines[pointer];
        if (line.startsWith(":") || line.toLowerCase().startsWith("label ")) {
          pointer += 1;
          continue;
        }
        const expandedLine = substituteScriptVars(line, scriptContext);
        const tokens = parseTokens(expandedLine);
        const directive = (tokens[0] || "").toLowerCase();
        if (directive === "set") {
          if (tokens.length < 3) {
            appendTerminalLine(`${commandToken}: set usage -> set <name> <value...>`, "terminal-error");
            break;
          }
          scriptContext[tokens[1]] = tokens.slice(2).join(" ");
          pointer += 1;
          continue;
        }
        if (directive === "add") {
          if (tokens.length < 3) {
            appendTerminalLine(`${commandToken}: add usage -> add <name> <number>`, "terminal-error");
            break;
          }
          const key = tokens[1];
          const base = Number(scriptContext[key] || "0");
          const delta = Number(tokens[2]);
          if (!Number.isFinite(base) || !Number.isFinite(delta)) {
            appendTerminalLine(`${commandToken}: add requires numeric values`, "terminal-error");
            break;
          }
          scriptContext[key] = String(base + delta);
          pointer += 1;
          continue;
        }
        if (directive === "goto") {
          const labelName = normalizeScriptLabel(tokens[1]);
          if (!labelName || labels[labelName] === void 0) {
            appendTerminalLine(`${commandToken}: goto target not found: ${tokens[1] || ""}`, "terminal-error");
            break;
          }
          pointer = labels[labelName];
          continue;
        }
        if (directive === "ifeq" || directive === "ifneq") {
          const validSyntax = tokens.length >= 5 && tokens[3].toLowerCase() === "goto";
          if (!validSyntax) {
            appendTerminalLine(`${commandToken}: ${directive} usage -> ${directive} <left> <right> goto <label>`, "terminal-error");
            break;
          }
          const isEqual = tokens[1] === tokens[2];
          const shouldJump = directive === "ifeq" ? isEqual : !isEqual;
          if (shouldJump) {
            const labelName = normalizeScriptLabel(tokens[4]);
            if (labels[labelName] === void 0) {
              appendTerminalLine(`${commandToken}: goto target not found: ${tokens[4]}`, "terminal-error");
              break;
            }
            pointer = labels[labelName];
            continue;
          }
          pointer += 1;
          continue;
        }
        if (directive === "win.create") {
          if (tokens.length < 3) {
            appendTerminalLine(`${commandToken}: win.create usage -> win.create <id> <title...>`, "terminal-error");
            break;
          }
          const result = createScriptWindow(tokens[1], tokens.slice(2).join(" "));
          if (!result.ok) {
            appendTerminalLine(`${commandToken}: win.create failed: ${result.reason}`, "terminal-error");
            break;
          }
          pointer += 1;
          continue;
        }
        if (directive === "win.html") {
          if (tokens.length < 3) {
            appendTerminalLine(`${commandToken}: win.html usage -> win.html <id> <html...>`, "terminal-error");
            break;
          }
          const result = setScriptWindowHtml(tokens[1], tokens.slice(2).join(" "));
          if (!result.ok) {
            appendTerminalLine(`${commandToken}: win.html failed: ${result.reason}`, "terminal-error");
            break;
          }
          pointer += 1;
          continue;
        }
        if (directive === "win.title") {
          if (tokens.length < 3) {
            appendTerminalLine(`${commandToken}: win.title usage -> win.title <id> <title...>`, "terminal-error");
            break;
          }
          const result = setScriptWindowTitle(tokens[1], tokens.slice(2).join(" "));
          if (!result.ok) {
            appendTerminalLine(`${commandToken}: win.title failed: ${result.reason}`, "terminal-error");
            break;
          }
          pointer += 1;
          continue;
        }
        if (directive === "win.open") {
          if (tokens.length < 2) {
            appendTerminalLine(`${commandToken}: win.open usage -> win.open <id>`, "terminal-error");
            break;
          }
          const win = getScriptWindowById(tokens[1]);
          if (!win) {
            appendTerminalLine(`${commandToken}: win.open failed: window not found`, "terminal-error");
            break;
          }
          openWindow(tokens[1]);
          pointer += 1;
          continue;
        }
        if (directive === "win.close") {
          if (tokens.length < 2) {
            appendTerminalLine(`${commandToken}: win.close usage -> win.close <id>`, "terminal-error");
            break;
          }
          const win = getScriptWindowById(tokens[1]);
          if (!win) {
            appendTerminalLine(`${commandToken}: win.close failed: window not found`, "terminal-error");
            break;
          }
          closeWindow(tokens[1]);
          pointer += 1;
          continue;
        }
        if (directive === "win.remove") {
          if (tokens.length < 2) {
            appendTerminalLine(`${commandToken}: win.remove usage -> win.remove <id>`, "terminal-error");
            break;
          }
          const result = removeScriptWindow(tokens[1]);
          if (!result.ok) {
            appendTerminalLine(`${commandToken}: win.remove failed: ${result.reason}`, "terminal-error");
            break;
          }
          pointer += 1;
          continue;
        }
        if (directive === "pick.file") {
          if (tokens.length < 2) {
            appendTerminalLine(`${commandToken}: pick.file usage -> pick.file <varName> [startPath] [open-file|save-file]`, "terminal-error");
            break;
          }
          const varName = tokens[1];
          const startPath = tokens[2] || scriptContext[varName] || pathToUnix(state.currentPath);
          const mode = tokens[3] === "save-file" ? "save-file" : "open-file";
          const picked = await showFilePicker({
            title: "Script File Picker",
            message: `Pick a path for ${varName}`,
            startPath,
            mode
          });
          scriptContext[varName] = picked || "";
          pointer += 1;
          continue;
        }
        runTerminalCommand(expandedLine, { fromScript: true });
        pointer += 1;
      }
    } finally {
      scriptExecutionDepth -= 1;
    }
  }
  function tryRunExecutable(commandToken, args = []) {
    const result = resolveExecutableNode(commandToken);
    if (!result.shouldHandle) {
      return false;
    }
    switch (result.status) {
      case "missing":
        appendTerminalLine(`${commandToken}: No such file or directory`, "terminal-error");
        return true;
      case "not-file":
        appendTerminalLine(`${commandToken}: Is a directory`, "terminal-error");
        return true;
      case "not-executable":
        appendTerminalLine(`${commandToken}: Permission denied`, "terminal-error");
        return true;
      case "invalid-target":
        appendTerminalLine(`${commandToken}: invalid executable target`, "terminal-error");
        return true;
      case "builtin":
        if (!dispatchBuiltinCommand(result.builtinCommand, args)) {
          appendTerminalLine(`${commandToken}: invalid builtin target`, "terminal-error");
        }
        return true;
      case "app":
        launchAppById(result.app.id);
        appendTerminalLine(`launched ${result.app.title}`);
        return true;
      case "script":
        runExecutableScript(commandToken, result.scriptContent || "", args).catch((error) => {
          appendTerminalLine(`${commandToken}: script error: ${(error == null ? void 0 : error.message) || "unknown error"}`, "terminal-error");
        });
        return true;
      default:
        return false;
    }
  }
  function dispatchBuiltinCommand(command, args) {
    switch (command) {
      case "help":
        cmdHelp();
        return true;
      case "clear":
      case "cls":
        clearTerminal();
        return true;
      case "exit":
        closeWindow("cmd");
        return true;
      case "pwd":
        appendTerminalLine(pathToUnix(state.currentPath));
        return true;
      case "ls":
        cmdLs(args);
        return true;
      case "cd":
        cmdCd(args);
        return true;
      case "cat":
        cmdCat(args);
        return true;
      case "touch":
        cmdTouch(args);
        return true;
      case "mkdir":
        cmdMkdir(args);
        return true;
      case "rm":
        cmdRm(args);
        return true;
      case "cp":
        cmdCp(args);
        return true;
      case "mv":
        cmdMv(args);
        return true;
      case "echo":
        cmdEcho(args);
        return true;
      case "history":
        cmdShowHistory();
        return true;
      case "nano":
        cmdNano(args);
        return true;
      case "download":
        cmdDownload(args);
        return true;
      case "resetfs":
      case "formatfs":
        cmdResetFs();
        return true;
      case "tree":
        cmdTree(args);
        return true;
      case "head":
        cmdHead(args);
        return true;
      case "tail":
        cmdTail(args);
        return true;
      case "grep":
        cmdGrep(args);
        return true;
      case "wc":
        cmdWc(args);
        return true;
      case "which":
        cmdWhich(args);
        return true;
      case "man":
        cmdMan(args);
        return true;
      case "uname":
        if (args[0] === "-a") {
          appendTerminalLine(`${terminalState.osName} ${terminalState.hostname} ${terminalState.kernel} ${terminalState.shellName}`);
        } else {
          appendTerminalLine(terminalState.osName);
        }
        return true;
      case "whoami":
        appendTerminalLine(terminalState.user);
        return true;
      case "id":
        appendTerminalLine(`uid=1000(${terminalState.user}) gid=1000(${terminalState.user}) groups=1000(${terminalState.user})`);
        return true;
      case "date":
        appendTerminalLine((/* @__PURE__ */ new Date()).toString());
        return true;
      case "ps":
        appendTerminalBlock([
          "  PID TTY          TIME CMD",
          ` 1001 pts/0    00:00:00 ${terminalState.shellName}`,
          " 1024 pts/0    00:00:00 web-desktop"
        ]);
        return true;
      case "neofetch":
      case "fastfetch":
        renderFetch();
        return true;
      case "browser":
        cmdBrowser(args);
        return true;
      case "open":
        cmdOpen(args);
        return true;
      case "owo":
        appendTerminalLine("Type help to see available commands.");
        return true;
      default:
        return false;
    }
  }
  function cmdLs(args) {
    let showAll = false;
    let longFormat = false;
    const targets = [];
    args.forEach((arg) => {
      if (arg.startsWith("-") && arg.length > 1) {
        arg.slice(1).split("").forEach((flag) => {
          if (flag === "a") {
            showAll = true;
          } else if (flag === "l") {
            longFormat = true;
          } else {
            appendTerminalLine(`ls: invalid option -- '${flag}'`, "terminal-error");
          }
        });
      } else {
        targets.push(arg);
      }
    });
    const resolvedTargets = targets.length ? targets : ["."];
    resolvedTargets.forEach((target, index) => {
      const targetPath = normalizePath(target, state.currentPath);
      const node = getNode(targetPath);
      if (!node) {
        appendTerminalLine(`ls: cannot access '${target}': No such file or directory`, "terminal-error");
        return;
      }
      if (resolvedTargets.length > 1) {
        appendTerminalLine(`${target}:`);
      }
      if (node.type !== "dir") {
        appendTerminalLine(longFormat ? formatLsLong(getBasename(targetPath), node) : getBasename(targetPath));
      } else {
        const entries = Object.entries(node.children || {}).filter(([name]) => showAll || !name.startsWith(".")).sort(([a], [b]) => a.localeCompare(b));
        if (!entries.length) {
          appendTerminalLine("(empty)");
        } else if (longFormat) {
          entries.forEach(([name, child]) => {
            appendTerminalLine(formatLsLong(name, child));
          });
        } else {
          appendTerminalLine(entries.map(([name]) => name).join("  "));
        }
      }
      if (index < resolvedTargets.length - 1) {
        appendTerminalLine("");
      }
    });
  }
  function cmdCd(args) {
    const target = args[0] || "~";
    if (target === "-") {
      const nextPath = [...state.previousPath];
      state.previousPath = [...state.currentPath];
      state.currentPath = nextPath;
      ensurePrompt();
      appendTerminalLine(pathToUnix(state.currentPath));
      return;
    }
    const targetPath = normalizePath(target, state.currentPath);
    const node = getNode(targetPath);
    if (!node || node.type !== "dir") {
      appendTerminalLine(`cd: no such file or directory: ${target}`, "terminal-error");
      return;
    }
    state.previousPath = [...state.currentPath];
    state.currentPath = targetPath;
    ensurePrompt();
  }
  function cmdCat(args) {
    if (!args.length) {
      appendTerminalLine("cat: missing file operand", "terminal-error");
      return;
    }
    args.forEach((target) => {
      const targetPath = normalizePath(target, state.currentPath);
      const node = getNode(targetPath);
      if (!node) {
        appendTerminalLine(`cat: ${target}: No such file or directory`, "terminal-error");
        return;
      }
      if (node.type !== "file") {
        appendTerminalLine(`cat: ${target}: Is a directory`, "terminal-error");
        return;
      }
      appendTerminalBlock((node.content || "").split("\n"));
    });
  }
  function cmdTouch(args) {
    if (!args.length) {
      appendTerminalLine("touch: missing file operand", "terminal-error");
      return;
    }
    let changed = false;
    args.forEach((target) => {
      const targetPath = normalizePath(target, state.currentPath);
      const parentInfo = getParent(targetPath);
      if (!parentInfo || !parentInfo.parentNode || parentInfo.parentNode.type !== "dir") {
        appendTerminalLine(`touch: cannot touch '${target}': No such file or directory`, "terminal-error");
        return;
      }
      const existing = parentInfo.parentNode.children[parentInfo.leaf];
      if (!existing) {
        parentInfo.parentNode.children[parentInfo.leaf] = { type: "file", content: "" };
        changed = true;
      }
    });
    if (changed) {
      saveFsState();
    }
  }
  function cmdMkdir(args) {
    if (!args.length) {
      appendTerminalLine("mkdir: missing operand", "terminal-error");
      return;
    }
    const recursive = args.includes("-p");
    const targets = args.filter((arg) => arg !== "-p");
    if (!targets.length) {
      appendTerminalLine("mkdir: missing operand", "terminal-error");
      return;
    }
    let changed = false;
    targets.forEach((target) => {
      const targetPath = normalizePath(target, state.currentPath);
      if (!recursive) {
        const parentInfo = getParent(targetPath);
        if (!parentInfo || !parentInfo.parentNode || parentInfo.parentNode.type !== "dir") {
          appendTerminalLine(`mkdir: cannot create directory '${target}': No such file or directory`, "terminal-error");
          return;
        }
        if (parentInfo.parentNode.children[parentInfo.leaf]) {
          appendTerminalLine(`mkdir: cannot create directory '${target}': File exists`, "terminal-error");
          return;
        }
        parentInfo.parentNode.children[parentInfo.leaf] = { type: "dir", children: {} };
        changed = true;
        return;
      }
      let cursor = getNode([]);
      let valid = true;
      targetPath.forEach((part) => {
        if (!cursor.children) {
          valid = false;
          return;
        }
        if (!cursor.children[part]) {
          cursor.children[part] = { type: "dir", children: {} };
          changed = true;
        }
        if (cursor.children[part].type !== "dir") {
          appendTerminalLine(`mkdir: cannot create directory '${target}': Not a directory`, "terminal-error");
          valid = false;
          return;
        }
        cursor = cursor.children[part];
      });
      if (!valid) {
        return;
      }
    });
    if (changed) {
      saveFsState();
    }
  }
  function cmdRm(args) {
    if (!args.length) {
      appendTerminalLine("rm: missing operand", "terminal-error");
      return;
    }
    let recursive = false;
    let force = false;
    const targets = [];
    args.forEach((arg) => {
      if (arg.startsWith("-") && arg.length > 1) {
        arg.slice(1).split("").forEach((flag) => {
          if (flag === "r" || flag === "R") {
            recursive = true;
          } else if (flag === "f") {
            force = true;
          } else {
            appendTerminalLine(`rm: invalid option -- '${flag}'`, "terminal-error");
          }
        });
      } else {
        targets.push(arg);
      }
    });
    if (!targets.length) {
      appendTerminalLine("rm: missing operand", "terminal-error");
      return;
    }
    let changed = false;
    targets.forEach((targetArg) => {
      const targetPath = normalizePath(targetArg, state.currentPath);
      const parentInfo = getParent(targetPath);
      if (!parentInfo || !parentInfo.parentNode || !parentInfo.parentNode.children[parentInfo.leaf]) {
        if (!force) {
          appendTerminalLine(`rm: cannot remove '${targetArg}': No such file or directory`, "terminal-error");
        }
        return;
      }
      const node = parentInfo.parentNode.children[parentInfo.leaf];
      if (node.type === "dir" && Object.keys(node.children).length > 0 && !recursive) {
        appendTerminalLine(`rm: cannot remove '${targetArg}': Is a directory`, "terminal-error");
        return;
      }
      delete parentInfo.parentNode.children[parentInfo.leaf];
      changed = true;
    });
    if (changed) {
      saveFsState();
    }
  }
  function cmdCp(args) {
    const recursive = args.includes("-r") || args.includes("-R");
    const filtered = args.filter((arg) => arg !== "-r" && arg !== "-R");
    if (filtered.length < 2) {
      appendTerminalLine("cp: missing file operand", "terminal-error");
      return;
    }
    const [srcArg, destArg] = filtered;
    const srcPath = normalizePath(srcArg, state.currentPath);
    const srcNode = getNode(srcPath);
    if (!srcNode) {
      appendTerminalLine(`cp: cannot stat '${srcArg}': No such file or directory`, "terminal-error");
      return;
    }
    if (srcNode.type === "dir" && !recursive) {
      appendTerminalLine(`cp: -r not specified; omitting directory '${srcArg}'`, "terminal-error");
      return;
    }
    let destPath = normalizePath(destArg, state.currentPath);
    const destNode = getNode(destPath);
    if (destNode && destNode.type === "dir") {
      destPath = [...destPath, getBasename(srcPath)];
    }
    const destParent = getParent(destPath);
    if (!destParent || !destParent.parentNode || destParent.parentNode.type !== "dir") {
      appendTerminalLine(`cp: cannot create regular file '${destArg}': No such file or directory`, "terminal-error");
      return;
    }
    destParent.parentNode.children[destParent.leaf] = cloneNode(srcNode);
    saveFsState();
  }
  function cmdMv(args) {
    if (args.length < 2) {
      appendTerminalLine("mv: missing file operand", "terminal-error");
      return;
    }
    const [srcArg, destArg] = args;
    const srcPath = normalizePath(srcArg, state.currentPath);
    const srcParent = getParent(srcPath);
    const srcNode = getNode(srcPath);
    if (!srcNode || !srcParent || !srcParent.parentNode) {
      appendTerminalLine(`mv: cannot stat '${srcArg}': No such file or directory`, "terminal-error");
      return;
    }
    let destPath = normalizePath(destArg, state.currentPath);
    const destNode = getNode(destPath);
    if (destNode && destNode.type === "dir") {
      destPath = [...destPath, getBasename(srcPath)];
    }
    const destParent = getParent(destPath);
    if (!destParent || !destParent.parentNode || destParent.parentNode.type !== "dir") {
      appendTerminalLine(`mv: cannot move '${srcArg}' to '${destArg}': No such file or directory`, "terminal-error");
      return;
    }
    destParent.parentNode.children[destParent.leaf] = srcNode;
    delete srcParent.parentNode.children[srcParent.leaf];
    saveFsState();
  }
  function cmdEcho(args) {
    if (!args.length) {
      appendTerminalLine("");
      return;
    }
    const redirIndex = args.findIndex((arg) => arg === ">" || arg === ">>");
    let textArgs = args;
    let redirMode = null;
    let redirPathArg = null;
    if (redirIndex >= 0) {
      redirMode = args[redirIndex];
      redirPathArg = args[redirIndex + 1];
      textArgs = args.slice(0, redirIndex);
      if (!redirPathArg) {
        appendTerminalLine("echo: redirection requires a target file", "terminal-error");
        return;
      }
    }
    const text = expandEnvVars(textArgs.join(" "));
    if (!redirMode) {
      appendTerminalLine(text);
      return;
    }
    const redirPath = normalizePath(redirPathArg, state.currentPath);
    const parentInfo = getParent(redirPath);
    if (!parentInfo || !parentInfo.parentNode || parentInfo.parentNode.type !== "dir") {
      appendTerminalLine(`echo: ${redirPathArg}: No such file or directory`, "terminal-error");
      return;
    }
    const existing = parentInfo.parentNode.children[parentInfo.leaf];
    if (existing && existing.type === "dir") {
      appendTerminalLine(`echo: ${redirPathArg}: Is a directory`, "terminal-error");
      return;
    }
    if (!existing) {
      parentInfo.parentNode.children[parentInfo.leaf] = { type: "file", content: "" };
    }
    if (redirMode === ">>") {
      parentInfo.parentNode.children[parentInfo.leaf].content += `${text}
`;
    } else {
      parentInfo.parentNode.children[parentInfo.leaf].content = `${text}
`;
    }
    saveFsState();
  }
  function cmdNano(args) {
    const target = args[0];
    if (!target) {
      appendTerminalLine("nano: missing file operand", "terminal-error");
      return;
    }
    const targetPath = normalizePath(target, state.currentPath);
    const parentInfo = getParent(targetPath);
    if (!parentInfo || !parentInfo.parentNode || parentInfo.parentNode.type !== "dir") {
      appendTerminalLine(`nano: ${target}: No such file or directory`, "terminal-error");
      return;
    }
    const existing = getNode(targetPath);
    if (existing && existing.type === "dir") {
      appendTerminalLine(`nano: ${target}: Is a directory`, "terminal-error");
      return;
    }
    if (!existing) {
      parentInfo.parentNode.children[parentInfo.leaf] = { type: "file", content: "" };
      saveFsState();
    }
    openNanoEditor(targetPath);
  }
  function cmdDownload(args) {
    const target = args[0];
    const asName = args[1];
    if (!target) {
      appendTerminalLine("download: usage: download <file> [as-name]", "terminal-error");
      return;
    }
    const targetPath = normalizePath(target, state.currentPath);
    const node = getNode(targetPath);
    if (!node) {
      appendTerminalLine(`download: ${target}: No such file or directory`, "terminal-error");
      return;
    }
    if (node.type !== "file") {
      appendTerminalLine(`download: ${target}: Is a directory`, "terminal-error");
      return;
    }
    const filename = asName || getBasename(targetPath) || "download.txt";
    const blob = new Blob([node.content || ""], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = filename;
    anchor.style.display = "none";
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    setTimeout(() => URL.revokeObjectURL(url), 0);
    appendTerminalLine(`downloaded ${filename}`);
  }
  function cmdResetFs() {
    if (nanoOpen) {
      closeNanoEditor();
    }
    clearTerminal();
    resetFsState();
    state.currentPath = ["home", "lucy", "Desktop"];
    state.previousPath = ["home", "lucy", "Desktop"];
    state.history = [];
    state.historyIndex = -1;
    ensurePrompt();
    appendTerminalLine("filesystem reset: mock disk restored to defaults");
  }
  function cmdShowHistory() {
    if (!state.history.length) {
      appendTerminalLine("history is empty");
      return;
    }
    state.history.forEach((entry, index) => {
      appendTerminalLine(`${String(index + 1).padStart(4, " ")}  ${entry}`);
    });
  }
  function cmdTree(args) {
    const target = args[0] || ".";
    const targetPath = normalizePath(target, state.currentPath);
    const root = getNode(targetPath);
    if (!root) {
      appendTerminalLine(`tree: ${target}: No such file or directory`, "terminal-error");
      return;
    }
    appendTerminalLine(pathToPromptPath(targetPath, HOME_PATH));
    function walk(node, prefix) {
      if (node.type !== "dir") {
        return;
      }
      const entries = Object.entries(node.children || {}).sort(([a], [b]) => a.localeCompare(b));
      entries.forEach(([name, child], idx) => {
        const isLast = idx === entries.length - 1;
        appendTerminalLine(`${prefix}${isLast ? "\u2514\u2500\u2500 " : "\u251C\u2500\u2500 "}${name}`);
        if (child.type === "dir") {
          walk(child, `${prefix}${isLast ? "    " : "\u2502   "}`);
        }
      });
    }
    walk(root, "");
  }
  function cmdHead(args) {
    let lines = 10;
    let fileArg = args[0];
    if (args[0] === "-n") {
      lines = Math.max(1, parseInt(args[1], 10) || 10);
      fileArg = args[2];
    }
    if (!fileArg) {
      appendTerminalLine("head: missing file operand", "terminal-error");
      return;
    }
    const node = getNode(normalizePath(fileArg, state.currentPath));
    if (!node || node.type !== "file") {
      appendTerminalLine(`head: cannot open '${fileArg}'`, "terminal-error");
      return;
    }
    appendTerminalBlock((node.content || "").split("\n").slice(0, lines));
  }
  function cmdTail(args) {
    let lines = 10;
    let fileArg = args[0];
    if (args[0] === "-n") {
      lines = Math.max(1, parseInt(args[1], 10) || 10);
      fileArg = args[2];
    }
    if (!fileArg) {
      appendTerminalLine("tail: missing file operand", "terminal-error");
      return;
    }
    const node = getNode(normalizePath(fileArg, state.currentPath));
    if (!node || node.type !== "file") {
      appendTerminalLine(`tail: cannot open '${fileArg}'`, "terminal-error");
      return;
    }
    const contentLines = (node.content || "").split("\n");
    appendTerminalBlock(contentLines.slice(Math.max(0, contentLines.length - lines)));
  }
  function cmdGrep(args) {
    let ignoreCase = false;
    let showLineNumbers = false;
    const filtered = [];
    args.forEach((arg) => {
      if (arg === "-i") {
        ignoreCase = true;
      } else if (arg === "-n") {
        showLineNumbers = true;
      } else {
        filtered.push(arg);
      }
    });
    const pattern = filtered[0];
    const files = filtered.slice(1);
    if (!pattern || !files.length) {
      appendTerminalLine("grep: usage: grep [-in] <pattern> <file...>", "terminal-error");
      return;
    }
    const needle = ignoreCase ? pattern.toLowerCase() : pattern;
    const multi = files.length > 1;
    files.forEach((file) => {
      const node = getNode(normalizePath(file, state.currentPath));
      if (!node || node.type !== "file") {
        appendTerminalLine(`grep: ${file}: No such file`, "terminal-error");
        return;
      }
      (node.content || "").split("\n").forEach((line, idx) => {
        const candidate = ignoreCase ? line.toLowerCase() : line;
        if (!candidate.includes(needle)) {
          return;
        }
        const prefixParts = [];
        if (multi) {
          prefixParts.push(file);
        }
        if (showLineNumbers) {
          prefixParts.push(String(idx + 1));
        }
        const prefix = prefixParts.length ? `${prefixParts.join(":")}:` : "";
        appendTerminalLine(`${prefix}${line}`);
      });
    });
  }
  function cmdWc(args) {
    if (!args.length) {
      appendTerminalLine("wc: missing file operand", "terminal-error");
      return;
    }
    args.forEach((file) => {
      const node = getNode(normalizePath(file, state.currentPath));
      if (!node || node.type !== "file") {
        appendTerminalLine(`wc: ${file}: No such file`, "terminal-error");
        return;
      }
      const content = node.content || "";
      const lineCount = content ? content.split("\n").length : 0;
      const words = content.trim() ? content.trim().split(/\s+/).length : 0;
      const bytes = content.length;
      appendTerminalLine(`${String(lineCount).padStart(6, " ")}${String(words).padStart(8, " ")}${String(bytes).padStart(8, " ")} ${file}`);
    });
  }
  function cmdBrowser(args) {
    const target = args[0];
    if (!target) {
      openBrowserWindow();
      appendTerminalLine("browser opened");
      return;
    }
    const ok = navigateBrowserToUrl(target);
    if (!ok) {
      appendTerminalLine(`browser: invalid URL: ${target}`, "terminal-error");
      return;
    }
    appendTerminalLine(`browser opened ${target}`);
  }
  function cmdOpen(args) {
    const target = args[0];
    if (!target) {
      appendTerminalLine("open: usage: open <url>", "terminal-error");
      return;
    }
    const ok = navigateBrowserToUrl(target);
    if (!ok) {
      appendTerminalLine(`open: invalid URL: ${target}`, "terminal-error");
      return;
    }
    appendTerminalLine(`opened ${target}`);
  }
  function cmdWhich(args) {
    const aliases = {
      ll: "ls -la",
      la: "ls -a"
    };
    if (!args.length) {
      appendTerminalLine("which: usage: which <command>", "terminal-error");
      return;
    }
    args.forEach((name) => {
      if (aliases[name]) {
        appendTerminalLine(`${name}: aliased to ${aliases[name]}`);
      } else {
        const result = resolveExecutableNode(name);
        if (result.shouldHandle && (result.status === "app" || result.status === "builtin" || result.status === "script")) {
          appendTerminalLine(pathToUnix(result.resolvedPath || []));
        } else if (BUILTIN_COMMANDS.includes(name)) {
          appendTerminalLine(`/bin/${name}`);
        } else {
          appendTerminalLine(`${name} not found`, "terminal-error");
        }
      }
    });
  }
  function cmdMan(args) {
    const topic = args[0];
    if (!topic) {
      appendTerminalLine("What manual page do you want?", "terminal-error");
      return;
    }
    const pages = {
      ls: "ls - list directory contents\nusage: ls [-la] [path]",
      cd: "cd - change directory\nusage: cd [path|-]",
      mkdir: "mkdir - make directories\nusage: mkdir [-p] <dir...>",
      rm: "rm - remove files or directories\nusage: rm [-rf] <path...>",
      grep: "grep - print matching lines\nusage: grep [-in] <pattern> <file...>",
      wc: "wc - count lines, words, and bytes\nusage: wc <file...>",
      browser: "browser - open or focus Browser app\nusage: browser [url]",
      open: "open - open URL in Browser app\nusage: open <url>",
      download: "download - save a mock filesystem file to your real downloads\nusage: download <file> [as-name]",
      exec: "exec - run executable file nodes\nusage: ./<name>, /bin/<name>, or bare command via $PATH\nnotes: app launchers need appId metadata; builtin nodes use builtinCommand metadata; script files execute non-empty non-comment lines",
      scripts: "scripts - script language quick reference\nvariables: set <name> <value...>, add <name> <number>\nflow: :label or label <name>, goto <label>, ifeq <left> <right> goto <label>, ifneq <left> <right> goto <label>\nfile picker: pick.file <varName> [startPath] [open-file|save-file]\nwindow/ui: win.create <id> <title...>, win.html <id> <html...>, win.title <id> <title...>, win.open <id>, win.close <id>, win.remove <id>\nargs: $1..$N, $argc, $*\nlimits: none (scripts run until completion or explicit stop condition)\nusage: create executable file and run ./file <args...>",
      history: "history - show command history\nusage: history",
      nano: "nano - open mock nano editor\nusage: nano <file>\nkeys: ^O/^S save, ^X exit",
      resetfs: "resetfs - restore mock filesystem defaults\nusage: resetfs",
      formatfs: "formatfs - restore mock filesystem defaults\nusage: formatfs"
    };
    if (!pages[topic]) {
      appendTerminalLine(`No manual entry for ${topic}`, "terminal-error");
      return;
    }
    appendTerminalBlock(pages[topic].split("\n"));
  }
  function renderFetch() {
    const now = (/* @__PURE__ */ new Date()).toLocaleTimeString();
    appendTerminalBlock([
      `      .--.      ${terminalState.user}@${terminalState.hostname}`,
      "   .-(    ).    -------------",
      `  (___.__)__)   OS: ${terminalState.osName}`,
      `               Host: ${terminalState.hostname}`,
      `               Kernel: ${terminalState.kernel}`,
      `               Shell: ${terminalState.shellName}`,
      `               Time: ${now}`,
      "               Uptime: 1d 2h",
      `               Tip: ${terminalTips[Math.floor(Math.random() * terminalTips.length)]}`
    ], "terminal-fetch");
  }
  function runTerminalCommand(input, options = {}) {
    const { fromScript = false } = options;
    const trimmed = input.trim();
    if (!trimmed) {
      return;
    }
    const aliases = {
      ll: "ls -la",
      la: "ls -a"
    };
    const commands = splitByOperator(trimmed, ";");
    commands.forEach((commandLine) => {
      if (!fromScript) {
        appendTerminalLine(`${pathToPrompt(terminalState.user, terminalState.hostname, state.currentPath, HOME_PATH)} ${commandLine}`, "terminal-prompt");
        state.history.push(commandLine);
        state.historyIndex = state.history.length;
      }
      const tokens = parseTokens(commandLine);
      const commandName = (tokens[0] || "").toLowerCase();
      const aliasExpansion = aliases[commandName];
      const expandedTokens = aliasExpansion ? [...parseTokens(aliasExpansion), ...tokens.slice(1)] : tokens;
      const command = (expandedTokens[0] || "").toLowerCase();
      const args = expandedTokens.slice(1);
      if (dispatchBuiltinCommand(command, args)) {
        return;
      }
      if (!tryRunExecutable(command, args)) {
        appendTerminalLine(`${command}: command not found`, "terminal-error");
      }
    });
    ensurePrompt();
    scrollTerminalToBottom();
  }
  function setupTerminal() {
    const { cmdInput } = elements;
    if (!cmdInput) {
      return;
    }
    appendTerminalLine(`GNU ${terminalState.shellName}, version 5.2.0(1)-release`, "terminal-banner");
    appendTerminalLine(`Welcome ${terminalState.user}. Type 'help' for available commands.`, "terminal-banner");
    appendTerminalLine("This is a safe in-browser shell simulation.", "terminal-banner");
    ensurePrompt();
    focusTerminalInput();
    cmdInput.addEventListener("keydown", (event) => {
      if (nanoOpen) {
        return;
      }
      if (event.key === "Enter") {
        runTerminalCommand(cmdInput.value);
        cmdInput.value = "";
        return;
      }
      if (event.key === "ArrowUp") {
        event.preventDefault();
        if (!state.history.length) {
          return;
        }
        state.historyIndex = Math.max(0, state.historyIndex - 1);
        cmdInput.value = state.history[state.historyIndex] || "";
      }
      if (event.key === "ArrowDown") {
        event.preventDefault();
        if (!state.history.length) {
          return;
        }
        state.historyIndex = Math.min(state.history.length, state.historyIndex + 1);
        cmdInput.value = state.history[state.historyIndex] || "";
      }
    });
  }

  // js/responsive.js
  var MOBILE_START_WINDOW = "windowIntro";
  function setupResponsiveMode() {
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
      getAllWindows().filter((win) => win.id !== MOBILE_START_WINDOW && window.getComputedStyle(win).display !== "none").forEach((win) => closeWindow(win.id));
      applyMobileWindowLayout();
    }
  }
  function setupGlobalKeys() {
    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape" && state.startMenuOpen) {
        toggleStartMenu(false);
      }
    });
  }

  // js/init.js
  function hideBootArtifacts() {
    const hideBootScreen = () => {
      try {
        const bsod = document.getElementById("bsod");
        const boot = document.getElementById("boot-screen");
        if (bsod) {
          bsod.style.setProperty("display", "none", "important");
        }
        if (boot) {
          boot.style.setProperty("display", "none", "important");
        }
        console.log("Boot screen hidden");
      } catch (error) {
        console.error("Error hiding boot artifacts:", error);
      }
    };
    setTimeout(hideBootScreen, BOOT_MS || 600);
    setTimeout(hideBootScreen, 2e3);
  }
  function init() {
    console.log("Init started");
    try {
      hideBootArtifacts();
      console.log("Boot artifacts hidden");
    } catch (e) {
      console.error("Failed to hide boot artifacts:", e);
    }
    try {
      loadFsState();
      console.log("Filesystem state loaded");
    } catch (e) {
      console.error("Failed to load filesystem state:", e);
    }
    try {
      setWindowHooks({
        onTerminalOpen: () => focusTerminalInput(),
        onProjectsOpen: () => loadGitHubProjects(),
        onExplorerOpen: () => refreshExplorerWindow(),
        onBrowserOpen: () => {
          const browserAddress = elements.browserAddress;
          if (!browserAddress) {
            return;
          }
          setTimeout(() => {
            browserAddress.focus();
            browserAddress.select();
          }, 0);
        }
      });
      console.log("Window hooks set");
    } catch (e) {
      console.error("Failed to set window hooks:", e);
    }
    try {
      renderDesktopIcons();
      console.log("Desktop icons rendered");
    } catch (e) {
      console.error("Failed to render desktop icons:", e);
    }
    try {
      renderStartMenuItems();
      console.log("Start menu items rendered");
    } catch (e) {
      console.error("Failed to render start menu items:", e);
    }
    try {
      setupWindowButtons();
      console.log("Window buttons setup");
    } catch (e) {
      console.error("Failed to setup window buttons:", e);
    }
    try {
      setupTerminal();
      console.log("Terminal setup");
    } catch (e) {
      console.error("Failed to setup terminal:", e);
    }
    try {
      setupStartMenu();
      console.log("Start menu setup");
    } catch (e) {
      console.error("Failed to setup start menu:", e);
    }
    try {
      setupAudioPlayer();
      console.log("Audio player setup");
    } catch (e) {
      console.error("Failed to setup audio player:", e);
    }
    try {
      setupLinks();
      console.log("Links setup");
    } catch (e) {
      console.error("Failed to setup links:", e);
    }
    try {
      setupProjectsWindow();
      console.log("Projects window setup");
    } catch (e) {
      console.error("Failed to setup projects window:", e);
    }
    try {
      setupExplorerWindow();
      console.log("Explorer window setup");
    } catch (e) {
      console.error("Failed to setup explorer window:", e);
    }
    try {
      setupNotepadWindow();
      console.log("Notepad window setup");
    } catch (e) {
      console.error("Failed to setup notepad window:", e);
    }
    try {
      setupBrowserWindow();
      console.log("Browser window setup");
    } catch (e) {
      console.error("Failed to setup browser window:", e);
    }
    try {
      setupDesktopUploader();
      console.log("Desktop uploader setup");
    } catch (e) {
      console.error("Failed to setup desktop uploader:", e);
    }
    try {
      setupKonami();
      console.log("Konami setup");
    } catch (e) {
      console.error("Failed to setup konami:", e);
    }
    try {
      setupResponsiveMode();
      console.log("Responsive mode setup");
    } catch (e) {
      console.error("Failed to setup responsive mode:", e);
    }
    try {
      openWindow("windowIntro");
    } catch (e) {
      console.error("Failed to focus intro window:", e);
    }
    try {
      setupGlobalKeys();
      console.log("Global keys setup");
    } catch (e) {
      console.error("Failed to setup global keys:", e);
    }
    try {
      updateTime();
      setInterval(updateTime, 1e3);
      console.log("Time updater started");
    } catch (e) {
      console.error("Failed to start time updater:", e);
    }
    console.log("Init complete - all modules initialized");
  }
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
