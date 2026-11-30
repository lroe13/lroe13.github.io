const DEFAULT_HOME_PATH = ["home", "lucy"];

export function pathToUnix(pathArr) {
  return `/${(pathArr || []).join("/")}`;
}

export function pathToPromptPath(pathArr, homePath = DEFAULT_HOME_PATH) {
  const safePath = Array.isArray(pathArr) ? pathArr : [];
  const isInHome = homePath.every((part, idx) => safePath[idx] === part);
  if (isInHome) {
    const relative = safePath.slice(homePath.length).join("/");
    return relative ? `~/${relative}` : "~";
  }
  return pathToUnix(safePath);
}

export function pathToPrompt(user, hostname, pathArr, homePath = DEFAULT_HOME_PATH) {
  return `${user}@${hostname}:${pathToPromptPath(pathArr, homePath)}$`;
}

export function expandPathShortcuts(targetPath, homePath = DEFAULT_HOME_PATH) {
  if (!targetPath || targetPath === "~") {
    return `/${homePath.join("/")}`;
  }
  if (targetPath.startsWith("~/")) {
    return `/${homePath.join("/")}/${targetPath.slice(2)}`;
  }
  return targetPath;
}

export function normalizePath(targetPath, currentPath = [], homePath = DEFAULT_HOME_PATH) {
  const expanded = expandPathShortcuts(targetPath || ".", homePath);
  const pathBits = expanded.startsWith("/")
    ? expanded.split("/").filter(Boolean)
    : [...currentPath, ...expanded.split("/").filter(Boolean)];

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

export function getBasename(pathArray) {
  return pathArray[pathArray.length - 1] || "";
}