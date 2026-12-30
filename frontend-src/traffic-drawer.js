import { clear, el, openDrawer, renderErrorBox, safeJsonText, showToast } from "./dom.js";

export function openTrafficDrawer(ctx, spec) {
  const container = el("div");
  const title = spec.source === "proxy"
    ? `代理流量详情 #${spec.exchangeId}`
    : `漏洞证据流量 #${spec.findingId} / ${spec.bindingId}`;
  openDrawer(ctx.root, title, container);

  const state = {
    loading: true,
    error: "",
    data: null,
    reqBody: "",
    respBody: "",
    reqOffset: 0,
    respOffset: 0,
  };

  async function load(bodySide = "", offset = 0) {
    state.loading = true;
    state.error = "";
    render();
    try {
      const params = spec.source === "proxy"
        ? { source: "proxy", exchange_id: String(spec.exchangeId) }
        : {
            source: "finding_evidence",
            finding_id: String(spec.findingId),
            binding_id: String(spec.bindingId),
            context_task_id: spec.contextTaskId ? String(spec.contextTaskId) : undefined,
            body_side: bodySide || undefined,
            body_offset: offset,
          };
      const res = await ctx.api.callMCP("xsec.artex.traffic.detail", params);
      state.data = res;
      if (bodySide === "request" && res?.body) {
        const chunk = formatBody(res.body);
        state.reqBody = offset > 0 ? `${state.reqBody}${chunk}` : chunk;
        state.reqOffset = Number(res.body.next_offset || 0);
      } else if (bodySide === "response" && res?.body) {
        const chunk = formatBody(res.body);
        state.respBody = offset > 0 ? `${state.respBody}${chunk}` : chunk;
        state.respOffset = Number(res.body.next_offset || 0);
      } else if (spec.source === "finding_evidence" && res?.detail) {
        state.reqBody = formatBody(res.detail.request);
        state.respBody = formatBody(res.detail.response);
        state.reqOffset = Number(res.detail.request?.next_offset || 0);
        state.respOffset = Number(res.detail.response?.next_offset || 0);
      }
    } catch (err) {
      state.error = err instanceof Error ? err.message : String(err);
    } finally {
      state.loading = false;
      render();
    }
  }

  function formatBody(bodyObj) {
    if (!bodyObj) return "";
    if (typeof bodyObj === "string") return bodyObj;
    if (typeof bodyObj.content === "string") return bodyObj.content;
    return safeJsonText(bodyObj);
  }

  async function quoteToComposer() {
    const snippet = buildTrafficCitation(spec, state);
    await ctx.api.insertComposer(snippet);
    showToast(ctx.root, "已将原始流量证据引用插入 xSec 会话输入框");
  }

  function render() {
    clear(container);
    if (state.loading && !state.data) {
      container.append(el("div", { class: "ax-empty", text: "正在加载原始 HTTP 流量..." }));
      return;
    }
    if (state.error) {
      container.append(renderErrorBox(state.error, () => load()));
      return;
    }
    const pair = extractHttpPair(spec.source, state.data, state.reqBody, state.respBody);
    const reqMore = Boolean(state.data?.detail?.request?.truncated || state.data?.body?.truncated) && state.reqOffset > 0;
    const respMore = Boolean(state.data?.detail?.response?.truncated || state.data?.body?.truncated) && state.respOffset > 0;
    container.append(
      el("div", { class: "ax-actions", style: "margin-bottom:10px;" }, [
        el("button", { class: "ax-btn is-primary", text: "引用流量到 xSec 会话", onClick: quoteToComposer }),
        spec.source === "finding_evidence"
          ? el("button", { class: "ax-btn", text: reqMore ? "继续加载请求正文" : "重新拉取请求正文", onClick: () => load("request", reqMore ? state.reqOffset : 0) })
          : null,
        spec.source === "finding_evidence"
          ? el("button", { class: "ax-btn", text: respMore ? "继续加载响应正文" : "重新拉取响应正文", onClick: () => load("response", respMore ? state.respOffset : 0) })
          : null,
      ]),
      el("div", { class: "ax-traffic-grid" }, [
        el("div", { class: "ax-card" }, [
          el("div", { class: "ax-card-title", text: "HTTP Request" }),
          el("pre", { class: "ax-pre", text: pair.request }),
        ]),
        el("div", { class: "ax-card" }, [
          el("div", { class: "ax-card-title", text: "HTTP Response" }),
          el("pre", { class: "ax-pre", text: pair.response }),
        ]),
      ]),
    );
  }

  void load();
}

function extractHttpPair(source, data, reqBody, respBody) {
  if (source === "proxy") {
    const ex = data?.exchange || {};
    if (typeof ex.req === "string" || typeof ex.resp === "string") {
      return { request: ex.req || "—", response: ex.resp || "—" };
    }
    return { request: safeJsonText(ex), response: "—" };
  }
  const d = data?.detail || {};
  const snap = d.binding?.snapshot || d.snapshot || {};
  const req = [snap.req_head || "", reqBody].filter(Boolean).join("\n\n");
  const resp = [snap.resp_head || "", respBody].filter(Boolean).join("\n\n");
  return { request: req || safeJsonText(d), response: resp || "—" };
}

function buildTrafficCitation(spec, state) {
  const pair = extractHttpPair(spec.source, state.data, state.reqBody, state.respBody);
  const header = spec.source === "proxy"
    ? `[ARTEX 代理流量 #${spec.exchangeId}]`
    : `[ARTEX 漏洞 #${spec.findingId} 证据流量 #${spec.bindingId}]`;
  return `${header}\nRequest:\n${pair.request.slice(0, 1200)}\n\nResponse:\n${pair.response.slice(0, 1200)}`;
}
