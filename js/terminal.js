import {
  apps,
  BUILTIN_COMMANDS,
  HOME_PATH,
  SHELL_PATH,
  terminalTips,
  elements,
  parseTokens,
  splitByOperator,
  expandEnvVars,
  state,
  terminalState
} from "./core.js";
import {
  cloneNode,
  formatLsLong,
  getNode,
  getParent,
  resetFsState,
  saveFsState
} from "./filesystem.js";
import { getBasename, normalizePath, pathToPrompt, pathToPromptPath, pathToUnix } from "./paths.js";
import { attachWindowBehavior, closeWindow, openWindow } from "./window-system.js";
import { launchAppById } from "./navigation-ui.js";
import { navigateBrowserToUrl, openBrowserWindow, showFilePicker } from "./integrations.js";

const nanoSession = {
  container: null,
  header: null,
  textarea: null,
  footer: null,
  path: null,
  originalContent: ""
};
let nanoOpen = false;
let scriptExecutionDepth = 0;

export function appendTerminalLine(text, className = "") {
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
    footer.textContent = dirty
      ? "^O Write Out   ^X Exit   ^S Save   (modified)"
      : "^O Write Out   ^X Exit   ^S Save";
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
  // Mount beside the scrolling output so the editor stays in view when the terminal is scrolled.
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

export function focusTerminalInput() {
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
  const lines = scriptContent
    .split("\n")
    .map((line) => line.trim())
    .filter((line) => line && !line.startsWith("#"));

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
        if (!labelName || labels[labelName] === undefined) {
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
          if (labels[labelName] === undefined) {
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
        appendTerminalLine(`${commandToken}: script error: ${error?.message || "unknown error"}`, "terminal-error");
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
      appendTerminalLine(new Date().toString());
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
      const entries = Object.entries(node.children || {})
        .filter(([name]) => showAll || !name.startsWith("."))
        .sort(([a], [b]) => a.localeCompare(b));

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
    parentInfo.parentNode.children[parentInfo.leaf].content += `${text}\n`;
  } else {
    parentInfo.parentNode.children[parentInfo.leaf].content = `${text}\n`;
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
      appendTerminalLine(`${prefix}${isLast ? "└── " : "├── "}${name}`);
      if (child.type === "dir") {
        walk(child, `${prefix}${isLast ? "    " : "│   "}`);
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
  const now = new Date().toLocaleTimeString();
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

export function runTerminalCommand(input, options = {}) {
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

    const expandedTokens = aliasExpansion
      ? [...parseTokens(aliasExpansion), ...tokens.slice(1)]
      : tokens;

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

export function setupTerminal() {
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
