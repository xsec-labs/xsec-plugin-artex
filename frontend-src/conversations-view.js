import { mountChat } from "./chat-panel.js";
import { button, el, redraw, select } from "./dom.js";
import { listOf } from "./model.js";
import { createRegion } from "./region.js";
import { bySeq } from "./task-sessions.js";

const NEW = "0";

export function mountConversations(ctx, host) {
  let conversations = [];
  let agents = [];
  let active = "";
  let agent = "auto";
  let chat = null;

  const bar = el("div", { class: "ax-toolbar" });
  const body = el("div", { class: "ax-chat" });
  host.append(el("div", { class: "ax-page" }, [bar, body]));

  const region = createRegion(bar, {
    rows: 1,
    load: () => ctx.api.callMCP("xsec.artex.conversations.list", { include_agents: true }),
    render(data) {
      conversations = listOf(data?.conversations, "conversations", "items").map((c) => ({ id: String(c.id), title: c.title || `对话 ${c.id}`, agent: c.agent_key }));
      agents = listOf(data?.agents, "agents", "items").map((a) => ({ value: a.key, label: a.name || a.key }));
      if (!agents.some((a) => a.value === agent) && agents.length > 0) agent = agents[0].value;
      if (!active) open(conversations[0]?.id ?? NEW);
      else renderBar();
    },
    onStale: ctx.onStale,
  });

  function renderBar() {
    const options = conversations.map((c) => ({ value: c.id, label: c.title }));
    if (active === NEW) options.unshift({ value: NEW, label: "新对话" });
    redraw(bar, [
      select(options, active, open, { label: "对话" }),
      active === NEW && agents.length > 1 ? select(agents, agent, (value) => { agent = value; }, { label: "由谁回答" }) : "",
      el("span", { class: "ax-spacer" }),
      active === NEW ? "" : button("新对话", () => open(NEW), { iconName: "plus" }),
    ]);
  }

  function open(id) {
    active = id;
    renderBar();
    chat?.dispose();
    chat = mountChat(ctx, body, {
      loadPage: async (before, limit) => {
        if (id === NEW) return [];
        const result = await ctx.api.callMCP("xsec.artex.conversations.messages", { conversation_id: Number(id), before: before || undefined, limit });
        return bySeq(listOf(result, "items", "messages"));
      },
      loadDetail: (step) => ctx.api.callMCP("xsec.artex.conversations.messages", { conversation_id: Number(id), seq: Number(step.seq) }),
      send: async (message) => {
        const sent = await ctx.api.callMCP("xsec.artex.conversations.send", {
          conversation_id: id === NEW ? undefined : Number(id), agent_key: id === NEW ? agent : undefined, message,
        });
        if (id !== NEW || !sent?.conversation_id) return;
        active = String(sent.conversation_id);
        delete ctx.state.messages?.[`conversation:${NEW}`];
        await region.refresh();
        open(active);
      },
      placeholder: "给 ARTEX 发消息",
      emptyText: id === NEW ? "问 ARTEX 任何跨任务的问题，例如对比两次测试的结论" : "这个对话还没有消息",
      draftKey: `conversation:${id}`,
    });
  }

  void region.reload();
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
