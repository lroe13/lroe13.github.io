import { FS_STORAGE_KEY, HOME_PATH, defaultFsRoot, state, terminalState } from "./core.js";
import {
  expandPathShortcuts as expandPathShortcutsUtil,
  normalizePath as normalizePathUtil
} from "./paths.js";

let fsRoot = cloneNode(defaultFsRoot);

export function cloneNode(node) {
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

export function saveFsState() {
  try {
    sessionStorage.setItem(FS_STORAGE_KEY, JSON.stringify(fsRoot));
  } catch (error) {
    console.warn("filesystem state could not be saved", error);
  }
}

export function loadFsState() {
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

export function resetFsState() {
  try {
    sessionStorage.removeItem(FS_STORAGE_KEY);
  } catch (error) {
    console.warn("filesystem state could not be cleared", error);
  }

  fsRoot = cloneNode(defaultFsRoot);
  saveFsState();
}

export function formatLsLong(name, node) {
  const mode = node.type === "dir" ? "drwxr-xr-x" : node.executable ? "-rwxr-xr-x" : "-rw-r--r--";
  const size = node.type === "file" ? (node.content || "").length : Object.keys(node.children || {}).length;
  const stamp = new Date().toLocaleDateString(undefined, { month: "short", day: "2-digit" });
  return `${mode} 1 ${terminalState.user} ${terminalState.user} ${String(size).padStart(6, " ")} ${stamp} ${name}`;
}

export function expandPathShortcuts(targetPath) {
  return expandPathShortcutsUtil(targetPath, HOME_PATH);
}

export function normalizePath(targetPath, currentPath = state.currentPath) {
  return normalizePathUtil(targetPath, currentPath, HOME_PATH);
}

export function getNode(pathArray) {
  let node = fsRoot;
  for (const part of pathArray) {
    if (!node.children || !node.children[part]) {
      return null;
    }
    node = node.children[part];
  }
  return node;
}

export function getParent(pathArray) {
  if (!pathArray.length) {
    return null;
  }

  const parentPath = pathArray.slice(0, -1);
  const parentNode = getNode(parentPath);
  return { parentNode, leaf: pathArray[pathArray.length - 1] };
}

export function pathExists(pathArray) {
  return Boolean(getNode(pathArray));
}
