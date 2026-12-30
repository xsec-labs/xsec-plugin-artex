import { button, clear, el, skeleton } from "./dom.js";
import { explainError } from "./errors.js";

export function errorState(err, onRetry) {
  const { title, hint, raw } = explainError(err);
  return el("div", { class: "ax-error", role: "alert" }, [
    el("div", { class: "ax-error-title", text: title }),
    hint && el("div", { class: "ax-error-hint", text: hint }),
    onRetry && button("重试", onRetry, { iconName: "refresh" }),
    raw && raw !== hint && el("details", { class: "ax-error-raw" }, [el("summary", { text: "原始信息" }), el("code", { text: raw })]),
  ]);
}

// 一块“加载 → 显示”的区域。
// - 后发的请求覆盖先发的，切换很快时不会把旧内容插进新页面；
// - 静默刷新时数据没变就不重画，变了也保留滚动位置；刷新失败保留已有内容，由 onStale 提示。
export function createRegion(host, { load, render, onStale = () => {}, rows = 4 }) {
  let token = 0;
  let shown = "";
  let disposed = false;

  async function run(silent) {
    const mine = ++token;
    const keep = silent && shown !== "";
    if (!keep) {
      shown = "";
      host.replaceChildren(skeleton(rows));
    }
    try {
      const data = await load();
      if (disposed || mine !== token) return;
      const signature = JSON.stringify(data) ?? "null";
      if (keep && signature === shown) return;
      const top = host.scrollTop;
      const focused = host.contains(document.activeElement) ? document.activeElement.dataset.id : "";
      clear(host);
      render(data, host);
      shown = signature;
      if (keep) host.scrollTop = top;
      if (focused) [...host.querySelectorAll("[data-id]")].find((node) => node.dataset.id === focused)?.focus({ preventScroll: true });
    } catch (err) {
      if (disposed || mine !== token) return;
      if (keep) onStale(err);
      else host.replaceChildren(errorState(err, () => run(false)));
    }
  }

  return { reload: () => run(false), refresh: () => run(true), dispose: () => { disposed = true; } };
}

// 分页列表：第一页和之后每一页追加到同一个数组里，静默刷新时按已经展开的条数重取。
export function createPager({ pageSize, fetchPage }) {
  let pages = 1;
  return {
    reset() { pages = 1; },
    more() { pages += 1; },
    async load() {
      const results = await Promise.all(Array.from({ length: pages }, (_, index) => fetchPage(index, pageSize)));
      const items = results.flatMap((r) => r.items);
      const total = results[0].total;
      const last = results[results.length - 1].items.length;
      return { items, total, hasMore: Number.isFinite(total) ? items.length < total && last > 0 : last >= pageSize, first: results[0].extra };
    },
  };
}

export function moreButton(onMore, label = "加载更多") {
  return el("div", { class: "ax-more" }, [button(label, onMore, { variant: "ghost" })]);
}
