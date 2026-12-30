import { append, clear, el, emptyState, iconButton, withBusy } from "./dom.js";
import { rawData } from "./fields.js";
import { formatTime, relativeTime } from "./labels.js";
import { renderMarkdown } from "./markdown.js";
import { createRegion, moreButton } from "./region.js";

const PAGE = 60;
const TOOL_KINDS = /tool|call|exec|result|observation/;
const USER_KINDS = /^(user|human|prompt)/;
const NEAR_BOTTOM = 80;

export function classifyStep(item) {
  const kind = String(item.kind || item.role || "").toLowerCase();
  if (USER_KINDS.test(kind) || String(item.role).toLowerCase() === "user") return "user";
  if (TOOL_KINDS.test(kind)) return "tool";
  return "text";
}

// 连续的工具步骤收成一组，正文才不会被几十条调用冲散。
export function groupSteps(items) {
  const groups = [];
  for (const item of items) {
    const type = classifyStep(item);
    const last = groups[groups.length - 1];
    if (type === "tool" && last?.type === "tool") last.items.push(item);
    else groups.push({ type, items: [item] });
  }
  return groups;
}

// 会话记录加输入框。loadPage(before) 返回按时间正序的一页，before 为 0 时是最新一页。
export function mountChat(ctx, host, { loadPage, loadDetail, send, placeholder, emptyText, draftKey, footer = null }) {
  const stream = el("div", { class: "ax-scroll ax-stream", tabindex: "0", "aria-label": "会话记录" });
  clear(host);
  host.append(stream);
  let pinned = true;
  stream.addEventListener("scroll", () => { pinned = stream.scrollHeight - stream.scrollTop - stream.clientHeight < NEAR_BOTTOM; });

  let older = [];
  let moreOlder = false;
  const region = createRegion(stream, {
    load: async () => {
      const latest = await loadPage(0, PAGE);
      const known = new Set(latest.map((m) => m.seq));
      if (older.length === 0) moreOlder = latest.length >= PAGE;
      return { items: [...older.filter((m) => !known.has(m.seq)), ...latest], moreOlder };
    },
    render({ items, moreOlder: hasOlder }, target) {
      if (items.length === 0) {
        target.append(emptyState(emptyText));
        return;
      }
      if (hasOlder) {
        target.append(moreButton(() => void loadOlder(items), "加载更早的记录"));
      }
      target.append(...groupSteps(items).map((group) => renderGroup(ctx, group, loadDetail)));
      if (pinned) requestAnimationFrame(() => { stream.scrollTop = stream.scrollHeight; });
    },
    onStale: ctx.onStale,
  });

  async function loadOlder(items) {
    pinned = false;
    try {
      const page = await loadPage(Number(items[0].seq), PAGE);
      const known = new Set(items.map((m) => m.seq));
      const added = page.filter((m) => !known.has(m.seq));
      moreOlder = added.length > 0 && page.length >= PAGE;
      older = [...added, ...items];
      const before = stream.scrollHeight;
      await region.refresh();
      stream.scrollTop = stream.scrollHeight - before;
    } catch (err) {
      ctx.fail(err);
    }
  }

  if (send) host.append(composer());
  else if (footer) host.append(footer);

  function composer() {
    const drafts = (ctx.state.messages ??= {});
    const input = el("textarea", {
      class: "ax-textarea", rows: 1, placeholder, "aria-label": placeholder, value: drafts[draftKey] || "",
      onInput: () => { drafts[draftKey] = input.value; ctx.persist(); fit(); },
      onKeydown: (event) => {
        if (event.key !== "Enter" || event.shiftKey || event.isComposing) return;
        event.preventDefault();
        submit.click();
      },
    });
    const fit = () => { input.style.height = "auto"; input.style.height = `${Math.min(input.scrollHeight + 2, 160)}px`; };
    const submit = iconButton("send", "发送", () => withBusy(submit, async () => {
      const text = input.value.trim();
      if (!text) return;
      try {
        await send(text);
        input.value = "";
        delete drafts[draftKey];
        ctx.persist();
        fit();
        pinned = true;
        await region.refresh();
      } catch (err) {
        ctx.fail(err);
      }
    }), { class: "ax-iconbtn is-primary" });
    return el("div", { class: "ax-composer" }, [input, submit]);
  }

  void region.reload();
  return { refresh: () => region.refresh(), dispose: region.dispose };
}

const textOf = (item) => String(item.summary || item.text || item.content || "");

function renderGroup(ctx, group, loadDetail) {
  const [item] = group.items;
  if (group.type === "tool") {
    return el("div", { class: "ax-tools" }, group.items.map((step) => el("button", {
      type: "button", class: "ax-tool-step", title: textOf(step), onClick: () => openStep(ctx, step, loadDetail),
    }, [el("code", { text: textOf(step) || String(step.kind) })])));
  }
  const time = item.ts || item.created_at;
  const body = group.type === "user" ? el("div", { class: "ax-prewrap", text: textOf(item) }) : renderMarkdown(textOf(item) || String(item.kind || ""));
  return el("div", { class: `ax-msg is-${group.type}` }, [body, time && el("time", { class: "ax-msg-time", title: formatTime(time), text: relativeTime(time) })]);
}

function openStep(ctx, step, loadDetail) {
  ctx.drawer.open("步骤详情", (host) => {
    const region = createRegion(host, {
      load: () => loadDetail(step),
      render(detail, target) {
        const record = detail && typeof detail === "object" ? detail : { output: detail };
        const parts = [["工具", record.tool ?? record.tool_name], ["输入", record.input ?? record.args ?? record.tool_input], ["输出", record.output ?? record.result ?? record.detail]]
          .filter(([, value]) => value !== undefined && value !== null && value !== "");
        append(target, [
          el("p", { class: "ax-lead", text: textOf(step) }),
          parts.map(([label, value]) => el("section", { class: "ax-section" }, [el("h3", { text: label }), el("pre", { class: "ax-pre", tabindex: "0", text: typeof value === "string" ? value : JSON.stringify(value, null, 2) })])),
          rawData(detail),
        ]);
      },
    });
    void region.reload();
  }, { fresh: true });
}

