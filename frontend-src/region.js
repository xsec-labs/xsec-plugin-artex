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
// - 上一次还没返回时，静默刷新排在它后面，响应慢也不会一直丢掉旧结果；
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
      if (reason !== failed) host.replaceChildren(errorState(err, () => start(false)));
      failed = reason;
    }
  }

  let running = null;
  let queued = null;

  function start(silent) {
    const mine = run(silent).finally(() => { if (running === mine) running = null; });
    running = mine;
    return mine;
  }

  function refresh() {
    if (!running) return start(true);
    queued ??= (async () => {
      while (running) await running;
      queued = null;
      if (!disposed) await start(true);
    })();
    return queued;
  }

  return { reload: () => start(false), refresh, dispose: () => { disposed = true; } };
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
      const { total, extra } = results[0];
      // 新增的超过一页时，中间缺了一段，退回只显示第一页，避免悄悄漏掉记录。
      const known = new Set(items.map(rowKey));
      const gap = !all && items.length > 0 && first.length > 0 && !first.some((row) => known.has(rowKey(row)));
      if (gap && mine === epoch) pages = 1;
      const merged = uniqueRows(gap ? first : all ? [...first, ...rest.flat()] : [...first, ...items, ...rest.flat()]);
      const lastCount = gap ? first.length : indexes[indexes.length - 1] === want - 1 ? results[results.length - 1].items.length : last;
      if (mine === epoch) {
        items = merged;
        loaded = gap ? 1 : want;
        last = lastCount;
      }
      return { items: merged, total, hasMore: Number.isFinite(total) ? merged.length < total && lastCount > 0 : lastCount >= pageSize, first: extra };
    },
  };
}

// ARTEX 的发现只有 finding_id；都没有编号的行按内容认。
const rowKey = (row) => String(row?.id || row?.finding_id || JSON.stringify(row));

// 新记录会把旧的挤到下一页，同一条可能取到两次。
function uniqueRows(rows) {
  const seen = new Set();
  return rows.filter((row) => {
    const key = rowKey(row);
    return !seen.has(key) && seen.add(key);
  });
}

export function moreButton(onMore, label = "加载更多") {
  return el("div", { class: "ax-more" }, [button(label, onMore, { variant: "ghost" })]);
}
