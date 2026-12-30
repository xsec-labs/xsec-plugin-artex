import { asList, badge, clear, el, openDrawer, renderEmpty, renderErrorBox, safeJsonText, severityBadge, showToast, statusBadge } from "./dom.js";
import { renderExplorationGraph } from "./graph-views.js";
import { openTrafficDrawer } from "./traffic-drawer.js";

export async function renderSessionsTab(ctx, hostEl, taskId) {
  const data = await ctx.api.callMCP("xsec.artex.tasks.sessions.list", { task_id: taskId });
  const intents = asList(data?.intents?.items || data?.intents);
  const sessions = [
    { key: "main", label: "主 Agent 编排会话", writable: true, status: data?.chat_status?.running ? "running" : "idle" },
    { key: "plan", label: "Planner 规划会话", writable: false, status: "readonly" },
    ...intents.map((it) => ({
      key: `intent:${it.id}`, label: `Worker #${it.id} ${it.payload || it.summary || ""}`.trim(),
      writable: false, status: it.state || "open",
    })),
  ];

  let active = sessions[0];
  const left = el("div", { class: "ax-pane-left" });
  const right = el("div", { class: "ax-pane-right" });
  const split = el("div", { class: "ax-split" }, [left, right]);
  clear(hostEl);
  hostEl.append(split);

  async function loadMessages() {
    clear(right);
    right.append(el("div", { class: "ax-empty", text: "加载会话记录中..." }));
    try {
      const res = await ctx.api.callMCP("xsec.artex.tasks.sessions.messages", { task_id: taskId, session: active.key, limit: 80 });
      const items = asList(res?.history?.items || res?.items);
      renderSessionStream(ctx, right, { taskId, active, items, onSent: loadMessages });
    } catch (err) {
      clear(right);
      right.append(renderErrorBox(err instanceof Error ? err.message : String(err), loadMessages));
    }
  }

  function renderLeft() {
    clear(left);
    const list = el("div", { class: "ax-scroll" }, sessions.map((s) =>
      el("div", {
        class: s.key === active.key ? "ax-row is-selected" : "ax-row",
        onClick: () => { active = s; renderLeft(); void loadMessages(); },
      }, [
        el("div", { class: "ax-row-title", text: s.label }),
        el("div", { class: "ax-row-sub" }, [statusBadge(s.status), s.writable ? badge("可发消息", "accent") : badge("只读")]),
      ]),
    ));
    left.append(list);
  }

  renderLeft();
  await loadMessages();
}

function renderSessionStream(ctx, container, opts) {
  clear(container);
  const scroll = el("div", { class: "ax-scroll" });
  if (opts.items.length === 0) {
    scroll.append(renderEmpty("该会话暂无步骤记录"));
  } else {
    for (const item of opts.items) {
      scroll.append(el("div", { class: "ax-card" }, [
        el("div", { class: "ax-card-title" }, [
          el("span", { text: `#${item.seq ?? item.id ?? ""} ${item.worker || ""} · ${item.kind || "step"}` }),
          el("button", { class: "ax-btn is-ghost", text: "查看详情", onClick: () => openStepDetail(ctx, opts.taskId, item.seq || item.id) }),
        ]),
        el("div", { text: item.summary || item.text || safeJsonText(item) }),
      ]));
    }
  }
  container.append(scroll);

  if (opts.active.writable) {
    const input = el("input", { class: "ax-input", placeholder: "向该 ARTEX 任务的主 Agent 会话发送消息..." });
    const sendBtn = el("button", {
      class: "ax-btn is-primary", text: "发送",
      onClick: async () => {
        const msg = input.value.trim();
        if (!msg) return;
        sendBtn.disabled = true;
        try {
          await ctx.api.callMCP("xsec.artex.tasks.main-message.send", { task_id: opts.taskId, message: msg });
          input.value = "";
          showToast(ctx.root, "已向 ARTEX 任务主 Agent 会话发送消息");
          await opts.onSent();
        } catch (err) {
          showToast(ctx.root, err instanceof Error ? err.message : String(err));
        } finally {
          sendBtn.disabled = false;
        }
      },
    });
    container.append(el("div", { class: "ax-composer" }, [input, sendBtn]));
  }
}

async function openStepDetail(ctx, taskId, seq) {
  if (!seq) return;
  const res = await ctx.api.callMCP("xsec.artex.tasks.sessions.messages", { task_id: taskId, seq: Number(seq) });
  openDrawer(ctx.root, `步骤详情 #${seq}`, el("pre", { class: "ax-pre", text: safeJsonText(res?.detail ?? res) }));
}

export async function renderOverviewTab(ctx, hostEl, taskId) {
  const data = await ctx.api.callMCP("xsec.artex.tasks.overview", { task_id: taskId });
  const task = data?.task || {};
  const stats = data?.stats || {};
  const totalTok = formatTokenTotal(data?.tokens?.total || task.tokens);
  const confirmedCount = stats.findings_confirmed ?? sumFindingCounts(task.findings);
  clear(hostEl);
  hostEl.append(el("div", { class: "ax-scroll" }, [
    el("div", { class: "ax-grid-stats" }, [
      statCard("任务状态", task.status || stats.engine_mode || "—"),
      statCard("确认发现", confirmedCount),
      statCard("关联资产", stats.assets ?? "—"),
      statCard("总 Token", totalTok),
    ]),
    sectionCard("目标（Goals）", asList(data?.goals?.goals || data?.goals)),
    sectionCard("操作约束（Constraints）", asList(data?.constraints?.constraints || data?.constraints)),
    sectionCard("测试范围（Scope）", asList(data?.scope?.scope || data?.scope)),
    sectionCard("任务级资产规则（只读）", asList(data?.intercept_rules?.rules || data?.intercept_rules)),
    sectionCard("按模型 Token 统计", asList(data?.tokens_by_model?.models || data?.tokens_by_model)),
  ]));
}

function sumFindingCounts(counts) {
  if (typeof counts === "number") return counts;
  if (!counts || typeof counts !== "object") return 0;
  return (counts.critical || 0) + (counts.high || 0) + (counts.medium || 0) + (counts.low || 0);
}

function formatTokenTotal(tok) {
  if (!tok || typeof tok !== "object") return "—";
  const sum = Number(tok.input_tokens || 0) + Number(tok.output_tokens || 0);
  return sum > 0 ? sum.toLocaleString() : "0";
}

export async function renderGraphTab(ctx, hostEl, taskId) {
  const data = await ctx.api.callMCP("xsec.artex.tasks.exploration-graph", { task_id: taskId });
  clear(hostEl);
  const svgWrap = renderExplorationGraph(data?.graph, (node) => {
    openDrawer(ctx.root, `探索节点 #${node.id}`, el("pre", { class: "ax-pre", text: safeJsonText(node) }));
  });
  hostEl.append(el("div", { class: "ax-scroll" }, [
    svgWrap,
    sectionCard(`待探索前沿（Frontier · ${asList(data?.frontier).length}）`, asList(data?.frontier)),
  ]));
}

export async function renderBroadcastTab(ctx, hostEl, taskId) {
  const state = { page: 1, query: "", kind: "" };
  clear(hostEl);
  const bar = el("div", { class: "ax-toolbar" });
  const body = el("div", { class: "ax-scroll" });
  hostEl.append(bar, body);

  async function load() {
    clear(body);
    const res = await ctx.api.callMCP("xsec.artex.tasks.broadcast.list", {
      task_id: taskId, page: state.page, size: 20,
      kinds: state.kind ? [state.kind] : undefined,
      query: state.query || undefined, order: "desc",
    });
    const items = asList(res?.items);
    if (items.length === 0) {
      body.append(renderEmpty("播报板暂无匹配节点"));
      return;
    }
    for (const item of items) {
      const nodeType = item.type || item.kind || "node";
      body.append(el("div", { class: "ax-card" }, [
        el("div", { class: "ax-card-title" }, [
          el("span", { text: `#${item.id} ${item.payload || item.summary || nodeType}` }),
          el("span", {}, [badge(nodeType, "accent"), " ", statusBadge(item.state)]),
        ]),
        el("div", { class: "ax-row-sub", text: item.ts || item.created_at || "" }),
      ]));
    }
  }

  const search = el("input", { class: "ax-input", style: "max-width:240px;", placeholder: "筛选播报关键词..." });
  const kindSel = el("select", { class: "ax-select", style: "max-width:140px;" }, [
    el("option", { value: "", text: "全部类型" }),
    ...["goal", "intent", "fact", "finding", "hint"].map((k) => el("option", { value: k, text: k })),
  ]);
  bar.append(
    search, kindSel,
    el("button", { class: "ax-btn is-primary", text: "筛选", onClick: () => { state.query = search.value; state.kind = kindSel.value; state.page = 1; void load(); } }),
    el("button", { class: "ax-btn", text: "上一页", onClick: () => { if (state.page > 1) { state.page--; void load(); } } }),
    el("button", { class: "ax-btn", text: "下一页", onClick: () => { state.page++; void load(); } }),
  );
  await load();
}

export async function renderTaskFindingsTab(ctx, hostEl, taskId) {
  const res = await ctx.api.callMCP("xsec.artex.findings.list", { task_id: taskId, view: "flat", page: 1, limit: 50 });
  const items = asList(res?.items || res);
  clear(hostEl);
  hostEl.append(el("div", { class: "ax-scroll" }, [renderFindingsTable(ctx, items, taskId)]));
}

export function renderFindingsTable(ctx, items, contextTaskId = "") {
  if (items.length === 0) return renderEmpty("暂无漏洞发现");
  const rows = items.map((f) => {
    const fid = String(f.finding_id ?? f.id ?? "");
    return el("tr", {}, [
      el("td", { text: `#${fid}` }),
      el("td", { text: f.name || f.vulnclass || "未命名发现" }),
      el("td", {}, [severityBadge(f.severity)]),
      el("td", {}, [statusBadge(f.status)]),
      el("td", { text: f.vulnclass || "—" }),
      el("td", {}, [
        el("div", { class: "ax-actions" }, [
          el("button", { class: "ax-btn", text: "详情/流量", onClick: () => openFindingDetailDrawer(ctx, fid, contextTaskId) }),
          el("button", { class: "ax-btn is-primary", text: "触发复测", onClick: () => triggerRetestAction(ctx, fid) }),
        ]),
      ]),
    ]);
  });
  return el("table", { class: "ax-table" }, [
    el("thead", {}, [el("tr", {}, ["ID", "漏洞名称", "严重度", "状态", "类别", "操作"].map((h) => el("th", { text: h })))]),
    el("tbody", {}, rows),
  ]);
}

export async function openFindingDetailDrawer(ctx, findingId, contextTaskId = "") {
  const data = await ctx.api.callMCP("xsec.artex.findings.detail", {
    finding_id: String(findingId),
    context_task_id: contextTaskId ? String(contextTaskId) : undefined,
  });
  const f = data?.finding || {};
  const bindings = asList(data?.traffic?.bindings);
  const retests = asList(data?.retests?.retests || data?.retests);
  const body = el("div", {}, [
    el("div", { class: "ax-actions", style: "margin-bottom:10px;" }, [
      severityBadge(f.severity),
      statusBadge(f.status),
      el("button", { class: "ax-btn is-primary", text: "触发复测按钮", onClick: () => triggerRetestAction(ctx, findingId) }),
      el("button", {
        class: "ax-btn", text: "引用到 xSec 会话核验",
        onClick: async () => {
          await ctx.api.insertComposer(`请核验 ARTEX 漏洞 #${findingId}（${f.name || ""}，严重度 ${f.severity || ""}），检查其绑定流量证据并评估是否写入项目成果。`);
          showToast(ctx.root, "已插入 xSec 会话输入框");
        },
      }),
    ]),
    el("div", { class: "ax-card" }, [
      el("div", { class: "ax-card-title", text: `绑定证据流量（${bindings.length}）` }),
      bindings.length === 0 ? renderEmpty("该发现未绑定原始流量快照") : el("div", {}, bindings.map((b) =>
        el("div", { class: "ax-row", onClick: () => openTrafficDrawer(ctx, { source: "finding_evidence", findingId, bindingId: b.id, contextTaskId }) }, [
          el("div", { class: "ax-row-title", text: `#${b.id} [${b.role || "evidence"}] ${b.snapshot?.method || ""} ${b.snapshot?.url || b.note || ""}`.trim() }),
          el("div", { class: "ax-row-sub", text: b.snapshot?.status ? `HTTP ${b.snapshot.status} · ${b.note || ""}`.trim() : (b.note || "") }),
        ]),
      )),
    ]),
    sectionCard(`复测记录（${retests.length}）`, retests),
    el("div", { class: "ax-card" }, [
      el("div", { class: "ax-card-title", text: "漏洞详情与血缘链" }),
      el("pre", { class: "ax-pre", text: safeJsonText({ finding: f, lineage: data?.lineage }) }),
    ]),
  ]);
  openDrawer(ctx.root, `发现 #${findingId} · ${f.name || ""}`, body);
}

export async function triggerRetestAction(ctx, findingId) {
  try {
    await ctx.api.callMCP("xsec.artex.retests.trigger", { finding_id: String(findingId), notes: "" });
    showToast(ctx.root, `已触发 ARTEX 漏洞 #${findingId} 原生复测任务`);
  } catch (err) {
    showToast(ctx.root, err instanceof Error ? err.message : String(err));
  }
}

function statCard(label, val) {
  return el("div", { class: "ax-stat" }, [
    el("div", { class: "ax-stat-label", text: label }),
    el("div", { class: "ax-stat-val", text: String(val) }),
  ]);
}

function sectionCard(title, items) {
  return el("div", { class: "ax-card" }, [
    el("div", { class: "ax-card-title", text: title }),
    items.length === 0 ? el("div", { class: "ax-help", text: "暂无数据" }) : el("pre", { class: "ax-pre", text: safeJsonText(items) }),
  ]);
}
