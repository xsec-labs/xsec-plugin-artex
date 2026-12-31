import { icon } from "./icons.js";

export function el(tag, attrs = {}, children = []) {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v === undefined || v === null || v === false) continue;
    if (k === "class") node.className = v;
    else if (k === "text") node.textContent = String(v);
    else if (k.startsWith("on") && typeof v === "function") node.addEventListener(k.slice(2).toLowerCase(), v);
    else if (k === "checked" || k === "disabled" || k === "value") node[k] = v;
    else node.setAttribute(k, v === true ? "" : String(v));
  }
  append(node, children);
  return node;
}

export function append(node, children) {
  for (const child of Array.isArray(children) ? children : [children]) {
    if (child === null || child === undefined || child === false || child === "") continue;
    if (Array.isArray(child)) append(node, child);
    else node.append(child);
  }
  return node;
}

export function clear(node) {
  node.replaceChildren();
}

export function badge(label, tone = "") {
  return el("span", { class: tone ? `ax-badge is-${tone}` : "ax-badge", text: label });
}

export function statusBadge(status) {
  return badge(status.label, status.tone);
}

export function button(label, onClick, { variant = "", iconName = "", disabled = false, type = "button" } = {}) {
  return el("button", { class: `ax-btn ${variant && `is-${variant}`}`.trim(), type, disabled, onClick }, [iconName && icon(iconName, 15), label]);
}

export function iconButton(name, label, onClick, extra = {}) {
  return el("button", { class: "ax-iconbtn", type: "button", "aria-label": label, title: label, onClick, ...extra }, [icon(name)]);
}

// 列表行的第二行：每一项各占一个元素，之间才有间距。
export function subline(items) {
  return el("span", { class: "ax-row-sub" }, items.filter(Boolean).map((item) => (typeof item === "string" ? el("span", { text: item }) : item)));
}

// 整条重画工具栏时，把焦点放回同名的控件上，键盘操作不会中断。
export function redraw(host, children) {
  const active = document.activeElement;
  const label = host.contains(active) ? active.getAttribute("aria-label") : null;
  host.replaceChildren(...append(document.createDocumentFragment(), children).childNodes);
  if (label) [...host.querySelectorAll("[aria-label]")].find((node) => node.getAttribute("aria-label") === label)?.focus();
}

// 执行一次写操作：期间按钮不可再点，完成或失败后恢复。
export async function withBusy(control, work) {
  if (control.disabled) return;
  control.disabled = true;
  control.setAttribute("aria-busy", "true");
  try {
    await work();
  } finally {
    control.disabled = false;
    control.removeAttribute("aria-busy");
  }
}

// 页签（role=tablist）：方向键移动，选中项由调用方保存。
export function tabs(items, active, onSelect, { label, className = "ax-tabs" }) {
  const list = el("div", { class: className, role: "tablist", "aria-label": label });
  items.forEach((item) => {
    list.append(el("button", {
      type: "button", role: "tab", class: "ax-tab", "data-id": item.id, "aria-selected": String(item.id === active),
      tabindex: item.id === active ? "0" : "-1", onClick: () => onSelect(item.id),
    }, [item.label, item.count ? el("span", { class: "ax-tab-count", text: item.count }) : null]));
  });
  list.addEventListener("keydown", (event) => {
    const step = { ArrowRight: 1, ArrowLeft: -1 }[event.key];
    if (!step) return;
    event.preventDefault();
    const index = items.findIndex((item) => item.id === event.target.dataset?.id);
    const next = items[(index + step + items.length) % items.length];
    onSelect(next.id);
    // 选中后页签条可能整条重画，焦点要落到新画出来的那一个上。
    list.ownerDocument.querySelector(`[role="tablist"][aria-label="${label}"] [data-id="${next.id}"]`)?.focus();
  });
  return list;
}

export function select(options, value, onChange, { label }) {
  const node = el("select", { class: "ax-select", "aria-label": label, onChange: () => onChange(node.value) },
    options.map((o) => el("option", { value: o.value, text: o.label })));
  node.value = value;
  return node;
}

export function searchInput(value, onSearch, { label, live = false } = {}) {
  const input = el("input", {
    class: "ax-input", type: "search", value, placeholder: label, "aria-label": label,
    onKeydown: (event) => { if (event.key === "Enter" && !event.isComposing) onSearch(input.value.trim()); },
    onInput: live ? () => onSearch(input.value.trim()) : undefined,
    // 点输入框里的清除按钮时，WebKit 和 Chromium 发 search 事件。
    onSearch: () => { if (input.value === "") onSearch(""); },
  });
  return el("div", { class: "ax-search" }, [icon("search", 15), input]);
}

export function chip(label, onRemove, { removeLabel = `清除${label}` } = {}) {
  return el("span", { class: "ax-chip" }, [
    el("span", { class: "ax-chip-text", text: label, title: label }),
    el("button", { type: "button", class: "ax-chip-x", "aria-label": removeLabel, title: removeLabel, onClick: onRemove }, [icon("close", 12)]),
  ]);
}

export function emptyState(title, { detail = "", action = null } = {}) {
  return el("div", { class: "ax-empty" }, [el("div", { class: "ax-empty-title", text: title }), detail && el("div", { text: detail }), action]);
}

export function skeleton(rows = 4) {
  return el("div", { class: "ax-skeleton", role: "status", "aria-label": "正在加载" }, Array.from({ length: rows }, () => el("div")));
}

export function disclosure(title, children, { open = false, onToggle } = {}) {
  const node = el("details", { class: "ax-disclosure", open }, [el("summary", {}, [icon("chevron", 14), title]), el("div", { class: "ax-disclosure-body" }, children)]);
  if (onToggle) node.addEventListener("toggle", () => onToggle(node.open));
  return node;
}

export function section(title, children, trailing = null) {
  return el("section", { class: "ax-section" }, [el("div", { class: "ax-section-head" }, [el("h3", { text: title }), trailing]), children]);
}

export function codeBlock(text) {
  return el("pre", { class: "ax-pre", text, tabindex: "0" });
}

export function showToast(root, message, tone = "") {
  root.querySelector(".ax-toast")?.remove();
  const node = el("div", { class: tone ? `ax-toast is-${tone}` : "ax-toast", role: tone === "danger" ? "alert" : "status", text: message });
  root.append(node);
  setTimeout(() => node.remove(), tone === "danger" ? 8000 : 3500);
}
