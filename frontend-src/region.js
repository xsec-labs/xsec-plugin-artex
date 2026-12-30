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
// - 静默刷新时数据没变就不重画，变了也保留滚动位置；刷新失败保留已有内容，由 onStale 提示，恢复后用 onStale(null) 撤回；
// - 已经显示错误时，静默刷新在后台重试，还是同一个错误就不重画。
export function createRegion(host, { load, render, onStale = () => {}, rows = 4 }) {
  let token = 0;
  let shown = "";
  let failed = "";
  let stale = false;
  let disposed = false;

  async function run(silent) {
    const mine = ++token;
    const keep = silent && (shown !== "" || failed !== "");
    if (!keep) {
      shown = "";
      failed = "";
      host.replaceChildren(skeleton(rows));
    }
    try {
      const data = await load();
      if (disposed || mine !== token) return;
      if (stale) {
        stale = false;
        onStale(null);
      }
      const signature = JSON.stringify(data) ?? "null";
      if (keep && signature === shown) return;
      const top = host.scrollTop;
      const focused = host.contains(document.activeElement) ? document.activeElement.dataset.id : "";
      clear(host);
      render(data, host);
      shown = signature;
      failed = "";
      if (keep) host.scrollTop = top;
      if (focused) [...host.querySelectorAll("[data-id]")].find((node) => node.dataset.id === focused)?.focus({ preventScroll: true });
    } catch (err) {
      if (disposed || mine !== token) return;
      const reason = String(err?.message ?? err) || "error";
      if (shown !== "") {
        stale = true;
        onStale(err);
        return;
      }
      if (reason !== failed) host.replaceChildren(errorState(err, () => run(false)));
      failed = reason;
    }
  }

  return { reload: () => run(false), refresh: () => run(true), dispose: () => { disposed = true; } };
}

// 展开的页数不多时，每次刷新都整份重取；再多就只取第一页和还没取过的页，免得超过宿主的请求上限。
const FULL_REFRESH_PAGES = 5;

// 分页列表：已取到的行都留着，刷新时用新的一份覆盖同一条记录。
export function createPager({ pageSize, fetchPage }) {
  let pages = 1;
  let loaded = 0;
  let items = [];
  let last = 0;
  let epoch = 0;
  return {
    reset() { pages = 1; loaded = 0; items = []; epoch += 1; },
    more() { pages += 1; },
    async load() {
      const want = pages;
      const mine = epoch;
      const all = want <= FULL_REFRESH_PAGES;
      const indexes = Array.from({ length: want }, (_, index) => index).filter((index) => all || index === 0 || index >= loaded);
      const results = await Promise.all(indexes.map((index) => fetchPage(index, pageSize)));
      const [first, ...rest] = results.map((r) => r.items);
      const merged = all ? uniqueById([...first, ...rest.flat()]) : uniqueById([...first, ...items, ...rest.flat()]);
      const lastCount = indexes[indexes.length - 1] === want - 1 ? results[results.length - 1].items.length : last;
      if (mine === epoch) {
        items = merged;
        loaded = want;
        last = lastCount;
      }
      const { total, extra } = results[0];
      return { items: merged, total, hasMore: Number.isFinite(total) ? merged.length < total && lastCount > 0 : lastCount >= pageSize, first: extra };
    },
  };
}

// 新记录会把旧的挤到下一页，同一条可能取到两次。没有编号的行原样保留。
function uniqueById(rows) {
  const seen = new Set();
  return rows.filter((row) => {
    const id = row?.id;
    if (id === undefined || id === null || id === "") return true;
    if (seen.has(id)) return false;
    seen.add(id);
    return true;
  });
}

export function moreButton(onMore, label = "加载更多") {
  return el("div", { class: "ax-more" }, [button(label, onMore, { variant: "ghost" })]);
}
