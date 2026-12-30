import { button, el, section } from "./dom.js";
import { trafficPrompt } from "./model.js";
import { createRegion } from "./region.js";

export function openTraffic(ctx, spec) {
  ctx.drawer.open(spec.source === "proxy" ? spec.title || `流量 #${spec.exchangeId}` : "证据流量", (host) => {
    const region = createRegion(host, {
      load: () => ctx.api.callMCP("xsec.artex.traffic.detail", spec.source === "proxy"
        ? { source: "proxy", exchange_id: String(spec.exchangeId) }
        : { source: "finding_evidence", finding_id: spec.findingId, binding_id: spec.bindingId, context_task_id: spec.contextTaskId || undefined }),
      render(data, target) {
        target.append(
          el("div", { class: "ax-actions" }, [button("让 Agent 查看", () => { ctx.drawer.close(); void ctx.askAgent(trafficPrompt(spec)); })]),
          el("div", { class: "ax-http-pair" }, spec.source === "proxy" ? proxySides(data?.exchange ?? {}) : evidenceSides(ctx, spec, data?.detail ?? {})),
        );
      },
    });
    void region.reload();
  });
}

function proxySides(exchange) {
  const request = exchange.req ?? [exchange.req_headers, exchange.req_body].filter(Boolean).join("\n\n");
  const response = exchange.resp ?? [exchange.resp_headers, exchange.resp_body].filter(Boolean).join("\n\n");
  return [side("请求", request), side("响应", response)];
}

function evidenceSides(ctx, spec, detail) {
  const snap = detail.binding?.snapshot ?? detail.snapshot ?? {};
  return [
    side("请求", snap.req_head, chunked(ctx, spec, "request", detail.request)),
    side("响应", snap.resp_head, chunked(ctx, spec, "response", detail.response)),
  ];
}

function side(label, head, extra = []) {
  const text = String(head ?? "");
  return section(label, text || extra.length > 0
    ? [text && el("pre", { class: "ax-pre is-http", tabindex: "0", text }), ...extra]
    : el("p", { class: "ax-muted", text: "没有录到内容" }));
}

// 正文可能只返回了开头一段，剩下的按偏移继续取，接在后面。
function chunked(ctx, spec, bodySide, body) {
  if (body?.binary) return [el("p", { class: "ax-muted", text: `二进制正文，${body.total ?? 0} 字节` })];
  if (!body?.content) return [];
  const pre = el("pre", { class: "ax-pre is-http", tabindex: "0", text: prettyJSON(body) });
  let offset = Number(body.next_offset || 0);
  if (!body.truncated || offset <= 0) return [pre];
  const more = button("继续加载正文", async () => {
    more.disabled = true;
    try {
      const result = await ctx.api.callMCP("xsec.artex.traffic.detail", {
        source: "finding_evidence", finding_id: spec.findingId, binding_id: spec.bindingId, context_task_id: spec.contextTaskId || undefined,
        body_side: bodySide, body_offset: offset,
      });
      pre.append(result?.body?.content ?? "");
      const next = Number(result?.body?.next_offset || 0);
      if (!result?.body?.truncated || next <= offset) more.remove();
      offset = next;
    } catch (err) {
      ctx.fail(err);
    } finally {
      more.disabled = false;
    }
  }, { variant: "ghost" });
  return [pre, more];
}

// 完整的 JSON 正文排版后再显示；截断的保持原样，否则接不上后面的分片。
function prettyJSON(body) {
  if (body.truncated || !/^\s*[[{]/.test(body.content)) return body.content;
  try {
    return JSON.stringify(JSON.parse(body.content), null, 2);
  } catch {
    return body.content;
  }
}

