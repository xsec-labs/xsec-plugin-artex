export function el(tag, attrs = {}, children = []) {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v === undefined || v === null || v === false) continue;
    if (k === "class") node.className = v;
    else if (k === "text") node.textContent = String(v);
    else if (k.startsWith("on") && typeof v === "function") node.addEventListener(k.slice(2).toLowerCase(), v);
    else if (k === "checked" || k === "disabled" || k === "value") node[k] = v;
    else node.setAttribute(k, String(v));
  }
  for (const child of Array.isArray(children) ? children : [children]) {
    if (child === null || child === undefined || child === false) continue;
    node.append(typeof child === "string" ? document.createTextNode(child) : child);
  }
  return node;
}

export function clear(node) {
  while (node.firstChild) node.removeChild(node.firstChild);
}

export function asList(val) {
  return Array.isArray(val) ? val : [];
}

export function badge(text, tone = "") {
  return el("span", { class: tone ? `ax-badge is-${tone}` : "ax-badge", text });
}

export function statusBadge(status) {
  const s = String(status || "unknown").toLowerCase();
  if (["done", "completed", "fixed", "allowed", "ok", "closed"].includes(s)) return badge(status, "ok");
  if (["running", "exploring", "active", "open", "pending", "ask"].includes(s)) return badge(status, "accent");
  if (["paused", "queued", "inconclusive", "timeout"].includes(s)) return badge(status, "warn");
  if (["failed", "denied", "error", "blocked", "reproduced"].includes(s)) return badge(status, "err");
  return badge(status || "—");
}

export function severityBadge(sev) {
  const s = String(sev || "").toLowerCase();
  if (["critical", "high", "严重", "高"].includes(s)) return badge(sev, "err");
  if (["medium", "中"].includes(s)) return badge(sev, "warn");
  if (["low", "低"].includes(s)) return badge(sev, "accent");
  return badge(sev || "info");
}

export function showToast(root, message) {
  const existing = root.querySelector(".ax-toast");
  if (existing) existing.remove();
  const node = el("div", { class: "ax-toast", text: message });
  root.append(node);
  setTimeout(() => node.remove(), 2600);
}

export function renderErrorBox(message, onRetry) {
  return el("div", { class: "ax-error" }, [
    el("span", { text: message }),
    onRetry ? el("button", { class: "ax-btn", text: "重试", onClick: onRetry }) : null,
  ]);
}

export function renderEmpty(text) {
  return el("div", { class: "ax-empty", text });
}

export function safeJsonText(value) {
  if (typeof value === "string") return value;
  try {
    return JSON.stringify(value ?? {}, null, 2);
  } catch {
    return String(value);
  }
}

export function openDrawer(root, title, contentNode) {
  const close = () => {
    backdrop.remove();
    drawer.remove();
  };
  const backdrop = el("div", { class: "ax-backdrop", onClick: close });
  const drawer = el("div", { class: "ax-drawer" }, [
    el("div", { class: "ax-toolbar" }, [
      el("strong", { text: title, style: "flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;" }),
      el("button", { class: "ax-btn is-ghost", text: "关闭", onClick: close }),
    ]),
    el("div", { class: "ax-scroll" }, [contentNode]),
  ]);
  root.append(backdrop, drawer);
  return close;
}
