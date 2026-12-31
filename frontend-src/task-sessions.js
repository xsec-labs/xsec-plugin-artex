import { mountChat } from "./chat-panel.js";
import { badge, button, clear, el, emptyState, redraw, searchInput, statusBadge, subline, tabs } from "./dom.js";
import { NODE_STATE, formatTime, lookup, relativeTime } from "./labels.js";
import { listOf } from "./model.js";
import { createRegion, moreButton } from "./region.js";
import { parseIntent, sortIntents } from "./view-models.js";

const BASE_SESSIONS = [
  { id: "main", label: "主 Agent" },
  { id: "plan", label: "规划" },
];
const WORKER_FILTERS = [
  { id: "all", label: "全部" },
  { id: "active", label: "进行中" },
  { id: "done", label: "已完成" },
];
const ACTIVE_STATES = new Set(["running", "claimed", "exploring", "active", "open", "pending", "queued"]);
const DONE_STATES = new Set(["done", "completed", "closed", "failed", "error"]);
const WORKER_BATCH = 50;

export function mountSessions(ctx, host) {
  const taskId = ctx.task().id;
  const state = { mainStatus: lookup(NODE_STATE, "idle"), intents: [], active: "main", chat: null };
  const bar = el("div", { class: "ax-session-bar" });
  const body = el("div", { class: "ax-chat" });
  host.append(bar, body);

  const open = (key) => {
    state.active = key;
    renderSessionBar(bar, { state, onSelect: open, onPickWorker: () => openWorkerPicker(ctx, state, open) });
    state.chat?.dispose();
    state.chat = mountChat(ctx, body, buildSessionChat(ctx, { taskId, key, onBackMain: () => open("main") }));
  };

  const region = createRegion(bar, {
    rows: 1,
    load: () => ctx.api.callMCP("xsec.artex.tasks.sessions.list", { task_id: taskId }),
    render(data) {
      state.mainStatus = lookup(NODE_STATE, data?.chat_status?.running ? "running" : "idle");
      state.intents = sortIntents(listOf(data?.intents, "items", "intents").map(parseIntent));
      renderSessionBar(bar, { state, onSelect: open, onPickWorker: () => openWorkerPicker(ctx, state, open) });
    },
    onStale: ctx.onStale,
  });

  void region.reload().then(() => open("main"));
  return {
    refresh({ full } = {}) {
      if (full && !bar.contains(document.activeElement)) void region.refresh();
      void state.chat?.refresh();
    },
    dispose() { region.dispose(); state.chat?.dispose(); },
  };
}

function renderSessionBar(bar, { state, onSelect, onPickWorker }) {
  const activeWorker = state.intents.find((it) => it.key === state.active);
  const runningCount = state.intents.filter((it) => it.stateKey === "running").length;
  const workerLabel = state.intents.length === 0
    ? "子任务"
    : (runningCount > 0 ? `子任务 ${runningCount}/${state.intents.length}` : `子任务 ${state.intents.length}`);

  redraw(bar, [
    tabs(BASE_SESSIONS, activeWorker ? "" : state.active, onSelect, { label: "任务会话", className: "ax-seg" }),
    state.active === "main" ? statusBadge(state.mainStatus) : "",
    state.intents.length > 0 ? button(workerLabel, onPickWorker, { variant: activeWorker ? "primary" : "" }) : "",
    activeWorker ? el("span", { class: "ax-session-current" }, [
      el("strong", { text: `#${activeWorker.id} ${activeWorker.summary}`, title: activeWorker.summary }),
      statusBadge(activeWorker.status),
    ]) : "",
  ]);
}

function openWorkerPicker(ctx, state, onSelect) {
  let scope = "all";
  let query = "";
  let shown = WORKER_BATCH;

  ctx.drawer.open(`子任务会话（${state.intents.length}）`, (host) => {
    const controls = el("div", { class: "ax-session-pick" });
    const list = el("div");
    host.append(controls, list);

    const paintList = () => {
      clear(list);
      const matched = filterWorkers(state.intents, scope, query);
      if (matched.length === 0) {
        list.append(emptyState(query ? "没有匹配的子任务" : "这个状态下没有子任务"));
        return;
      }
      const visible = matched.slice(0, shown);
      list.append(el("div", { class: "ax-rows" }, visible.map((it) => workerRow(it, state.active, () => {
        ctx.drawer.close();
        onSelect(it.key);
      }))));
      if (matched.length > visible.length) {
        list.append(moreButton(() => { shown += WORKER_BATCH; paintList(); }, `加载更多（剩余 ${matched.length - visible.length}）`));
      }
    };

    const paintControls = () => {
      const counts = {
        all: state.intents.length,
        active: state.intents.filter((it) => ACTIVE_STATES.has(it.stateKey)).length,
        done: state.intents.filter((it) => DONE_STATES.has(it.stateKey)).length,
      };
      controls.replaceChildren(
        tabs(WORKER_FILTERS.map((f) => ({ ...f, count: counts[f.id] })), scope, (next) => {
          scope = next;
          shown = WORKER_BATCH;
          paintControls();
          paintList();
        }, { label: "子任务状态", className: "ax-seg" }),
        searchInput(query, (next) => { query = next; shown = WORKER_BATCH; paintList(); }, { label: "搜索子任务", live: true }),
      );
    };

    paintControls();
    paintList();
  });
}

function filterWorkers(intents, scope, query) {
  const needle = query.toLowerCase();
  return intents.filter((it) => {
    if (scope === "active" && !ACTIVE_STATES.has(it.stateKey)) return false;
    if (scope === "done" && !DONE_STATES.has(it.stateKey)) return false;
    if (!needle) return true;
    return `${it.id} ${it.vulnclass} ${it.summary}`.toLowerCase().includes(needle);
  });
}

function workerRow(intent, activeKey, onChoose) {
  return el("button", {
    type: "button", class: "ax-row", "data-id": intent.key, "aria-current": intent.key === activeKey ? "true" : undefined,
    onClick: onChoose,
  }, [
    el("span", { class: "ax-row-main" }, [
      el("span", { class: "ax-row-title is-clamp2", text: intent.summary, title: intent.summary }),
      subline([
        `#${intent.id}`,
        intent.vulnclass && badge(intent.vulnclass),
        intent.ts && el("span", { title: formatTime(intent.ts), text: relativeTime(intent.ts) }),
      ]),
    ]),
    statusBadge(intent.status),
  ]);
}

function buildSessionChat(ctx, { taskId, key, onBackMain }) {
  const writable = key === "main";
  return {
    loadPage: async (before, limit) => {
      const result = await ctx.api.callMCP("xsec.artex.tasks.sessions.messages", { task_id: taskId, session: key, before: before || undefined, limit });
      return bySeq(listOf(result?.history ?? result, "items"));
    },
    loadDetail: async (step) => (await ctx.api.callMCP("xsec.artex.tasks.sessions.messages", { task_id: taskId, seq: Number(step.seq ?? step.id) }))?.detail,
    send: writable ? (message) => ctx.api.callMCP("xsec.artex.tasks.main-message.send", { task_id: taskId, message }) : null,
    placeholder: "给主 Agent 补充说明",
    emptyText: "还没有记录",
    draftKey: `task:${taskId}`,
    footer: el("div", { class: "ax-composer is-note" }, [
      el("span", { class: "ax-muted", text: "子任务只能查看" }),
      button("给主 Agent 发消息", onBackMain),
    ]),
  };
}

export function bySeq(items) {
  return items.map((item) => ({ ...item, seq: item.seq ?? item.id })).sort((a, b) => Number(a.seq) - Number(b.seq));
}
