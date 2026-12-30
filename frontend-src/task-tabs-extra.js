import { asList, badge, clear, el, openDrawer, renderEmpty, safeJsonText, showToast, statusBadge } from "./dom.js";
import { renderCoverageGraph } from "./graph-views.js";
import { triggerRetestAction } from "./task-tabs-core.js";

export async function renderRetestsTab(ctx, hostEl, taskId) {
  const data = await ctx.api.callMCP("xsec.artex.retests.list", { task_id: taskId });
  const active = asList(data?.active?.retests || data?.active);
  const items = asList(data?.items);
  clear(hostEl);
  const scroll = el("div", { class: "ax-scroll" });
  if (active.length > 0) {
    scroll.append(el("div", { class: "ax-card" }, [
      el("div", { class: "ax-card-title", text: `全局正在运行的复测（${active.length}）` }),
      el("pre", { class: "ax-pre", text: safeJsonText(active) }),
    ]));
  }
  if (items.length === 0) {
    scroll.append(renderEmpty("当前任务暂无可复测的发现"));
  } else {
    for (const row of items) {
      const retests = asList(row?.retests?.retests || row?.retests);
      scroll.append(el("div", { class: "ax-card" }, [
        el("div", { class: "ax-card-title" }, [
          el("span", { text: `发现 #${row.finding_id} · ${row.finding?.name || ""}` }),
          el("button", { class: "ax-btn is-primary", text: "触发复测", onClick: () => triggerRetestAction(ctx, row.finding_id) }),
        ]),
        retests.length === 0
          ? el("div", { class: "ax-help", text: "尚未发起过复测" })
          : el("pre", { class: "ax-pre", text: safeJsonText(retests) }),
      ]));
    }
  }
  hostEl.append(scroll);
}

export async function renderAssetsTab(ctx, hostEl, taskId) {
  const state = { dsl: "", type: "", offset: 0 };
  clear(hostEl);
  const bar = el("div", { class: "ax-toolbar" });
  const body = el("div", { class: "ax-scroll" });
  hostEl.append(bar, body);

  async function load() {
    clear(body);
    const res = await ctx.api.callMCP("xsec.artex.assets.list", {
      task_id: taskId, dsl: state.dsl || undefined, type: state.type || undefined,
      limit: 50, offset: state.offset, include_intent_assets: true,
    });
    const list = asList(res?.assets?.assets || res?.assets);
    const counts = res?.counts || {};
    body.append(
      el("div", { class: "ax-actions", style: "margin-bottom:10px;" }, Object.entries(counts).map(([k, v]) => badge(`${k}: ${v}`, "accent"))),
      list.length === 0 ? renderEmpty("暂无匹配资产") : buildAssetsTable(list),
    );
  }

  const dslInput = el("input", { class: "ax-input", style: "max-width:260px;", placeholder: "输入 ARTEX 资产 DSL 检索..." });
  bar.append(
    dslInput,
    el("button", { class: "ax-btn is-primary", text: "检索", onClick: () => { state.dsl = dslInput.value; state.offset = 0; void load(); } }),
    el("button", { class: "ax-btn", text: "上一页", onClick: () => { state.offset = Math.max(0, state.offset - 50); void load(); } }),
    el("button", { class: "ax-btn", text: "下一页", onClick: () => { state.offset += 50; void load(); } }),
  );
  await load();
}

function formatAssetValue(a) {
  if (a.url) return a.method ? `${a.method} ${a.url}` : a.url;
  if (a.domain) return a.port ? `${a.domain}:${a.port}` : a.domain;
  if (a.ip) return a.port ? `${a.ip}:${a.port}` : a.ip;
  return a.app_name || a.service_name || a.root_domain || safeJsonText(a);
}

function buildAssetsTable(items) {
  const rows = items.map((a) => el("tr", {}, [
    el("td", { text: String(a.id ?? "—") }),
    el("td", {}, [badge(a.type || "asset")]),
    el("td", { text: formatAssetValue(a) }),
    el("td", { text: a.task_source_summary || a.task_source || "—" }),
  ]));
  return el("table", { class: "ax-table" }, [
    el("thead", {}, [el("tr", {}, ["ID", "类型", "资产值", "来源"].map((h) => el("th", { text: h })))]),
    el("tbody", {}, rows),
  ]);
}

export async function renderCoverageTab(ctx, hostEl, taskId) {
  const data = await ctx.api.callMCP("xsec.artex.tasks.coverage-graph", { task_id: taskId });
  const cov = data?.coverage || {};
  clear(hostEl);
  const svgBox = renderCoverageGraph(data?.graph, async (node) => {
    const assetId = extractNumericAssetId(node);
    if (!assetId) {
      openDrawer(ctx.root, `覆盖图节点 · ${node.label || node.key}`, el("pre", { class: "ax-pre", text: safeJsonText(node) }));
      return;
    }
    const detail = await ctx.api.callMCP("xsec.artex.tasks.coverage-graph", { task_id: taskId, asset_id: assetId });
    openDrawer(ctx.root, `资产 #${assetId} 覆盖反查`, el("pre", { class: "ax-pre", text: safeJsonText(detail?.asset_refs ?? node) }));
  });
  hostEl.append(el("div", { class: "ax-scroll" }, [
    el("div", { class: "ax-grid-stats" }, [
      el("div", { class: "ax-stat" }, [el("div", { class: "ax-stat-label", text: "覆盖率" }), el("div", { class: "ax-stat-val", text: cov.pct == null ? "—" : `${cov.pct}%` })]),
      el("div", { class: "ax-stat" }, [el("div", { class: "ax-stat-label", text: "已测 / 总数" }), el("div", { class: "ax-stat-val", text: `${cov.tested ?? 0} / ${cov.denominator ?? 0}` })]),
    ]),
    svgBox,
  ]));
}

function extractNumericAssetId(node) {
  if (typeof node?.asset_id === "number" && node.asset_id > 0) return node.asset_id;
  const match = String(node?.key || "").match(/^a:(\d+)$/);
  return match ? Number(match[1]) : 0;
}

export async function renderInterceptTab(ctx, hostEl, taskId) {
  const data = await ctx.api.callMCP("xsec.artex.intercept.list", { task_id: taskId, page: 1, size: 30, include_pending: true });
  const rows = asList(data?.records?.items || data?.records);
  clear(hostEl);
  const scroll = el("div", { class: "ax-scroll" });
  if (rows.length === 0) {
    scroll.append(renderEmpty("该任务暂无拦截审批记录（只读视图）"));
  } else {
    const trs = rows.map((r) => el("tr", {}, [
      el("td", { text: `#${r.id}` }),
      el("td", { text: r.tool_name || "—" }),
      el("td", {}, [statusBadge(r.status)]),
      el("td", {}, [badge(r.decision_source || "rule")]),
      el("td", { text: r.reason || "—" }),
      el("td", {}, [
        el("button", { class: "ax-btn", text: "查看审计详情", onClick: () => openInterceptDetail(ctx, r.id, r.conversation_id) }),
      ]),
    ]));
    scroll.append(el("table", { class: "ax-table" }, [
      el("thead", {}, [el("tr", {}, ["ID", "工具", "裁决状态", "来源", "摘要", "操作（只读）"].map((h) => el("th", { text: h })))]),
      el("tbody", {}, trs),
    ]));
  }
  hostEl.append(scroll);
}

async function openInterceptDetail(ctx, recordId, conversationId) {
  const data = await ctx.api.callMCP("xsec.artex.intercept.detail", {
    record_id: Number(recordId),
    conversation_id: conversationId ? Number(conversationId) : undefined,
  });
  openDrawer(ctx.root, `拦截审批审计详情 #${recordId}（只读）`, el("pre", { class: "ax-pre", text: safeJsonText(data) }));
}

export async function renderReportTab(ctx, hostEl, taskId) {
  const data = await ctx.api.callMCP("xsec.artex.tasks.report-bundle", { task_id: taskId });
  clear(hostEl);
  hostEl.append(el("div", { class: "ax-scroll" }, [
    el("div", { class: "ax-card" }, [
      el("div", { class: "ax-card-title" }, [
        el("span", { text: `ARTEX 任务 #${taskId} 原生报告与核验证据` }),
        el("button", {
          class: "ax-btn is-primary",
          text: "交由 xSec 会话核验并出正式报告",
          onClick: async () => {
            await ctx.api.insertComposer(
              `ARTEX 任务 #${taskId} 已完成，请调用 artex_task_report_bundle(task_id="${taskId}") 与 artex_traffic_detail 逐条核验全部漏洞的原始流量证据和复测结论，将核验通过的发现写入 xsec_outcome_record，并调用 xsec_report_submit 生成正式 xSec 安全报告。`,
            );
            showToast(ctx.root, "已将核验出报告指令插入 xSec 会话输入框");
          },
        }),
      ]),
      el("pre", { class: "ax-pre", text: data?.artex_report_md || "暂无原生报告内容" }),
    ]),
  ]));
}
