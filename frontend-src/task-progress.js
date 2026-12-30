import { badge, clear, disclosure, el, emptyState, searchInput, select, statusBadge, subline, tabs } from "./dom.js";
import { entryList, entryText, pairs, rawData, recordFields } from "./fields.js";
import { renderExplorationGraph } from "./graph-views.js";
import { icon } from "./icons.js";
import { DECISION_SOURCE, INTERCEPT_STATUS, NODE_STATE, NODE_TYPE, formatCount, formatTime, lookup, nodeType, relativeTime } from "./labels.js";
import { listOf, tokenSum } from "./model.js";
import { createPager, createRegion, moreButton } from "./region.js";

const VIEWS = [{ id: "feed", label: "动态" }, { id: "graph", label: "探索链路" }, { id: "approvals", label: "审批记录" }];
const FEED_PAGE = 30;
const FEED_TYPES = ["goal", "intent", "fact", "finding", "hint"];

export function mountProgress(ctx, host) {
  const taskId = ctx.task().id;
  const { state } = ctx;
  let view = null;

  const summary = el("div", { class: "ax-summary" });
  const bar = el("div", { class: "ax-toolbar" });
  const body = el("div", { class: "ax-scroll" });
  host.append(summary, bar, body);

  const overview = createRegion(summary, {
    rows: 1,
    load: () => ctx.api.callMCP("xsec.artex.tasks.overview", { task_id: taskId }),
    render: renderSummary,
    onStale: ctx.onStale,
  });

  function showView(id) {
    state.progressView = id;
    ctx.persist();
    view?.dispose();
    const viewTabs = tabs(VIEWS, id, showView, { label: "进展内容", className: "ax-seg" });
    clear(body);
    bar.replaceChildren(viewTabs);
    view = { feed: mountFeed, graph: mountGraph, approvals: mountApprovals }[id](ctx, body, bar, taskId);
  }

  void overview.reload();
  showView(VIEWS.some((v) => v.id === state.progressView) ? state.progressView : "feed");
  // 审批数量显示在任务页顶部，不管当前看的是哪一块都要更新。
  void loadPending();

  async function loadPending() {
    try {
      const result = await ctx.api.callMCP("xsec.artex.intercept.list", { task_id: taskId, page: 1, size: 1, include_pending: true });
      ctx.setPendingApprovals(pendingOf(result, taskId).length);
    } catch (err) {
      ctx.onStale(err);
    }
  }

  return {
    refresh({ full } = {}) {
      if (full) void overview.refresh();
      void loadPending();
      view?.refresh(full);
    },
    dispose() {
      overview.dispose();
      view?.dispose();
    },
  };
}

function renderSummary(data, host) {
  const stats = data?.stats ?? {};
  const usage = tokenSum(data?.tokens?.total ?? data?.task?.tokens);
  const facts = [
    ["资产", formatCount(stats.assets)],
    ["测试方向", formatCount(stats.intents)],
    ["用量", usage === null ? "" : `${formatCount(usage)} Token`],
  ].filter(([, value]) => value !== "");
  const models = listOf(data?.tokens_by_model, "models").map((m) => `${m.model || m.name || "模型"} ${formatCount(tokenSum(m))}`).join("；");
  host.append(disclosure(
    el("span", { class: "ax-facts" }, [el("strong", { text: "任务说明" }), facts.map(([label, value]) => el("span", {}, [`${label} `, el("b", { text: value })]))]),
    [pairs([
      ["授权范围", data?.task?.description && el("div", { class: "ax-prewrap", text: data.task.description })],
      ["目标", entryList(data?.goals, "goals")],
      ["约束", entryList(data?.constraints, "constraints")],
      ["测试范围", entryList(data?.scope, "scope")],
      ["资产规则", rules(data?.intercept_rules)],
      ["按模型用量", models],
    ]) ?? el("span", { class: "ax-muted", text: "任务没有填写说明" })],
  ));
}

function rules(value) {
  const items = listOf(value, "rules");
  if (items.length === 0) return null;
  const KIND = { deny: "禁止", block: "禁止", allow: "允许", ask: "需审批" };
  return el("ul", { class: "ax-list" }, items.map((rule) => el("li", { class: rule.enabled === false ? "ax-muted" : "" }, [
    `${KIND[rule.kind] ?? rule.kind ?? ""} ${entryText(rule)}${rule.enabled === false ? "（未启用）" : ""}`.trim(),
  ])));
}

function mountFeed(ctx, host, bar, taskId) {
  let kind = "";
  let query = "";
  const pager = createPager({
    pageSize: FEED_PAGE,
    async fetchPage(index, size) {
      const result = await ctx.api.callMCP("xsec.artex.tasks.broadcast.list", {
        task_id: taskId, page: index + 1, size, kinds: kind ? [kind] : undefined, query: query || undefined, order: "desc",
      });
      return { items: listOf(result, "items"), total: Number(result?.total ?? NaN) };
    },
  });
  const region = createRegion(host, {
    load: () => pager.load(),
    render({ items, hasMore }, target) {
      if (items.length === 0) {
        target.append(emptyState(kind || query ? "没有匹配的动态" : "还没有动态"));
        return;
      }
      target.append(el("ol", { class: "ax-feed" }, items.map((node) => feedItem(ctx, node))));
      if (hasMore) target.append(moreButton(() => { pager.more(); void region.refresh(); }));
    },
    onStale: ctx.onStale,
  });
  const restart = () => { pager.reset(); void region.reload(); };
  bar.append(
    el("span", { class: "ax-spacer" }),
    select([{ value: "", label: "全部类型" }, ...FEED_TYPES.map((t) => ({ value: t, label: NODE_TYPE[t].label }))], kind, (v) => { kind = v; restart(); }, { label: "动态类型" }),
    searchInput(query, (v) => { query = v; restart(); }, { label: "搜索动态" }),
  );
  void region.reload();
  return region;
}

export function nodeText(node) {
  return String(node.payload || node.summary || node.title || node.text || `节点 ${node.id}`);
}

function feedItem(ctx, node) {
  const type = nodeType(node);
  const time = node.ts || node.created_at;
  return el("li", {}, [el("button", { type: "button", class: `ax-feed-item is-${type.key}`, onClick: () => openNode(ctx, node) }, [
    el("span", { class: "ax-feed-icon" }, [icon(type.icon, 15)]),
    el("span", { class: "ax-row-main" }, [
      el("span", { class: "ax-feed-text", text: nodeText(node) }),
      subline([type.label, time && el("span", { title: formatTime(time), text: relativeTime(time) })]),
    ]),
    node.state && node.state !== "open" ? statusBadge(lookup(NODE_STATE, node.state)) : null,
  ])]);
}

export function openNode(ctx, node) {
  const type = nodeType(node);
  ctx.drawer.open(`${type.label} #${node.id}`, (host) => {
    host.append(
      el("p", { class: "ax-lead", text: nodeText(node) }),
      pairs([["状态", node.state && statusBadge(lookup(NODE_STATE, node.state))], ["时间", formatTime(node.ts || node.created_at)]]) ?? "",
      rawData(node),
    );
  });
}

function mountGraph(ctx, host, bar, taskId) {
  const region = createRegion(host, {
    load: () => ctx.api.callMCP("xsec.artex.tasks.exploration-graph", { task_id: taskId }),
    render(data, target) {
      const frontier = new Set(listOf(data?.frontier, "items", "frontier", "nodes").map((n) => String(n?.id ?? n)));
      const nodes = listOf(data?.graph, "nodes");
      if (nodes.length === 0) {
        target.append(emptyState("还没有探索链路"));
        return;
      }
      target.append(renderExplorationGraph({ nodes, edges: listOf(data?.graph, "edges"), frontier }, (node) => openNode(ctx, node)));
      if (frontier.size > 0) target.append(el("p", { class: "ax-muted ax-legend", text: `虚线框是还没展开的 ${frontier.size} 个方向` }));
    },
    onStale: ctx.onStale,
  });
  void region.reload();
  return { refresh: (full) => full && region.refresh(), dispose: region.dispose };
}

// 待审批列表是 ARTEX 全局的，只取属于这个任务的；没有带任务号的记录无法归属，不算进来。
function pendingOf(result, taskId) {
  return listOf(result?.pending, "pending", "items").filter((item) => String(item.task_id ?? item.task ?? "") === taskId);
}

function mountApprovals(ctx, host, bar, taskId) {
  const pager = createPager({
    pageSize: 30,
    async fetchPage(index, size) {
      const result = await ctx.api.callMCP("xsec.artex.intercept.list", { task_id: taskId, page: index + 1, size, include_pending: index === 0 });
      return { items: listOf(result?.records, "items", "records"), total: Number(result?.records?.total ?? NaN), extra: pendingOf(result, taskId) };
    },
  });
  const region = createRegion(host, {
    load: () => pager.load(),
    render({ items, hasMore, first: pending }, target) {
      const pendingIds = new Set(pending.map((p) => String(p.id)));
      const rows = [...pending, ...items.filter((r) => !pendingIds.has(String(r.id)))];
      if (rows.length === 0) {
        target.append(emptyState("没有需要审批的操作"));
        return;
      }
      target.append(el("div", { class: "ax-rows" }, rows.map((record) => approvalRow(ctx, record))));
      if (hasMore) target.append(moreButton(() => { pager.more(); void region.refresh(); }));
    },
    onStale: ctx.onStale,
  });
  void region.reload();
  return region;
}

function approvalRow(ctx, record) {
  const time = record.created_at || record.ts;
  const source = DECISION_SOURCE[record.decision_source] ?? record.decision_source;
  return el("button", { type: "button", class: "ax-row", onClick: () => openApproval(ctx, record) }, [
    el("span", { class: "ax-row-main" }, [
      el("span", { class: "ax-row-title", text: record.reason || record.tool_name || `记录 ${record.id}` }),
      subline([record.tool_name && el("code", { text: record.tool_name }), source && `${source}判定`, time && el("span", { title: formatTime(time), text: relativeTime(time) })]),
    ]),
    statusBadge(lookup(INTERCEPT_STATUS, record.status)),
  ]);
}

function openApproval(ctx, record) {
  ctx.drawer.open(`审批记录 #${record.id}`, (host) => {
    const region = createRegion(host, {
      load: () => ctx.api.callMCP("xsec.artex.intercept.detail", {
        record_id: Number(record.id), conversation_id: record.conversation_id ? Number(record.conversation_id) : undefined,
      }),
      render(data, target) {
        const detail = { ...record, ...data?.detail };
        const input = detail.tool_input ?? detail.input ?? detail.args;
        target.append(
          el("div", { class: "ax-inline" }, [statusBadge(lookup(INTERCEPT_STATUS, detail.status)), detail.decision_source && badge(`${DECISION_SOURCE[detail.decision_source] ?? detail.decision_source}判定`)]),
          recordFields(detail, { skip: ["status", "id"] }) ?? "",
          input ? pairs([["参数", el("pre", { class: "ax-pre", text: typeof input === "string" ? input : JSON.stringify(input, null, 2) })]]) : "",
          rawData(data),
        );
      },
    });
    void region.reload();
  });
}

