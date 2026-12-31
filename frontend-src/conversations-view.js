import { mountChat } from "./chat-panel.js";
import { badge, button, clear, el, emptyState, iconButton, searchInput, select, subline, tabs } from "./dom.js";
import { formatTime, relativeTime } from "./labels.js";
import { listOf } from "./model.js";
import { createRegion, moreButton } from "./region.js";
import { bySeq } from "./task-sessions.js";
import { normalizeConversations } from "./view-models.js";

const NEW = "0";
const DEFAULT_AGENT = "auto";
const LIST_BATCH = 50;
const SCOPE_MINE = "mine";
const SCOPE_TRIGGERED = "triggered";

export function mountConversations(ctx, host) {
  const ui = {
    conversations: [],
    agents: [],
    scope: ctx.state.conversationScope === SCOPE_TRIGGERED ? SCOPE_TRIGGERED : SCOPE_MINE,
    active: ctx.state.conversationId || "",
    agent: DEFAULT_AGENT,
    query: "",
    shown: LIST_BATCH,
    narrowChat: false,
    chat: null,
  };

  const listHead = el("div", { class: "ax-list-head" });
  const listBody = el("div", { class: "ax-scroll" });
  const chatHead = el("div", { class: "ax-chat-head" });
  const chatBody = el("div", { class: "ax-chat" });
  const split = el("div", { class: "ax-split is-chat" }, [
    el("aside", { class: "ax-side" }, [listHead, listBody]),
    el("div", { class: "ax-detail" }, [chatHead, chatBody]),
  ]);
  host.append(split);

  const actions = createActions({ ctx, ui, split, listHead, listBody, chatHead, chatBody });
  const region = createRegion(listBody, {
    load: () => ctx.api.callMCP("xsec.artex.conversations.list", { include_agents: true }),
    render: (data) => actions.onLoaded(data),
    onStale: ctx.onStale,
  });
  actions.setRegion(region);

  void region.reload();
  return {
    refresh({ full } = {}) {
      if (full && !listHead.contains(document.activeElement)) void region.refresh();
      void ui.chat?.refresh();
    },
    dispose() { region.dispose(); ui.chat?.dispose(); },
  };
}

function createActions({ ctx, ui, split, listHead, listBody, chatHead, chatBody }) {
  let region = null;

  const paintAll = () => {
    split.classList.toggle("has-task", ui.narrowChat);
    renderSidebarHead(listHead, { ui, onScope, onSearch, onNew: () => open(NEW, { enterNarrow: true }) });
    renderSidebarList(listBody, { ui, onOpen: (id) => open(id, { enterNarrow: true }), onMore });
    renderChatHeader(chatHead, { ui, onBack: () => { ui.narrowChat = false; split.classList.remove("has-task"); }, onAgent: (v) => { ui.agent = v; } });
  };

  const onScope = (scope) => {
    ui.scope = scope;
    ui.shown = LIST_BATCH;
    ctx.state.conversationScope = scope;
    ctx.persist();
    console.info("artex.conversations.scope", { scope });
    paintAll();
  };

  const onSearch = (query) => {
    ui.query = query;
    ui.shown = LIST_BATCH;
    renderSidebarList(listBody, { ui, onOpen: (id) => open(id, { enterNarrow: true }), onMore });
  };

  const onMore = () => {
    ui.shown += LIST_BATCH;
    renderSidebarList(listBody, { ui, onOpen: (id) => open(id, { enterNarrow: true }), onMore });
  };

  const open = (id, { enterNarrow = false } = {}) => {
    ui.active = id;
    if (enterNarrow) ui.narrowChat = true;
    ctx.state.conversationId = id === NEW ? "" : id;
    ctx.persist();
    paintAll();
    ui.chat?.dispose();
    ui.chat = mountChat(ctx, chatBody, buildChatOptions({ ctx, ui, id, onCreated: async (createdId) => {
      ui.scope = SCOPE_MINE;
      ui.active = createdId;
      ctx.state.conversationScope = SCOPE_MINE;
      ctx.state.conversationId = createdId;
      ctx.persist();
      await region?.refresh();
      open(createdId, { enterNarrow: true });
    } }));
  };

  const onLoaded = (data) => {
    const parsed = normalizeConversations(data);
    ui.conversations = parsed.conversations;
    ui.agents = parsed.agents;
    if (!ui.agents.some((a) => a.value === ui.agent) && ui.agents.length > 0) {
      ui.agent = ui.agents.find((a) => a.value === DEFAULT_AGENT)?.value ?? ui.agents[0].value;
    }
    const existing = ui.active && ui.active !== NEW && ui.conversations.some((c) => c.id === ui.active);
    if (existing) {
      const target = ui.conversations.find((c) => c.id === ui.active);
      if (target) ui.scope = target.triggered ? SCOPE_TRIGGERED : SCOPE_MINE;
      paintAll();
      if (!ui.chat) open(ui.active);
      return;
    }
    const mine = ui.conversations.filter((c) => !c.triggered);
    ui.scope = SCOPE_MINE;
    open(mine[0]?.id ?? NEW);
  };

  return { setRegion: (r) => { region = r; }, onLoaded };
}

function renderSidebarHead(host, { ui, onScope, onSearch, onNew }) {
  const mineCount = ui.conversations.filter((c) => !c.triggered).length;
  const triggeredCount = ui.conversations.length - mineCount;
  const keepSearchFocus = host.contains(document.activeElement) && document.activeElement.tagName === "INPUT";
  if (keepSearchFocus) return;
  host.replaceChildren(
    tabs(
      [{ id: SCOPE_MINE, label: "我的对话", count: mineCount }, { id: SCOPE_TRIGGERED, label: "工具触发", count: triggeredCount }],
      ui.scope,
      onScope,
      { label: "对话分类", className: "ax-seg" },
    ),
    button("新对话", onNew, { variant: "primary", iconName: "plus" }),
    searchInput(ui.query, onSearch, { label: "搜索对话", live: true }),
  );
}

function renderSidebarList(host, { ui, onOpen, onMore }) {
  clear(host);
  const pool = ui.conversations.filter((c) => (ui.scope === SCOPE_TRIGGERED ? c.triggered : !c.triggered));
  const needle = ui.query.toLowerCase();
  const matched = needle
    ? pool.filter((c) => `${c.title} ${c.id} ${c.taskId ? `task#${c.taskId}` : ""} ${c.agentLabel}`.toLowerCase().includes(needle))
    : pool;
  if (matched.length === 0) {
    host.append(emptyState(
      ui.query ? "没有匹配的对话" : (ui.scope === SCOPE_MINE ? "还没有你的对话" : "还没有工具触发记录"),
      { detail: !ui.query && ui.scope === SCOPE_MINE ? "点击上方「新对话」开始提问，工具自动触发的记录已收纳到右侧分类" : "" },
    ));
    return;
  }
  const visible = matched.slice(0, ui.shown);
  host.append(el("div", { class: "ax-rows" }, visible.map((c) => conversationRow(c, ui.active, onOpen))));
  if (matched.length > visible.length) {
    host.append(moreButton(onMore, `加载更多（剩余 ${matched.length - visible.length}）`));
  }
}

function conversationRow(conv, activeId, onOpen) {
  return el("button", {
    type: "button", class: "ax-row", "data-id": conv.id, "aria-current": conv.id === activeId ? "true" : undefined,
    onClick: () => onOpen(conv.id),
  }, [
    el("span", { class: "ax-row-main" }, [
      el("span", { class: "ax-row-title is-clamp2", text: conv.title, title: conv.title }),
      subline([
        conv.agentLabel,
        conv.taskId && `任务 #${conv.taskId}`,
        conv.updatedAt && el("span", { title: formatTime(conv.updatedAt), text: relativeTime(conv.updatedAt) }),
      ]),
    ]),
    el("span", { class: "ax-row-end" }, [
      conv.running ? badge("运行中", "info") : null,
      conv.pinned ? badge("置顶") : null,
    ]),
  ]);
}

function renderChatHeader(host, { ui, onBack, onAgent }) {
  const current = ui.conversations.find((c) => c.id === ui.active);
  const title = ui.active === NEW ? "新对话" : (current?.title || `对话 ${ui.active}`);
  host.replaceChildren(
    iconButton("back", "返回对话列表", onBack, { class: "ax-iconbtn ax-only-narrow" }),
    el("h2", { text: title, title }),
    ui.active === NEW && ui.agents.length > 1 ? select(ui.agents, ui.agent, onAgent, { label: "由谁回答" }) : "",
    current?.agentLabel ? badge(current.agentLabel) : "",
    current?.running ? badge("运行中", "info") : "",
  );
}

function buildChatOptions({ ctx, ui, id, onCreated }) {
  return {
    loadPage: async (before, limit) => {
      if (id === NEW) return [];
      const result = await ctx.api.callMCP("xsec.artex.conversations.messages", { conversation_id: Number(id), before: before || undefined, limit });
      return bySeq(listOf(result, "items", "messages"));
    },
    loadDetail: (step) => ctx.api.callMCP("xsec.artex.conversations.messages", { conversation_id: Number(id), seq: Number(step.seq) }),
    send: async (message) => {
      const sent = await ctx.api.callMCP("xsec.artex.conversations.send", {
        conversation_id: id === NEW ? undefined : Number(id),
        agent_key: id === NEW ? ui.agent : undefined,
        message,
      });
      if (id !== NEW || !sent?.conversation_id) return;
      delete ctx.state.messages?.[`conversation:${NEW}`];
      await onCreated(String(sent.conversation_id));
    },
    placeholder: "给 ARTEX 发消息",
    emptyText: id === NEW ? "问 ARTEX 任何跨任务的问题，例如对比两次测试的结论" : "这个对话还没有消息",
    draftKey: `conversation:${id}`,
  };
}
