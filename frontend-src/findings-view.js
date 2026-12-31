import { badge, button, chip, clear, el, emptyState, redraw, searchInput, select, statusBadge, subline, tabs } from "./dom.js";
import { findingList, severityBadge, severityDots } from "./finding-detail.js";
import { icon } from "./icons.js";
import { ASSET_TYPE, SEVERITY, SEVERITY_ORDER, formatTime, relativeTime } from "./labels.js";
import { listOf, normalizeFinding, severityCounts } from "./model.js";
import { createPager, createRegion, moreButton } from "./region.js";
import { normalizeAssetTree, normalizeFindingGroups } from "./view-models.js";

const VIEWS = [
  { id: "flat", label: "列表" },
  { id: "groups", label: "按任务" },
  { id: "asset_tree", label: "按资产" },
];
const PAGE_SIZE = 50;
const INDENT_PX = 18;
const DEFAULT_OPEN_DEPTH = 1;
const CHEVRON_SIZE = 14;

export function mountFindings(ctx, host) {
  const filter = { view: "flat", query: "", severity: "", taskId: "", taskLabel: "", assetScope: "", assetLabel: "", vulnclass: "" };
  const viewState = { counts: {}, expanded: new Map(), treeRoots: [] };
  const bar = el("div", { class: "ax-toolbar" });
  const chips = el("div");
  const body = el("div", { class: "ax-scroll" });
  host.append(el("div", { class: "ax-page" }, [bar, chips, body]));

  const pager = createPager({
    pageSize: PAGE_SIZE,
    async fetchPage(index, limit) {
      const result = await ctx.api.callMCP("xsec.artex.findings.list", buildParams(filter, index, limit));
      return { items: parseViewItems(filter.view, result), total: Number(result?.total ?? NaN) };
    },
  });

  const apply = (change) => {
    Object.assign(filter, change);
    pager.reset();
    renderToolbar(bar, { filter, counts: viewState.counts, onApply: apply });
    renderFilterChips(chips, { filter, onApply: apply });
    void region.reload();
  };

  const region = createRegion(body, {
    load: () => pager.load(),
    render: (payload, target) => renderFindingsBody(target, { ctx, filter, payload, viewState, pager, region, onApply: apply }),
    onStale: ctx.onStale,
  });

  const loadStats = async () => {
    try {
      const stats = await ctx.api.callMCP("xsec.artex.findings.list", { view: "stats" });
      viewState.counts = Object.fromEntries(severityCounts(stats?.by_severity ?? stats?.severity ?? stats).map((c) => [c.key, c.count]));
      renderToolbar(bar, { filter, counts: viewState.counts, onApply: apply });
    } catch (err) {
      ctx.onStale(err);
    }
  };

  renderToolbar(bar, { filter, counts: viewState.counts, onApply: apply });
  renderFilterChips(chips, { filter, onApply: apply });
  void region.reload();
  void loadStats();
  return {
    refresh({ full } = {}) { void region.refresh(); if (full) void loadStats(); },
    dispose: region.dispose,
  };
}

function renderToolbar(bar, { filter, counts, onApply }) {
  if (bar.contains(document.activeElement) && document.activeElement.tagName === "INPUT") return;
  const sevOptions = [
    { value: "", label: "全部严重度" },
    ...SEVERITY_ORDER.map((key) => ({ value: key, label: counts[key] ? `${SEVERITY[key].label} ${counts[key]}` : SEVERITY[key].label })),
  ];
  const onSwitch = (view) => {
    const patch = { view };
    if (view === "groups") Object.assign(patch, { taskId: "", taskLabel: "" });
    if (view === "asset_tree") Object.assign(patch, { assetScope: "", assetLabel: "" });
    console.info("artex.findings.view", { view });
    onApply(patch);
  };
  redraw(bar, [
    tabs(VIEWS, filter.view, onSwitch, { label: "发现视图", className: "ax-seg" }),
    el("span", { class: "ax-spacer" }),
    select(sevOptions, filter.severity, (severity) => onApply({ severity }), { label: "严重度" }),
    searchInput(filter.query, (query) => onApply({ query }), { label: "搜索发现" }),
  ]);
}

function renderFilterChips(host, { filter, onApply }) {
  const active = [];
  if (filter.view === "flat" && filter.taskId) {
    active.push(chip(`任务：#${filter.taskId} ${filter.taskLabel}`, () => onApply({ taskId: "", taskLabel: "" }), { removeLabel: "清除任务筛选" }));
  }
  if (filter.view === "flat" && filter.assetScope) {
    active.push(chip(`资产：${filter.assetLabel || filter.assetScope}`, () => onApply({ assetScope: "", assetLabel: "" }), { removeLabel: "清除资产筛选" }));
  }
  if (filter.vulnclass) {
    active.push(chip(`类型：${filter.vulnclass}`, () => onApply({ vulnclass: "" }), { removeLabel: "清除类型筛选" }));
  }
  if (active.length === 0) {
    clear(host);
    host.className = "";
    return;
  }
  host.className = "ax-chips";
  host.replaceChildren(...active);
}

function renderFindingsBody(target, { ctx, filter, payload, viewState, pager, region, onApply }) {
  const { items, hasMore } = payload;
  if (items.length === 0) {
    const filtered = hasActiveFilter(filter);
    const clearAll = () => onApply({ query: "", severity: "", taskId: "", taskLabel: "", assetScope: "", assetLabel: "", vulnclass: "" });
    target.append(emptyState(filtered ? "没有匹配的发现" : "ARTEX 还没有发现", {
      action: filtered ? button("清空筛选", clearAll, { variant: "ghost" }) : null,
    }));
    return;
  }
  if (filter.view === "flat") {
    target.append(findingList(ctx, items.map(normalizeFinding), { showTask: true }));
  } else if (filter.view === "groups") {
    target.append(el("div", { class: "ax-rows" }, items.map((g) => taskGroupRow(g, onApply))));
  } else {
    viewState.treeRoots = items;
    paintAssetTree(target, { roots: items, expanded: viewState.expanded, onApply });
  }
  if (hasMore && filter.view !== "asset_tree") target.append(moreButton(() => { pager.more(); void region.refresh(); }));
}

function taskGroupRow(group, onApply) {
  const drill = group.taskId
    ? { view: "flat", taskId: group.taskId, taskLabel: group.name, assetScope: "", assetLabel: "", vulnclass: "" }
    : { view: "flat", vulnclass: group.vulnclass, taskId: "", taskLabel: "", assetScope: "", assetLabel: "" };
  return el("button", {
    type: "button", class: "ax-row", "data-id": group.id,
    onClick: () => {
      console.info("artex.findings.drilldown", { from: "groups", taskId: group.taskId || undefined });
      onApply(drill);
    },
  }, [
    el("span", { class: "ax-row-sev" }, [severityBadge(group.severity)]),
    el("span", { class: "ax-row-main" }, [
      el("span", { class: "ax-row-title", text: group.name, title: group.name }),
      subline([
        group.taskId && `#${group.taskId}`,
        group.status && statusBadge(group.status),
        group.time && el("span", { title: formatTime(group.time), text: relativeTime(group.time) }),
      ]),
    ]),
    el("span", { class: "ax-row-end" }, [severityDots(group.counts), el("span", { class: "ax-muted", text: `${group.count} 个` })]),
  ]);
}

function paintAssetTree(target, { roots, expanded, onApply }) {
  const rows = [];
  const repaint = () => paintAssetTree(target, { roots, expanded, onApply });
  const walk = (nodes, depth) => {
    for (const node of nodes) {
      const hasChildren = node.children.length > 0;
      const isOpen = expanded.has(node.key) ? expanded.get(node.key) : depth < DEFAULT_OPEN_DEPTH;
      rows.push(assetTreeRow(node, { depth, hasChildren, isOpen, expanded, onRepaint: repaint, onApply }));
      if (hasChildren && isOpen) walk(node.children, depth + 1);
    }
  };
  walk(roots, 0);
  target.replaceChildren(el("div", { class: "ax-rows" }, rows));
}

function assetTreeRow(node, { depth, hasChildren, isOpen, expanded, onRepaint, onApply }) {
  const toggle = hasChildren
    ? el("button", {
        type: "button", class: isOpen ? "ax-tree-toggle is-open" : "ax-tree-toggle",
        "aria-label": isOpen ? `收起 ${node.label}` : `展开 ${node.label}`, "aria-expanded": String(isOpen),
        onClick: () => { expanded.set(node.key, !isOpen); onRepaint(); },
      }, [icon("chevron", CHEVRON_SIZE)])
    : el("span", { class: "ax-tree-spacer" });
  const row = el("button", {
    type: "button", class: "ax-row", "data-id": node.key,
    onClick: () => {
      console.info("artex.findings.drilldown", { from: "asset_tree", assetScope: node.key });
      onApply({ view: "flat", assetScope: node.key, assetLabel: node.label, taskId: "", taskLabel: "", vulnclass: "" });
    },
  }, [
    el("span", { class: "ax-row-main" }, [
      el("span", { class: "ax-row-title", text: node.label, title: node.label }),
      subline([
        node.kind && badge(ASSET_TYPE[node.kind] ?? node.kind),
        node.time && el("span", { title: formatTime(node.time), text: relativeTime(node.time) }),
      ]),
    ]),
    el("span", { class: "ax-row-end" }, [severityDots(node.counts), el("span", { class: "ax-muted", text: `${node.count} 个` })]),
  ]);
  return el("div", { class: "ax-tree-row", style: `padding-left:${depth * INDENT_PX}px;` }, [toggle, row]);
}

function buildParams(filter, index, limit) {
  return {
    view: filter.view,
    task_id: filter.view === "flat" && filter.taskId ? filter.taskId : undefined,
    asset_scope: filter.view === "flat" && filter.assetScope ? filter.assetScope : undefined,
    vulnclass: filter.vulnclass || undefined,
    query: filter.query || undefined,
    severity: filter.severity || undefined,
    page: index + 1,
    limit,
  };
}

function parseViewItems(view, result) {
  if (view === "flat") return listOf(result, "items");
  if (view === "groups") return normalizeFindingGroups(result);
  return normalizeAssetTree(result);
}

function hasActiveFilter(filter) {
  return Boolean(filter.query || filter.severity || filter.vulnclass || (filter.view === "flat" && (filter.taskId || filter.assetScope)));
}
