import { clear, el, iconButton } from "./dom.js";

// 右侧抽屉。可以一层层往里打开（发现 → 证据流量），返回键和 Esc 退一层，关闭后焦点回到打开它的控件。
export function createDrawer(root) {
  const stack = [];
  let backdrop = null;
  let panel = null;
  let opener = null;

  function open(title, render, { fresh = false } = {}) {
    if (fresh) stack.length = 0;
    if (!panel) build();
    stack.push({ title, render });
    paint();
  }

  function build() {
    opener = document.activeElement;
    backdrop = el("div", { class: "ax-backdrop", onClick: close });
    panel = el("div", { class: "ax-drawer", role: "dialog", "aria-modal": "true", tabindex: "-1" });
    panel.addEventListener("keydown", onKeydown);
    root.append(backdrop, panel);
  }

  function onKeydown(event) {
    if (event.isComposing) return;
    if (event.key === "Escape") {
      event.stopPropagation();
      back();
    }
    if (event.key === "Tab") trapFocus(event);
  }

  function trapFocus(event) {
    const items = [...panel.querySelectorAll("button, input, select, textarea, summary, pre[tabindex]")].filter((n) => !n.disabled && n.offsetParent !== null);
    if (items.length === 0) return;
    const [first, last] = [items[0], items[items.length - 1]];
    if (event.shiftKey && (document.activeElement === first || document.activeElement === panel)) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  }

  function paint() {
    const { title, render } = stack[stack.length - 1];
    clear(panel);
    panel.setAttribute("aria-label", title);
    const body = el("div", { class: "ax-drawer-body" });
    panel.append(el("div", { class: "ax-drawer-head" }, [
      stack.length > 1 ? iconButton("back", "返回", back) : null,
      el("h2", { text: title, title }),
      iconButton("close", "关闭", close),
    ]), body);
    render(body);
    panel.focus();
  }

  function back() {
    if (stack.length <= 1) return close();
    stack.pop();
    paint();
  }

  function close() {
    stack.length = 0;
    backdrop?.remove();
    panel?.remove();
    backdrop = null;
    panel = null;
    if (opener?.isConnected) opener.focus();
  }

  return { open, back, close };
}
