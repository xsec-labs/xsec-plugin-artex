import { mountChat } from "./chat-panel.js";
import { button, el, redraw, select, statusBadge } from "./dom.js";
import { NODE_STATE, lookup } from "./labels.js";
import { listOf } from "./model.js";
import { createRegion } from "./region.js";

export function mountSessions(ctx, host) {
  const taskId = ctx.task().id;
  let sessions = [];
  let active = "main";
  let chat = null;

  const bar = el("div", { class: "ax-toolbar" });
  const body = el("div", { class: "ax-chat" });
  host.append(bar, body);

  const region = createRegion(bar, {
    rows: 1,
    load: () => ctx.api.callMCP("xsec.artex.tasks.sessions.list", { task_id: taskId }),
    render(data) {
      sessions = [
        { key: "main", label: "主 Agent", status: lookup(NODE_STATE, data?.chat_status?.running ? "running" : "idle") },
        { key: "plan", label: "规划" },
        ...listOf(data?.intents, "items", "intents").map((it) => ({ key: `intent:${it.id}`, label: `#${it.id} ${it.payload || it.summary || "子任务"}`, status: lookup(NODE_STATE, it.state) })),
      ];
      renderBar();
    },
    onStale: ctx.onStale,
  });

  function renderBar() {
    const current = sessions.find((s) => s.key === active) ?? sessions[0];
    redraw(bar, [
      select(sessions.map((s) => ({ value: s.key, label: s.label })), current.key, open, { label: "会话" }),
      current.status ? statusBadge(current.status) : "",
    ]);
  }

  function open(key) {
    active = key;
    renderBar();
    chat?.dispose();
    const writable = key === "main";
    chat = mountChat(ctx, body, {
      loadPage: async (before, limit) => {
        const result = await ctx.api.callMCP("xsec.artex.tasks.sessions.messages", { task_id: taskId, session: key, before: before || undefined, limit });
        return bySeq(listOf(result?.history ?? result, "items"));
      },
      loadDetail: async (step) => (await ctx.api.callMCP("xsec.artex.tasks.sessions.messages", { task_id: taskId, seq: Number(step.seq ?? step.id) }))?.detail,
      send: writable ? (message) => ctx.api.callMCP("xsec.artex.tasks.main-message.send", { task_id: taskId, message }) : null,
      placeholder: "给主 Agent 补充说明",
      emptyText: "还没有记录",
      draftKey: `task:${taskId}`,
      footer: el("div", { class: "ax-composer is-note" }, [el("span", { class: "ax-muted", text: "子任务只能查看" }), button("给主 Agent 发消息", () => open("main"))]),
    });
  }

  void region.reload().then(() => open("main"));
  return {
    refresh({ full } = {}) {
      if (full && !bar.contains(document.activeElement)) void region.refresh();
      void chat?.refresh();
    },
    dispose() {
      region.dispose();
      chat?.dispose();
    },
  };
}

export function bySeq(items) {
  return items.map((item) => ({ ...item, seq: item.seq ?? item.id })).sort((a, b) => Number(a.seq) - Number(b.seq));
}
