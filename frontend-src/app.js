import { mountConversations } from "./conversations-view.js";
import { clear, el, iconButton, showToast, tabs } from "./dom.js";
import { createDrawer } from "./drawer.js";
import { errorLine, explainError } from "./errors.js";
import { mountFindings } from "./findings-view.js";
import { errorState } from "./region.js";
import { mountTasks } from "./tasks-view.js";
import { mountTraffic } from "./traffic-view.js";

const VIEWS = [
  { id: "tasks", label: "任务", mount: mountTasks },
  { id: "findings", label: "发现", mount: mountFindings },
  { id: "conversations", label: "对话", mount: mountConversations },
  { id: "traffic", label: "流量", mount: mountTraffic },
];
const POLL_MS = 10_000;
// 开销大的读取（一次要向 ARTEX 发多个请求）每 6 次轮询才刷新一回。
const FULL_EVERY = 6;

export function mountWorkspace(root, api, host) {
  const saved = host.getState?.() ?? {};
  const state = { view: "tasks", scope: "", taskId: "", tab: "progress", progressView: "feed", assetView: "list", draft: {}, ...saved };
  const conn = { info: null, error: null, stale: null };
  let current = null;
  let disposed = false;
  let ticks = 0;

  const topbar = el("header", { class: "ax-topbar" });
  const body = el("div", { class: "ax-body" });
  const shell = el("div", { class: "ax-shell" }, [topbar, body]);
  root.append(shell);

  const ctx = {
    api,
    state,
    drawer: createDrawer(root),
    persist: () => host.setState?.({ ...state }),
    toast: (message) => showToast(root, message),
    fail: (err) => showToast(root, errorLine(err), "danger"),
    onStale: (err) => { conn.stale = err; renderTopbar(); },
    openTask,
    async askAgent(text) {
      try {
        await api.insertComposer(text);
        showToast(root, "已写入会话输入框，发送后 Agent 开始处理");
      } catch {
        // 原始错误已由 rpc.js 写进日志；最常见的原因是面板旁边没有会话输入框。
        showToast(root, "没能写入会话输入框。在一个项目会话里打开 ARTEX 协同再试", "danger");
      }
    },
  };

  function openTask(taskId, tab = "progress") {
    Object.assign(state, { view: "tasks", taskId: String(taskId), tab });
    ctx.persist();
    ctx.drawer.close();
    showView();
  }

  async function connect() {
    renderTopbar();
    try {
      conn.info = await api.callMCP("xsec.artex.diagnostics");
      conn.error = null;
      conn.stale = null;
    } catch (err) {
      conn.info = null;
      conn.error = err;
    }
    if (disposed) return;
    renderTopbar();
    showView();
  }

  function showView() {
    current?.dispose?.();
    current = null;
    clear(body);
    if (conn.error) {
      body.append(el("div", { class: "ax-blocked" }, [errorState(conn.error, () => void connect())]));
      return;
    }
    renderTopbar();
    current = (VIEWS.find((view) => view.id === state.view) ?? VIEWS[0]).mount(ctx, body);
  }

  function renderTopbar() {
    const problem = conn.error ?? conn.stale;
    const label = problem ? explainError(problem).title : conn.info ? "已连接" : "正在连接";
    const tone = problem ? "is-danger" : conn.info ? "is-ok" : "";
    const detail = conn.info ? [conn.info.base_url, conn.info.health?.version && `版本 ${conn.info.health.version}`].filter(Boolean).join(" · ") : label;
    topbar.replaceChildren(
      tabs(VIEWS, state.view, (id) => {
        // 再点一次“任务”回到任务列表。
        if (id === "tasks" && state.view === "tasks") state.taskId = "";
        state.view = id;
        ctx.persist();
        showView();
      }, { label: "ARTEX 协同", className: "ax-nav" }),
      el("div", { class: "ax-conn", title: detail }, [el("span", { class: `ax-dot ${tone}` }), el("span", { class: "ax-conn-label", text: label })]),
      iconButton("refresh", "刷新", () => void refreshAll()),
    );
  }

  async function refreshAll() {
    conn.stale = null;
    if (conn.error) return connect();
    renderTopbar();
    current?.refresh?.({ full: true });
  }

  async function tick() {
    if (disposed || document.hidden) return;
    ticks += 1;
    if (conn.error) {
      // ARTEX 重新启动后自动恢复，不用用户再点重试。
      try {
        await api.callMCP("xsec.artex.diagnostics");
      } catch {
        return;
      }
      if (!disposed) await connect();
      return;
    }
    conn.stale = null;
    await current?.refresh?.({ full: ticks % FULL_EVERY === 0 });
    if (!disposed) renderStatusOnly();
  }

  // 轮询时只更新连接状态那一小块，不重画页签，避免抢走键盘焦点。
  function renderStatusOnly() {
    if (conn.stale) return;
    topbar.querySelector(".ax-dot")?.classList.replace("is-danger", "is-ok");
    const label = topbar.querySelector(".ax-conn-label");
    if (label && conn.info) label.textContent = "已连接";
  }

  const timer = setInterval(() => void tick(), POLL_MS);
  void connect();

  return {
    dispose() {
      disposed = true;
      clearInterval(timer);
      current?.dispose?.();
      ctx.drawer.close();
    },
  };
}
