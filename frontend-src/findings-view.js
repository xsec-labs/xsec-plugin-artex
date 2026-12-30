import { el, emptyState, redraw, searchInput, select, tabs } from "./dom.js";
import { findingList, severityBadge } from "./finding-detail.js";
import { SEVERITY, SEVERITY_ORDER } from "./labels.js";
import { listOf, normalizeFinding, normalizeGroups, severityCounts } from "./model.js";
import { createPager, createRegion, moreButton } from "./region.js";

const VIEWS = [{ id: "flat", label: "列表" }, { id: "groups", label: "按类型" }, { id: "asset_tree", label: "按资产" }];

export function mountFindings(ctx, host) {
  const filter = { view: "flat", query: "", severity: "", vulnclass: "" };
  const bar = el("div", { class: "ax-toolbar" });
  const body = el("div", { class: "ax-scroll" });
  host.append(el("div", { class: "ax-page" }, [bar, body]));

  const pager = createPager({
    pageSize: 50,
    async fetchPage(index, limit) {
      const result = await ctx.api.callMCP("xsec.artex.findings.list", {
        view: filter.view, query: filter.query || undefined, severity: filter.severity || undefined,
        vulnclass: filter.vulnclass || undefined, page: index + 1, limit,
      });
      const items = filter.view === "flat" ? listOf(result, "items") : normalizeGroups(result);
      return { items, total: Number(result?.total ?? NaN) };
    },
  });
  const region = createRegion(body, {
    load: () => pager.load(),
    render({ items, hasMore }, target) {
      if (items.length === 0) target.append(emptyState(filter.query || filter.severity || filter.vulnclass ? "没有匹配的发现" : "ARTEX 还没有发现"));
      else if (filter.view === "flat") target.append(findingList(ctx, items.map(normalizeFinding), { showTask: true }));
      else target.append(el("div", { class: "ax-rows" }, items.map(groupRow)));
      if (hasMore && filter.view !== "asset_tree") target.append(moreButton(() => { pager.more(); void region.refresh(); }));
    },
    onStale: ctx.onStale,
  });

  // 严重度下拉旁带上全局数量，不另做一排统计卡。
  let counts = {};
  async function loadStats() {
    try {
      const stats = await ctx.api.callMCP("xsec.artex.findings.list", { view: "stats" });
      counts = Object.fromEntries(severityCounts(stats?.by_severity ?? stats?.severity ?? stats).map((c) => [c.key, c.count]));
      renderBar();
    } catch (err) {
      ctx.onStale(err);
    }
  }

  function apply(change) {
    Object.assign(filter, change);
    pager.reset();
    renderBar();
    void region.reload();
  }

  function renderBar() {
    if (bar.contains(document.activeElement) && document.activeElement.tagName === "INPUT") return;
    redraw(bar, [
      tabs(VIEWS, filter.view, (view) => apply({ view }), { label: "发现视图", className: "ax-seg" }),
      el("span", { class: "ax-spacer" }),
      select([{ value: "", label: "全部严重度" }, ...SEVERITY_ORDER.map((key) => ({ value: key, label: counts[key] ? `${SEVERITY[key].label} ${counts[key]}` : SEVERITY[key].label }))],
        filter.severity, (severity) => apply({ severity }), { label: "严重度" }),
      searchInput(filter.query || filter.vulnclass, (query) => apply({ query, vulnclass: "" }), { label: "搜索发现" }),
    ]);
  }

  function groupRow(group) {
    const inner = [
      el("span", { class: "ax-row-sev" }, [severityBadge(group.severity)]),
      el("span", { class: "ax-row-main" }, [el("span", { class: "ax-row-title", text: group.name })]),
      el("span", { class: "ax-row-end" }, [el("span", { class: "ax-muted", text: `${group.count} 个` })]),
    ];
    const nested = group.children.map(normalizeFinding).filter((f) => f.id);
    if (nested.length > 0) return el("details", { class: "ax-group" }, [el("summary", { class: "ax-row" }, inner), findingList(ctx, nested, { showTask: true })]);
    const change = group.kind ? { view: "flat", vulnclass: group.kind, query: "" } : { view: "flat", query: group.name, vulnclass: "" };
    return el("button", { type: "button", class: "ax-row", onClick: () => apply(change) }, inner);
  }

  renderBar();
  void region.reload();
  void loadStats();
  return {
    refresh({ full } = {}) {
      void region.refresh();
      if (full) void loadStats();
    },
    dispose: region.dispose,
  };
}
