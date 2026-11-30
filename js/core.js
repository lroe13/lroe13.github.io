import {
  getBasename as getBasenameUtil,
  pathToPrompt as buildPrompt,
  pathToPromptPath as pathToPromptPathUtil,
  pathToUnix as pathToUnixUtil
} from "./paths.js";

export const MOBILE_BREAKPOINT = 900;
export const BOOT_MS = 600;
export const GITHUB_USER = "lroe13";

export const state = {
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

export const HOME_PATH = ["home", "lucy"];
export const SHELL_PATH = "/bin/bash";
export const FS_STORAGE_KEY = "lucy-mock-fs-v1";
export const DEFAULT_PATH_DIRS = ["/bin"];

export const BUILTIN_COMMANDS = [
  "help", "clear", "cls", "exit", "pwd", "ls", "cd", "cat", "touch", "mkdir", "rm", "cp", "mv", "echo",
  "history", "tree", "head", "tail", "grep", "wc", "nano", "download", "resetfs", "formatfs", "uname", "whoami", "id", "which", "man", "date", "ps", "neofetch", "fastfetch", "browser", "open", "owo"
];

export const terminalTips = [
  "Run help to see available commands.",
  "Run ls to explore the sample files.",
  "Run /bin/projects to open the project list."
];

export const apps = [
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

export const terminalState = {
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

export const defaultFsRoot = {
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
                  content: "# Run this with: ./script-playground 5\n# Uses script variables, flow control, and window tools.\nset limit $1\nifeq \"$limit\" \"\" goto use_default\ngoto start\n:use_default\nset limit 3\n:start\nset i 1\necho counting to $limit\n:loop\necho step $i\nadd i 1\nifneq $i $limit goto loop\necho done at $i\nwin.create playground \"Script Playground\"\nwin.html playground \"<h2>Script Playground</h2><p>Counting finished.</p><p>limit=$limit</p><p>final_i=$i</p>\"\nwin.title playground \"Playground Result\"\nwin.open playground\n",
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

// Lazy element accessor to ensure DOM is ready before querying
export const elements = {
  get desktop() { return document.getElementById("desktop"); },
  get cmdWindow() { return document.getElementById("cmd"); },
  get cmdHistory() { return document.getElementById("cmd-history"); },
  get cmdInput() { return document.getElementById("commandInput"); },
  get promptPrefix() { return document.getElementById("prompt-prefix"); },
  get desktopIcons() { return document.getElementById("desktop-icons"); },
  get startButton() { return document.getElementById("start-button"); },
  get startMenu() { return document.getElementById("start-menu"); },
  get startSearch() { return document.getElementById("start-search"); },
  get startMenuItems() { return document.getElementById("start-menu-items"); },
  get startMenuClose() { return document.getElementById("start-menu-close"); },
  get taskbarWindows() { return document.getElementById("taskbar-windows"); },
  get taskbar() { return document.getElementById("taskbar"); },
  get projectsList() { return document.getElementById("projects-list"); },
  get projectsStatus() { return document.getElementById("projects-status"); },
  get projectsRefresh() { return document.getElementById("projects-refresh"); },
  get projectsProfileLink() { return document.getElementById("projects-profile-link"); },
  get explorerPath() { return document.getElementById("explorer-path"); },
  get explorerList() { return document.getElementById("explorer-list"); },
  get explorerPreview() { return document.getElementById("explorer-preview"); },
  get explorerUp() { return document.getElementById("explorer-up"); },
  get explorerRefresh() { return document.getElementById("explorer-refresh"); },
  get explorerMenuFile() { return document.getElementById("explorer-menu-file"); },
  get explorerMenuEdit() { return document.getElementById("explorer-menu-edit"); },
  get explorerMenuView() { return document.getElementById("explorer-menu-view"); },
  get explorerMenuGo() { return document.getElementById("explorer-menu-go"); },
  get explorerMenuFavorites() { return document.getElementById("explorer-menu-favorites"); },
  get explorerMenuHelp() { return document.getElementById("explorer-menu-help"); },
  get explorerDialogWindow() { return document.getElementById("explorerDialogWindow"); },
  get explorerDialogTitle() { return document.getElementById("explorer-dialog-title"); },
  get explorerDialogMessage() { return document.getElementById("explorer-dialog-message"); },
  get explorerDialogInput() { return document.getElementById("explorer-dialog-input"); },
  get explorerDialogOk() { return document.getElementById("explorer-dialog-ok"); },
  get explorerDialogCancel() { return document.getElementById("explorer-dialog-cancel"); },
  get desktopUploaderShortcut() { return document.getElementById("desktop-uploader-shortcut"); },
  get desktopUploaderPick() { return document.getElementById("desktop-uploader-pick"); },
  get desktopUploaderInput() { return document.getElementById("desktop-uploader-input"); },
  get desktopUploaderStatus() { return document.getElementById("desktop-uploader-status"); },
  get notepadEditor() { return document.getElementById("notepad-editor"); },
  get notepadPath() { return document.getElementById("notepad-path"); },
  get notepadNew() { return document.getElementById("notepad-new"); },
  get notepadOpen() { return document.getElementById("notepad-open"); },
  get notepadSave() { return document.getElementById("notepad-save"); },
  get notepadDownload() { return document.getElementById("notepad-download"); },
  get notepadWrap() { return document.getElementById("notepad-wrap"); },
  get notepadFindQuery() { return document.getElementById("notepad-find-query"); },
  get notepadFindNext() { return document.getElementById("notepad-find-next"); },
  get notepadStatus() { return document.getElementById("notepad-status"); },
  get browserTabList() { return document.getElementById("browser-tab-list"); },
  get browserNewTab() { return document.getElementById("browser-new-tab"); },
  get browserBack() { return document.getElementById("browser-back"); },
  get browserForward() { return document.getElementById("browser-forward"); },
  get browserRefresh() { return document.getElementById("browser-refresh"); },
  get browserHome() { return document.getElementById("browser-home"); },
  get browserAddress() { return document.getElementById("browser-address"); },
  get browserGo() { return document.getElementById("browser-go"); },
  get browserViewport() { return document.getElementById("browser-viewport"); },
  get browserStatus() { return document.getElementById("browser-status"); },
  get notepadDialogWindow() { return document.getElementById("notepadDialogWindow"); },
  get notepadDialogTitle() { return document.getElementById("notepad-dialog-title"); },
  get notepadDialogMessage() { return document.getElementById("notepad-dialog-message"); },
  get notepadDialogUp() { return document.getElementById("notepad-dialog-up"); },
  get notepadDialogRefresh() { return document.getElementById("notepad-dialog-refresh"); },
  get notepadDialogInput() { return document.getElementById("notepad-dialog-input"); },
  get notepadDialogList() { return document.getElementById("notepad-dialog-list"); },
  get notepadDialogStatus() { return document.getElementById("notepad-dialog-status"); },
  get notepadDialogOk() { return document.getElementById("notepad-dialog-ok"); },
  get notepadDialogCancel() { return document.getElementById("notepad-dialog-cancel"); }
};

export function getAllWindows() {
  return Array.from(document.querySelectorAll(".window[data-app-id]"));
}

export function updateTime() {
  const timeEl = document.getElementById("time");
  if (!timeEl) {
    return;
  }

  const now = new Date();
  const hours = String(now.getHours()).padStart(2, "0");
  const minutes = String(now.getMinutes()).padStart(2, "0");
  timeEl.textContent = `${hours}:${minutes}`;
}

export function pathToPrompt() {
  return buildPrompt(terminalState.user, terminalState.hostname, state.currentPath, HOME_PATH);
}

export function pathToPromptPath(pathArr) {
  return pathToPromptPathUtil(pathArr, HOME_PATH);
}

export function pathToUnix(pathArr) {
  return pathToUnixUtil(pathArr);
}

export function parseTokens(input) {
  const tokens = [];
  const regex = /"([^"]*)"|'([^']*)'|(\S+)/g;
  let match;
  while ((match = regex.exec(input)) !== null) {
    tokens.push(match[1] ?? match[2] ?? match[3]);
  }
  return tokens;
}

export function splitByOperator(input, operator) {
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

export function expandEnvVars(text) {
  if (!text) {
    return "";
  }

  return text.replace(/\$(\w+)|\$\{([^}]+)\}/g, (_, a, b) => {
    const key = a || b;
    const env = {
      USER: terminalState.user,
      HOME: `/${HOME_PATH.join("/")}`,
      PWD: pathToUnix(state.currentPath),
      SHELL: SHELL_PATH,
      PATH: (terminalState.pathDirs || []).join(":"),
      HOSTNAME: terminalState.hostname,
      OS: terminalState.osName
    };
    return env[key] ?? "";
  });
}

export function getBasename(pathArray) {
  return getBasenameUtil(pathArray);
}

export function formatTime(seconds) {
  if (!Number.isFinite(seconds) || seconds < 0) {
    return "00:00";
  }
  const mins = String(Math.floor(seconds / 60)).padStart(2, "0");
  const secs = String(Math.floor(seconds % 60)).padStart(2, "0");
  return `${mins}:${secs}`;
}
