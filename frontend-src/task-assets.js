import { badge, clear, el, emptyState, searchInput, section, select, statusBadge, subline, tabs } from "./dom.js";
import { entryText, rawData, recordFields } from "./fields.js";
import { findingList } from "./finding-detail.js";
import { renderCoverageGraph } from "./graph-views.js";
import { ASSET_TYPE, NODE_STATE, formatCount, lookup } from "./labels.js";
import { assetValue, listOf, normalizeFinding } from "./model.js";
import { createPager, createRegion, moreButton } from "./region.js";

const VIEWS = [{ id: "list", label: "列表" }, { id: "coverage", label: "覆盖图" }];

export function mountAssets(ctx, host) {
  const taskId = ctx.task().id;
  const { state } = ctx;
  let counts = {};
  let view = null;

  const coverage = el("div", { class: "ax-summary" });
  const bar = el("div", { class: "ax-toolbar" });
  const body = el("div", { class: "ax-scroll" });
  host.append(coverage, bar, body);

  const graph = createRegion(coverage, {
    rows: 1,
    load: () => ctx.api.callMCP("xsec.artex.tasks.coverage-graph", { task_id: taskId }),
    render: (data, target) => target.append(coverageBar(data?.coverage ?? {})),
    onStale: ctx.onStale,
  });

  function show(id) {
    state.assetView = id;
    ctx.persist();
    view?.dispose();
    bar.replaceChildren(tabs(VIEWS, id, show, { label: "资产视图", className: "ax-seg" }));
    clear(body);
    view = id === "coverage" ? mountCoverage() : mountList();
  }

  function mountCoverage() {
    const region = createRegion(body, {
      load: () => ctx.api.callMCP("xsec.artex.tasks.coverage-graph", { task_id: taskId }),
      render(data, target) {
        const nodes = listOf(data?.graph, "nodes");
        if (nodes.length === 0) {
          target.append(emptyState("还没有覆盖数据"));
          return;
        }
        target.append(renderCoverageGraph({ nodes, edges: listOf(data?.graph, "edges") }, (n) => String(n.label || n.value || assetValue(n)), (n) => openAsset(ctx, taskId, n)),
          el("p", { class: "ax-muted ax-legend", text: "实心已测，空心未测" }));
      },
      onStale: ctx.onStale,
    });
    void region.reload();
    return region;
  }

  function mountList() {
    let type = "";
    let dsl = "";
    const pager = createPager({
      pageSize: 50,
      async fetchPage(index, limit) {
        const result = await ctx.api.callMCP("xsec.artex.assets.list", { task_id: taskId, dsl: dsl || undefined, type: type || undefined, limit, offset: index * limit });
        return { items: listOf(result?.assets, "assets", "items"), total: Number(result?.assets?.total ?? NaN), extra: result?.counts };
      },
    });
    const filters = el("div", { class: "ax-toolbar-end" });
    bar.append(filters);
    const renderFilters = () => {
      const known = Object.entries(counts).filter(([, n]) => typeof n === "number" && n > 0);
      if (filters.contains(document.activeElement)) return;
      filters.replaceChildren(
        select([{ value: "", label: "全部类型" }, ...known.map(([key, n]) => ({ value: key, label: `${ASSET_TYPE[key] ?? key} ${formatCount(n)}` }))], type, (v) => { type = v; restart(); }, { label: "资产类型" }),
        searchInput(dsl, (v) => { dsl = v; restart(); }, { label: "搜索资产" }),
      );
    };
    const region = createRegion(body, {
      load: () => pager.load(),
      render({ items, hasMore, first }, target) {
        counts = first ?? counts;
        renderFilters();
        if (items.length === 0) {
          target.append(emptyState(type || dsl ? "没有匹配的资产" : "还没有资产"));
          return;
        }
        target.append(el("div", { class: "ax-rows" }, items.map((asset) => el("button", { type: "button", class: "ax-row", onClick: () => openAsset(ctx, taskId, asset) }, [
          el("span", { class: "ax-row-main" }, [
            el("span", { class: "ax-row-title" }, [asset.method && el("code", { class: "ax-method", text: asset.method }), assetValue(asset)]),
            subline([asset.task_source_summary || asset.task_source]),
          ]),
          badge(ASSET_TYPE[asset.type] ?? asset.type ?? "资产"),
        ]))));
        if (hasMore) target.append(moreButton(() => { pager.more(); void region.refresh(); }));
      },
      onStale: ctx.onStale,
    });
    const restart = () => { pager.reset(); void region.reload(); };
    renderFilters();
    void region.reload();
    return region;
  }

  void graph.reload();
  show(VIEWS.some((v) => v.id === state.assetView) ? state.assetView : "list");
  return {
    refresh({ full } = {}) {
      if (!full) return;
      void graph.refresh();
      void view.refresh();
    },
    dispose() {
      graph.dispose();
      view?.dispose();
    },
  };
}

function coverageBar(cov) {
  if (cov.enabled === false) return el("div", { class: "ax-meter-row ax-muted", text: "这个任务没有开启覆盖统计" });
  const tested = Number(cov.tested ?? NaN);
  const total = Number(cov.denominator ?? NaN);
  const pct = cov.pct === null || cov.pct === undefined ? null : Math.max(0, Math.min(100, Number(cov.pct)));
  if (pct === null) return el("div", { class: "ax-meter-row ax-muted", text: "还没有覆盖数据" });
  return el("div", { class: "ax-meter-row" }, [
    el("strong", { text: `已覆盖 ${Math.round(pct)}%` }),
    el("div", { class: "ax-meter", role: "meter", "aria-label": "资产覆盖率", "aria-valuenow": Math.round(pct), "aria-valuemin": 0, "aria-valuemax": 100 }, [el("span", { style: `width:${pct}%` })]),
    Number.isFinite(tested) && Number.isFinite(total) ? el("span", { class: "ax-muted", text: `${tested} / ${total} 个资产` }) : null,
  ]);
}

function assetId(asset) {
  const id = Number(asset.asset_id ?? NaN);
  if (id > 0) return id;
  const match = String(asset.key ?? "").match(/^a:(\d+)$/);
  if (match) return Number(match[1]);
  return Number(asset.id) > 0 ? Number(asset.id) : 0;
}

function openAsset(ctx, taskId, asset) {
  const id = assetId(asset);
  ctx.drawer.open(String(asset.label || assetValue(asset)), (host) => {
    const fields = recordFields(asset, { skip: ["type", "id"] });
    const refs = el("div");
    host.append(badge(ASSET_TYPE[asset.type] ?? asset.type ?? "资产"), fields ?? "", refs, rawData(asset));
    if (!id) return;
    const region = createRegion(refs, {
      load: async () => (await ctx.api.callMCP("xsec.artex.tasks.coverage-graph", { task_id: taskId, asset_id: id }))?.asset_refs ?? {},
      render(data, target) {
        const findings = listOf(data.findings, "findings", "items").map(normalizeFinding);
        const tests = [...listOf(data.intents, "intents", "items"), ...listOf(data.facts, "facts", "items")];
        if (findings.length > 0) target.append(section("相关发现", findingList(ctx, findings, { contextTaskId: taskId })));
        if (tests.length > 0) target.append(section("测过什么", el("ul", { class: "ax-plain" }, tests.map((t) => el("li", { class: "ax-inline" }, [el("span", { text: entryText(t) }), t.state && statusBadge(lookup(NODE_STATE, t.state))])))));
        if (findings.length + tests.length === 0) target.append(el("p", { class: "ax-muted", text: "还没有针对这个资产的测试" }));
      },
    });
    void region.reload();
  });
}
