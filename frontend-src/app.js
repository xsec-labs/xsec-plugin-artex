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

export function mountWorkspace(root, rpc, host) {
  const saved = host.getState?.() ?? {};
  const state = { view: "tasks", scope: "", taskId: "", tab: "progress", progressView: "feed", assetView: "list", draft: {}, ...saved };
  // error：开始时就连不上，整页显示原因；offline：用着用着断了；stale：某块内容没能刷新。
  const conn = { info: null, error: null, offline: null, stale: null };
  let current = null;
  let disposed = false;
  let ticks = 0;

  // 每次请求的结果都反映到顶部的连接状态，内容区显示什么都不会和它矛盾。
  const api = {
    ...rpc,
    async callMCP(...args) {
      try {
        const result = await rpc.callMCP(...args);
        conn.offline = null;
        renderStatus();
        return result;
      } catch (err) {
        if (explainError(err).connection) conn.offline = err;
        renderStatus();
        throw err;
      }
    },
  };

  const topbar = el("header", { class: "ax-topbar" });
  const status = el("div", { class: "ax-conn" });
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
    onStale: (err) => {
      if (err && explainError(err).connection) return;
      conn.stale = err;
      renderStatus();
    },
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
    conn.stale = null;
    clear(body);
    if (conn.error) {
      body.append(el("div", { class: "ax-blocked" }, [errorState(conn.error, () => void connect())]));
      return;
    }
    renderTopbar();
    current = (VIEWS.find((view) => view.id === state.view) ?? VIEWS[0]).mount(ctx, body);
  }

  function renderTopbar() {
    renderStatus();
    topbar.replaceChildren(
      tabs(VIEWS, state.view, (id) => {
        // 再点一次“任务”回到任务列表。
        if (id === "tasks" && state.view === "tasks") state.taskId = "";
        state.view = id;
        ctx.persist();
        showView();
      }, { label: "ARTEX 协同", className: "ax-nav" }),
      status,
      iconButton("refresh", "刷新", () => void refreshAll()),
    );
  }

  // 只更新连接状态这一小块，不重画页签，避免抢走键盘焦点。
  function renderStatus() {
    const problem = conn.error ?? conn.offline ?? conn.stale;
    const label = problem ? explainError(problem).title : conn.info ? "已连接" : "正在连接";
    const tone = problem ? "is-danger" : conn.info ? "is-ok" : "";
    status.title = conn.info ? [conn.info.base_url, conn.info.health?.version && `版本 ${conn.info.health.version}`].filter(Boolean).join(" · ") : label;
    if (status.textContent !== label) status.replaceChildren(el("span", { class: `ax-dot ${tone}` }), el("span", { class: "ax-conn-label", text: label }));
  }

  async function refreshAll() {
    if (conn.error) return connect();
    conn.stale = null;
    renderStatus();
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
    // 没人撤回的刷新失败提示在整份刷新时清掉，还失败的会重新报上来。
    const full = ticks % FULL_EVERY === 0;
    if (full) conn.stale = null;
    current?.refresh?.({ full });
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
