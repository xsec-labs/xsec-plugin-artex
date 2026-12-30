import { asList, badge, clear, el, openDrawer, renderEmpty, renderErrorBox, safeJsonText, showToast, statusBadge } from "./dom.js";
import { renderBroadcastTab, renderFindingsTable, renderGraphTab, renderOverviewTab, renderSessionsTab, renderTaskFindingsTab } from "./task-tabs-core.js";
import { renderAssetsTab, renderCoverageTab, renderInterceptTab, renderReportTab, renderRetestsTab } from "./task-tabs-extra.js";
import { openTrafficDrawer } from "./traffic-drawer.js";

const TASK_TABS = [
  { id: "sessions", label: "会话", render: renderSessionsTab },
  { id: "overview", label: "总览", render: renderOverviewTab },
  { id: "graph", label: "探索链路", render: renderGraphTab },
  { id: "broadcast", label: "播报板", render: renderBroadcastTab },
  { id: "findings", label: "发现", render: renderTaskFindingsTab },
  { id: "retests", label: "复测", render: renderRetestsTab },
  { id: "assets", label: "测试资产", render: renderAssetsTab },
  { id: "coverage", label: "资产覆盖图", render: renderCoverageTab },
  { id: "intercept", label: "拦截审批", render: renderInterceptTab },
  { id: "report", label: "报告", render: renderReportTab },
];

export async function renderTasksWorkspace(ctx, hostEl) {
  const state = { onlyBound: false, tasks: [], boundSet: new Set(), selectedId: "", activeTab: "overview" };
  clear(hostEl);
  const left = el("div", { class: "ax-pane-left" });
  const right = el("div", { class: "ax-pane-right" });
  hostEl.append(el("div", { class: "ax-split" }, [left, right]));

  async function refreshTasks() {
    const res = await ctx.api.callMCP("xsec.artex.tasks.list", { include_archives: false, include_meta: false });
    state.tasks = asList(res?.active_tasks?.tasks || res?.tasks);
    state.boundSet = new Set(asList(res?.project_bindings).map((b) => String(b.artex_task_id)));
    if (!state.selectedId && state.tasks.length > 0) state.selectedId = String(state.tasks[0].id);
    renderLeft();
    await renderRight();
  }

  function renderLeft() {
    clear(left);
    const visible = state.onlyBound ? state.tasks.filter((t) => state.boundSet.has(String(t.id))) : state.tasks;
    const bar = el("div", { class: "ax-toolbar" }, [
      el("button", { class: "ax-btn is-primary", text: "+ 下发任务", onClick: () => openCreateTaskDrawer(ctx, refreshTasks) }),
      el("button", {
        class: state.onlyBound ? "ax-btn is-primary" : "ax-btn", text: "本项目",
        onClick: () => { state.onlyBound = !state.onlyBound; renderLeft(); },
      }),
    ]);
    const list = el("div", { class: "ax-scroll" }, visible.length === 0
      ? [renderEmpty("暂无 ARTEX 任务")]
      : visible.map((t) => {
          const tid = String(t.id);
          const isBound = state.boundSet.has(tid);
          return el("div", {
            class: tid === state.selectedId ? "ax-row is-selected" : "ax-row",
            onClick: () => { state.selectedId = tid; renderLeft(); void renderRight(); },
          }, [
            el("div", { class: "ax-row-title", text: `#${tid} ${t.name || t.description || "未命名任务"}` }),
            el("div", { class: "ax-row-sub" }, [statusBadge(t.status), isBound ? badge("本项目", "accent") : null]),
          ]);
        }));
    left.append(bar, list);
  }

  async function renderRight() {
    clear(right);
    if (!state.selectedId) {
      right.append(renderEmpty("请在左侧选择或下发一个 ARTEX 任务"));
      return;
    }
    const isBound = state.boundSet.has(state.selectedId);
    const header = el("div", { class: "ax-toolbar" }, [
      el("strong", { text: `任务 #${state.selectedId}`, style: "flex:1;" }),
      el("button", {
        class: "ax-btn", text: isBound ? "解除项目绑定" : "绑定到当前项目",
        onClick: async () => {
          await ctx.api.callMCP("xsec.artex.project-tasks.bind", { task_id: state.selectedId, action: isBound ? "unbind" : "bind" });
          await refreshTasks();
        },
      }),
    ]);
    const tabBar = el("div", { class: "ax-tabs" }, TASK_TABS.map((tab) =>
      el("button", {
        class: tab.id === state.activeTab ? "ax-tab is-active" : "ax-tab", text: tab.label,
        onClick: () => { state.activeTab = tab.id; void renderRight(); },
      }),
    ));
    const tabBody = el("div", { style: "flex:1;min-height:0;display:flex;flex-direction:column;overflow:hidden;" });
    right.append(header, tabBar, tabBody);
    const current = TASK_TABS.find((t) => t.id === state.activeTab) || TASK_TABS[0];
    try {
      await current.render(ctx, tabBody, state.selectedId);
    } catch (err) {
      clear(tabBody);
      tabBody.append(renderErrorBox(err instanceof Error ? err.message : String(err), renderRight));
    }
  }

  await refreshTasks();
}

function openCreateTaskDrawer(ctx, onCreated) {
  const nameIn = el("input", { class: "ax-input", placeholder: "例如：内网门户授权渗透评估" });
  const goalIn = el("input", { class: "ax-input", placeholder: "例如：核查登录鉴权、IDOR 与未授权 API" });
  const descIn = el("textarea", { class: "ax-textarea", placeholder: "写明客户授权目标地址、测试账号与操作边界..." });
  let closeDrawer = () => {};
  const submitBtn = el("button", {
    class: "ax-btn is-primary", text: "确认下发给 ARTEX",
    onClick: async () => {
      submitBtn.disabled = true;
      try {
        await ctx.api.callMCP("xsec.artex.tasks.create", {
          name: nameIn.value.trim(), goal: goalIn.value.trim(), description: descIn.value.trim(), coverage_enabled: true,
        });
        showToast(ctx.root, "已向 ARTEX 下发任务并自动绑定到当前项目");
        closeDrawer();
        await onCreated();
      } catch (err) {
        showToast(ctx.root, err instanceof Error ? err.message : String(err));
      } finally {
        submitBtn.disabled = false;
      }
    },
  });
  closeDrawer = openDrawer(ctx.root, "下发 ARTEX 测试任务", el("div", {}, [
    el("div", { class: "ax-field" }, [el("label", { text: "任务名称" }), nameIn]),
    el("div", { class: "ax-field" }, [el("label", { text: "测试目标（Goal）" }), goalIn]),
    el("div", { class: "ax-field" }, [el("label", { text: "授权范围与背景说明（Description）" }), descIn]),
    submitBtn,
  ]));
}

export async function renderGlobalConversations(ctx, hostEl) {
  const data = await ctx.api.callMCP("xsec.artex.conversations.list", { include_agents: true });
  const convs = asList(data?.conversations?.conversations || data?.conversations);
  const agents = asList(data?.agents?.agents || data?.agents);
  const defaultAgent = agents.find((a) => a.key === "auto")?.key || agents[0]?.key || "auto";
  let activeId = convs[0]?.id || 0;
  let selectedAgent = defaultAgent;
  clear(hostEl);
  const left = el("div", { class: "ax-pane-left" });
  const right = el("div", { class: "ax-pane-right" });
  hostEl.append(el("div", { class: "ax-split" }, [left, right]));

  function renderLeft() {
    clear(left);
    const bar = el("div", { class: "ax-toolbar" }, [
      el("button", { class: "ax-btn is-primary", text: "+ 新建对话", onClick: () => { activeId = 0; renderLeft(); void loadMsgs(); } }),
    ]);
    const list = el("div", { class: "ax-scroll" }, convs.length === 0 ? [renderEmpty("暂无全局对话")] : convs.map((c) =>
      el("div", {
        class: c.id === activeId ? "ax-row is-selected" : "ax-row",
        onClick: () => { activeId = c.id; renderLeft(); void loadMsgs(); },
      }, [el("div", { class: "ax-row-title", text: c.title || `对话 #${c.id}` }), el("div", { class: "ax-row-sub", text: c.agent_key || "" })]),
    ));
    left.append(bar, list);
  }

  async function loadMsgs() {
    clear(right);
    const scroll = el("div", { class: "ax-scroll" });
    if (activeId > 0) {
      const res = await ctx.api.callMCP("xsec.artex.conversations.messages", { conversation_id: activeId, limit: 80 });
      const items = asList(res?.items);
      if (items.length === 0) scroll.append(renderEmpty("该对话暂无消息"));
      for (const m of items) {
        scroll.append(el("div", { class: "ax-card" }, [
          el("div", { class: "ax-card-title", text: `#${m.seq ?? ""} ${m.kind || ""}` }),
          el("div", { text: m.summary || safeJsonText(m) }),
        ]));
      }
    } else {
      scroll.append(renderEmpty(`选择 Agent（当前：${selectedAgent}）并输入首条消息新建 ARTEX 对话`));
    }
    const agentSel = activeId === 0 && agents.length > 0
      ? el("select", {
          class: "ax-select", style: "max-width:140px;",
          onChange: (e) => { selectedAgent = e.target.value; },
        }, agents.map((a) => el("option", { value: a.key, text: a.name || a.key, selected: a.key === selectedAgent })))
      : null;
    const input = el("input", { class: "ax-input", placeholder: "输入消息（支持 @task 引用关联任务）..." });
    const sendBtn = el("button", {
      class: "ax-btn is-primary", text: "发送",
      onClick: async () => {
        const msg = input.value.trim();
        if (!msg) return;
        const sent = await ctx.api.callMCP("xsec.artex.conversations.send", {
          conversation_id: activeId || undefined, agent_key: activeId ? undefined : selectedAgent, message: msg,
        });
        input.value = "";
        if (sent?.conversation_id) activeId = Number(sent.conversation_id);
        await loadMsgs();
      },
    });
    right.append(scroll, el("div", { class: "ax-composer" }, [agentSel, input, sendBtn]));
  }

  renderLeft();
  await loadMsgs();
}

export async function renderGlobalFindings(ctx, hostEl) {
  const state = { view: "flat", query: "", severity: "" };
  clear(hostEl);
  const bar = el("div", { class: "ax-toolbar" });
  const body = el("div", { class: "ax-scroll" });
  hostEl.append(bar, body);

  async function load() {
    clear(body);
    const res = await ctx.api.callMCP("xsec.artex.findings.list", {
      view: state.view, query: state.query || undefined, severity: state.severity || undefined, page: 1, limit: 50,
    });
    if (state.view === "flat") {
      body.append(renderFindingsTable(ctx, asList(res?.items || res), ""));
    } else {
      body.append(el("pre", { class: "ax-pre", text: safeJsonText(res) }));
    }
  }

  const viewSel = el("select", { class: "ax-select", style: "max-width:140px;" }, [
    el("option", { value: "flat", text: "平铺列表" }),
    el("option", { value: "groups", text: "按漏洞分组" }),
    el("option", { value: "asset_tree", text: "按资产树" }),
    el("option", { value: "stats", text: "全局统计" }),
  ]);
  const qIn = el("input", { class: "ax-input", style: "max-width:220px;", placeholder: "搜索漏洞关键词..." });
  bar.append(
    viewSel, qIn,
    el("button", { class: "ax-btn is-primary", text: "查询", onClick: () => { state.view = viewSel.value; state.query = qIn.value; void load(); } }),
  );
  await load();
}

export async function renderGlobalTraffic(ctx, hostEl) {
  const state = { host: "", method: "", query: "", page: 0 };
  clear(hostEl);
  const bar = el("div", { class: "ax-toolbar" });
  const body = el("div", { class: "ax-scroll" });
  hostEl.append(bar, body);

  async function load() {
    clear(body);
    const res = await ctx.api.callMCP("xsec.artex.traffic.list", {
      page: state.page, size: 50, host: state.host || undefined,
      method: state.method || undefined, query: state.query || undefined, include_hosts: true,
    });
    const items = asList(res?.traffic?.items || res?.traffic?.exchanges || res?.traffic);
    if (items.length === 0) {
      body.append(renderEmpty("暂无匹配流量记录"));
      return;
    }
    const rows = items.map((t) => el("tr", { style: "cursor:pointer;", onClick: () => openTrafficDrawer(ctx, { source: "proxy", exchangeId: t.id }) }, [
      el("td", { text: String(t.id ?? "—") }),
      el("td", {}, [badge(t.method || "GET", "accent")]),
      el("td", { text: String(t.status ?? "—") }),
      el("td", { text: t.host || "—" }),
      el("td", { text: t.path || t.url || "—" }),
    ]));
    body.append(el("table", { class: "ax-table" }, [
      el("thead", {}, [el("tr", {}, ["ID", "方法", "状态", "Host", "路径"].map((h) => el("th", { text: h })))]),
      el("tbody", {}, rows),
    ]));
  }

  const hostIn = el("input", { class: "ax-input", style: "max-width:180px;", placeholder: "Host 过滤..." });
  const qIn = el("input", { class: "ax-input", style: "max-width:200px;", placeholder: "路径/关键词..." });
  bar.append(
    hostIn, qIn,
    el("button", { class: "ax-btn is-primary", text: "检索流量", onClick: () => { state.host = hostIn.value; state.query = qIn.value; state.page = 0; void load(); } }),
  );
  await load();
}
