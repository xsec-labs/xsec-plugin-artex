import { mountAssets } from "./task-assets.js";
import { openCreateTask } from "./create-task.js";
import { button, clear, el, emptyState, iconButton, searchInput, statusBadge, subline, tabs, withBusy } from "./dom.js";
import { SEVERITY, formatTime, lookup, relativeTime } from "./labels.js";
import { nextStep, parseTaskList, pendingOf, verifyTaskPrompt } from "./model.js";
import { createRegion } from "./region.js";
import { mountTaskFindings } from "./task-findings.js";
import { mountProgress } from "./task-progress.js";
import { mountReport } from "./task-report.js";
import { mountSessions } from "./task-sessions.js";

const TABS = [
  { id: "progress", label: "进展", mount: mountProgress },
  { id: "findings", label: "发现", mount: mountTaskFindings },
  { id: "sessions", label: "会话", mount: mountSessions },
  { id: "assets", label: "资产", mount: mountAssets },
  { id: "report", label: "报告", mount: mountReport },
];
const SEARCH_FROM = 8;

export function mountTasks(ctx, host) {
  const { state } = ctx;
  let tasks = [];
  let query = "";
  let page = null;

  const listHead = el("div", { class: "ax-list-head" });
  const listBody = el("div", { class: "ax-scroll" });
  const detail = el("div", { class: "ax-detail" });
  const split = el("div", { class: "ax-split" }, [el("aside", { class: "ax-side" }, [listHead, listBody]), detail]);
  host.append(split);

  const region = createRegion(listBody, {
    load: () => ctx.api.callMCP("xsec.artex.tasks.list", { include_archives: false, include_meta: false }),
    render: (result) => {
      tasks = parseTaskList(result);
      // 项目里还没有关联任务时先给看全部，否则默认只看本项目的。
      if (!state.scope) state.scope = tasks.some((t) => t.bound) ? "project" : "all";
      if (state.taskId && !tasks.some((t) => t.id === state.taskId)) state.taskId = "";
      renderList();
      syncDetail();
    },
    onStale: ctx.onStale,
  });

  const visible = () => tasks
    .filter((t) => state.scope === "all" || t.bound)
    .filter((t) => !query || `${t.id} ${t.name} ${t.goal}`.toLowerCase().includes(query.toLowerCase()));

  function renderList() {
    const bound = tasks.filter((t) => t.bound).length;
    listHead.replaceChildren(
      tabs([{ id: "project", label: "本项目", count: bound }, { id: "all", label: "全部", count: tasks.length }], state.scope, (scope) => {
        state.scope = scope;
        ctx.persist();
        renderList();
      }, { label: "任务范围", className: "ax-seg" }),
      button("下发任务", create, { variant: "primary", iconName: "plus" }),
    );
    if (tasks.length >= SEARCH_FROM) {
      listHead.append(searchInput(query, (value) => { query = value; renderList(); }, { label: "搜索任务" }));
    }
    clear(listBody);
    const items = visible();
    if (items.length > 0) listBody.append(...items.map(taskRow));
    else if (query) listBody.append(emptyState("没有匹配的任务"));
    else if (tasks.length === 0) listBody.append(emptyState("还没有 ARTEX 任务"));
    else listBody.append(emptyState("本项目还没有 ARTEX 任务", { detail: "可以从“全部”里选一个关联进来" }));
    split.classList.toggle("has-task", Boolean(state.taskId));
  }

  function taskRow(task) {
    return el("button", {
      type: "button", class: "ax-row", "data-id": task.id, "aria-current": task.id === state.taskId ? "true" : undefined,
      onClick: () => select(task.id),
    }, [
      el("span", { class: "ax-row-main" }, [
        el("span", { class: "ax-row-title", text: task.name }),
        subline([
          `#${task.id}`,
          task.createdAt && el("span", { title: formatTime(task.createdAt), text: relativeTime(task.createdAt) }),
          state.scope === "all" && task.bound && "本项目",
        ]),
      ]),
      el("span", { class: "ax-row-end" }, [statusBadge(task.status), severityDots(task.findings)]),
    ]);
  }

  function select(taskId) {
    state.taskId = taskId;
    state.tab = "progress";
    ctx.persist();
    renderList();
    syncDetail();
  }

  function create() {
    openCreateTask(ctx, async (taskId) => {
      state.scope = "project";
      if (taskId) state.taskId = String(taskId);
      state.tab = "progress";
      ctx.persist();
      await region.refresh();
    });
  }

  function syncDetail() {
    const task = tasks.find((t) => t.id === state.taskId);
    if (!task) {
      page?.dispose();
      page = null;
      detail.replaceChildren(tasks.length > 0 ? emptyState("选择一个任务查看进展") : "");
      return;
    }
    if (page?.taskId === task.id) {
      page.update(task);
      return;
    }
    page?.dispose();
    page = mountTaskPage(ctx, detail, task, {
      onBack: () => select(""),
      onBindingChanged: () => region.refresh(),
    });
  }

  void region.reload();

  return {
    async refresh(options) {
      await region.refresh();
      page?.refresh(options);
    },
    dispose() {
      region.dispose();
      page?.dispose();
    },
  };
}

function severityDots(counts) {
  if (counts.length === 0) return null;
  const text = counts.map((c) => `${lookup(SEVERITY, c.key).label} ${c.count}`).join("，");
  return el("span", { class: "ax-sev-dots", title: text, "aria-label": text }, counts.map((c) =>
    el("span", { class: `is-${lookup(SEVERITY, c.key).tone}` }, [String(c.count)])));
}

function mountTaskPage(ctx, host, initial, { onBack, onBindingChanged }) {
  const { state } = ctx;
  let task = initial;
  let pending = 0;
  let tab = null;
  let headSignature = "";

  const head = el("div", { class: "ax-task-head" });
  const step = el("div");
  const tabBar = el("div");
  const body = el("div", { class: "ax-tab-body" });
  host.replaceChildren(head, step, tabBar, body);

  const taskCtx = {
    ...ctx,
    task: () => task,
    showTab,
  };

  function renderHead() {
    const signature = JSON.stringify([task, pending, state.tab]);
    if (signature === headSignature) return;
    headSignature = signature;
    const bind = button(task.bound ? "取消关联" : "关联到本项目", () => withBusy(bind, async () => {
      try {
        await ctx.api.callMCP("xsec.artex.project-tasks.bind", { task_id: task.id, action: task.bound ? "unbind" : "bind" });
        await onBindingChanged();
      } catch (err) {
        ctx.fail(err);
      }
    }), { variant: task.bound ? "ghost" : "" });
    head.replaceChildren(
      el("div", { class: "ax-task-title" }, [
        iconButton("back", "返回任务列表", onBack, { class: "ax-iconbtn ax-only-narrow" }),
        el("h2", { text: task.name, title: task.name }),
        statusBadge(task.status),
        bind,
      ]),
      task.goal && task.goal !== task.name ? el("p", { class: "ax-task-goal", text: task.goal, title: task.goal }) : "",
    );
    renderStep();
    tabBar.replaceChildren(tabs(TABS.map((t) => ({ ...t, count: t.id === "findings" ? task.findingTotal : 0 })), state.tab, showTab, { label: "任务内容" }));
  }

  function renderStep() {
    const next = nextStep(task, pending);
    if (!next) return step.replaceChildren();
    const run = {
      verify: () => ctx.askAgent(verifyTaskPrompt(task)),
      message: () => showTab("sessions"),
      approvals: () => { state.progressView = "approvals"; showTab("progress", true); },
    }[next.action];
    step.replaceChildren(el("div", { class: `ax-step is-${next.tone}`, role: "status" }, [
      el("div", { class: "ax-step-text" }, [el("strong", { text: next.title }), next.detail && el("span", { text: next.detail })]),
      button(next.label, run, { variant: next.primary ? "primary" : "" }),
    ]));
  }

  function showTab(id, force = false) {
    if (id === state.tab && tab && !force) return;
    state.tab = id;
    ctx.persist();
    renderHead();
    tab?.dispose?.();
    body.replaceChildren();
    tab = TABS.find((t) => t.id === id).mount(taskCtx, body);
  }

  // 等人审批时测试会停下，所以不管打开的是哪个标签，页头都要读待审批数。
  async function loadPending() {
    try {
      const result = await ctx.api.callMCP("xsec.artex.intercept.list", { task_id: initial.id, page: 1, size: 1, include_pending: true });
      pending = pendingOf(result, initial.id).length;
      renderHead();
    } catch (err) {
      ctx.onStale(err);
    }
  }

  showTab(TABS.some((t) => t.id === state.tab) ? state.tab : "progress", true);
  void loadPending();

  return {
    taskId: initial.id,
    update(next) {
      task = next;
      renderHead();
    },
    refresh(options) {
      void loadPending();
      tab?.refresh?.(options);
    },
    dispose: () => tab?.dispose?.(),
  };
}

