import { el, emptyState, redraw, searchInput, select, subline } from "./dom.js";
import { httpStatus } from "./finding-detail.js";
import { formatTime, relativeTime } from "./labels.js";
import { listOf } from "./model.js";
import { createPager, createRegion, moreButton } from "./region.js";
import { openTraffic } from "./traffic-viewer.js";

const METHODS = ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"];

export function mountTraffic(ctx, host) {
  const filter = { host: "", method: "", query: "" };
  let hosts = [];

  const bar = el("div", { class: "ax-toolbar" });
  const body = el("div", { class: "ax-scroll" });
  host.append(el("div", { class: "ax-page" }, [bar, body]));

  const pager = createPager({
    pageSize: 50,
    async fetchPage(index, size) {
      const result = await ctx.api.callMCP("xsec.artex.traffic.list", {
        page: index, size, host: filter.host || undefined, method: filter.method || undefined, query: filter.query || undefined, include_hosts: index === 0,
      });
      return { items: listOf(result?.traffic, "items", "exchanges"), total: Number(result?.traffic?.total ?? NaN), extra: result?.hosts };
    },
  });
  const region = createRegion(body, {
    load: () => pager.load(),
    render({ items, hasMore, first }, target) {
      hosts = listOf(first, "hosts", "items").map((h) => String(h?.host ?? h));
      renderBar();
      if (items.length === 0) {
        target.append(emptyState(filter.host || filter.method || filter.query ? "没有匹配的流量" : "ARTEX 还没有录到流量"));
        return;
      }
      target.append(el("div", { class: "ax-rows" }, items.map((item) => trafficRow(ctx, item))));
      if (hasMore) target.append(moreButton(() => { pager.more(); void region.refresh(); }));
    },
    onStale: ctx.onStale,
  });

  function apply(change) {
    Object.assign(filter, change);
    pager.reset();
    void region.reload();
  }

  function renderBar() {
    if (bar.contains(document.activeElement) && document.activeElement.tagName === "INPUT") return;
    const known = filter.host && !hosts.includes(filter.host) ? [filter.host, ...hosts] : hosts;
    redraw(bar, [
      searchInput(filter.query, (query) => apply({ query }), { label: "搜索路径或关键词" }),
      select([{ value: "", label: "全部主机" }, ...known.map((h) => ({ value: h, label: h }))], filter.host, (value) => apply({ host: value }), { label: "主机" }),
      select([{ value: "", label: "全部方法" }, ...METHODS.map((m) => ({ value: m, label: m }))], filter.method, (method) => apply({ method }), { label: "请求方法" }),
    ]);
  }

  renderBar();
  void region.reload();
  return region;
}

function trafficRow(ctx, item) {
  const time = item.ts || item.created_at || item.time;
  return el("button", { type: "button", class: "ax-row", onClick: () => openTraffic(ctx, { source: "proxy", exchangeId: String(item.id), title: `${item.method || "GET"} ${item.path || item.url || "/"}` }) }, [
    el("code", { class: "ax-method", text: item.method || "GET" }),
    el("span", { class: "ax-row-main" }, [
      el("span", { class: "ax-row-title is-code", text: item.path || item.url || "/" }),
      subline([item.host, time && el("span", { title: formatTime(time), text: relativeTime(time) })]),
    ]),
    httpStatus(item.status ?? "无响应"),
  ]);
}
