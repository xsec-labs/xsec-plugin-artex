import { button, disclosure, el, section, statusBadge, subline, withBusy } from "./dom.js";
import { pairs, rawData } from "./fields.js";
import { icon } from "./icons.js";
import { EVIDENCE_ROLE, FINDING_STATUS, SEVERITY, formatTime, lookup, nodeType, relativeTime } from "./labels.js";
import { latestRetest, listOf, normalizeFinding, retestOutcome, sortBySeverity, verifyFindingPrompt } from "./model.js";
import { createRegion } from "./region.js";
import { openTraffic } from "./traffic-viewer.js";

const TEXT_FIELDS = [["description", "问题说明"], ["impact", "影响"], ["reproduction", "复现步骤"], ["poc", "复现步骤"], ["remediation", "修复建议"], ["recommendation", "修复建议"]];

export function severityBadge(severity) {
  return severity ? statusBadge(lookup(SEVERITY, severity)) : null;
}

export function severityDots(counts) {
  if (!counts || counts.length === 0) return null;
  const text = counts.map((c) => `${lookup(SEVERITY, c.key).label} ${c.count}`).join("，");
  return el("span", { class: "ax-sev-dots", title: text, "aria-label": text }, counts.map((c) =>
    el("span", { class: `is-${lookup(SEVERITY, c.key).tone}` }, [String(c.count)])));
}

export function findingList(ctx, findings, { retests = new Map(), showTask = false, contextTaskId = "" } = {}) {
  return el("div", { class: "ax-rows" }, sortBySeverity(findings).map((finding) => {
    const retest = latestRetest(retests.get(finding.id));
    return el("button", { type: "button", class: "ax-row", "data-id": finding.id, onClick: () => openFinding(ctx, finding, contextTaskId) }, [
      el("span", { class: "ax-row-sev" }, [severityBadge(finding.severity)]),
      el("span", { class: "ax-row-main" }, [
        el("span", { class: "ax-row-title is-wrap", text: finding.name }),
        subline([
          `#${finding.id}`, finding.kind !== finding.name && finding.kind, showTask && finding.taskId && `任务 #${finding.taskId}`,
          finding.time && el("span", { title: formatTime(finding.time), text: relativeTime(finding.time) }),
        ]),
      ]),
      el("span", { class: "ax-row-end" }, [retest && statusBadge(retestOutcome(retest)), finding.status && statusBadge(lookup(FINDING_STATUS, finding.status))]),
    ]);
  }));
}

export function openFinding(ctx, finding, contextTaskId = "") {
  ctx.drawer.open(finding.name, (host) => {
    const region = createRegion(host, {
      load: () => ctx.api.callMCP("xsec.artex.findings.detail", { finding_id: finding.id, context_task_id: contextTaskId || undefined }),
      render: (data, target) => renderDetail(ctx, target, data, finding, contextTaskId),
    });
    void region.reload();
  });
}

function renderDetail(ctx, host, data, listed, contextTaskId) {
  const finding = normalizeFinding({ ...listed.raw, ...data?.finding });
  const raw = finding.raw;
  const retests = [...listOf(data?.retests, "retests")].sort((a, b) => Number(b.id) - Number(a.id));
  const bindings = listOf(data?.traffic, "bindings");
  const lineage = listOf(data?.lineage, "nodes");

  host.append(
    el("div", { class: "ax-inline" }, [severityBadge(finding.severity), finding.status && statusBadge(lookup(FINDING_STATUS, finding.status)), retests[0] && statusBadge(retestOutcome(retests[0]))]),
    finding.summary ? el("p", { class: "ax-lead", text: finding.summary }) : "",
    el("div", { class: "ax-actions" }, [
      button("让 Agent 核验", () => { ctx.drawer.close(); void ctx.askAgent(verifyFindingPrompt(finding)); }, { variant: "primary" }),
      button("复测", () => openRetest(ctx, finding)),
    ]),
    pairs([
      ["编号", `#${finding.id}`], ["类型", finding.kind], ["位置", raw.asset || raw.url || raw.asset_value],
      ["任务", finding.taskId && `#${finding.taskId}`], ["发现时间", formatTime(finding.time)],
    ]) ?? "",
    section(`证据流量 ${bindings.length || ""}`.trim(), bindings.length === 0 ? el("p", { class: "ax-muted", text: "ARTEX 没有给这个发现绑定原始流量，核验时要重新取证" }) : el("div", { class: "ax-rows is-boxed" }, bindings.map((b) => evidenceRow(ctx, b, finding, contextTaskId)))),
    ...uniqueTexts(raw).map(([label, text]) => section(label, el("div", { class: "ax-prewrap", text }))),
    retests.length > 0 ? section("复测记录", el("ul", { class: "ax-plain" }, retests.map(retestItem))) : "",
    lineage.length > 0 ? disclosure("怎么发现的", [el("ol", { class: "ax-trail" }, lineage.map((node) => el("li", {}, [icon(nodeType(node).icon, 14), el("span", {}, [el("span", { class: "ax-muted", text: `${nodeType(node).label} ` }), String(node.payload || node.summary || `#${node.id}`)])])))]) : "",
    rawData(data),
  );
}

function uniqueTexts(raw) {
  const seen = new Set();
  return TEXT_FIELDS.flatMap(([key, label]) => {
    const value = raw[key];
    if (!value || typeof value !== "string" || seen.has(label) || value === raw.summary) return [];
    seen.add(label);
    return [[label, value]];
  });
}

function evidenceRow(ctx, binding, finding, contextTaskId) {
  const snap = binding.snapshot ?? {};
  return el("button", { type: "button", class: "ax-row", onClick: () => openTraffic(ctx, { source: "finding_evidence", findingId: finding.id, bindingId: String(binding.id), contextTaskId }) }, [
    el("span", { class: "ax-row-main" }, [
      el("span", { class: "ax-row-title", text: binding.note || EVIDENCE_ROLE[binding.role] || `证据 ${binding.id}` }),
      subline([el("code", { text: `${snap.method || ""} ${snap.url || ""}`.trim() })]),
    ]),
    el("span", { class: "ax-row-end" }, [binding.note && EVIDENCE_ROLE[binding.role] && el("span", { class: "ax-muted", text: EVIDENCE_ROLE[binding.role] }), snap.status && httpStatus(snap.status)]),
  ]);
}

export function httpStatus(status) {
  const code = Number(status);
  const tone = code >= 500 ? "danger" : code >= 400 ? "warn" : code >= 200 && code < 300 ? "ok" : "";
  return el("span", { class: tone ? `ax-http is-${tone}` : "ax-http", text: String(status) });
}

function retestItem(retest) {
  const time = retest.finished_at || retest.started_at || retest.created_at;
  return el("li", {}, [
    el("div", { class: "ax-inline" }, [statusBadge(retestOutcome(retest)), el("span", { class: "ax-muted", text: formatTime(time) })]),
    retest.summary || retest.notes ? el("div", { class: "ax-prewrap", text: retest.summary || retest.notes }) : null,
  ]);
}

// 复测会让 ARTEX 再次向目标发请求，所以单独一步确认，并允许写一句说明。
function openRetest(ctx, finding) {
  ctx.drawer.open("复测", (host) => {
    const notes = el("textarea", { id: "ax-retest-notes", class: "ax-textarea", rows: 3, maxlength: 4000, placeholder: "例如：已在 1.8.2 修复，请换一个新订单号再试" });
    const start = button("开始复测", () => withBusy(start, async () => {
      try {
        await ctx.api.callMCP("xsec.artex.retests.trigger", { finding_id: finding.id, notes: notes.value.trim() });
        ctx.toast("已交给 ARTEX 复测");
        ctx.drawer.back();
        ctx.onRetestStarted?.();
      } catch (err) {
        ctx.fail(err);
      }
    }), { variant: "primary" });
    host.append(
      el("p", { class: "ax-lead" }, [`ARTEX 会重新向目标发送请求，验证“${finding.name}”是否还在。`]),
      el("div", { class: "ax-field" }, [el("label", { for: "ax-retest-notes" }, ["说明", el("span", { class: "ax-muted", text: "（可选）" })]), notes]),
      el("div", { class: "ax-form-actions" }, [button("取消", ctx.drawer.back), start]),
    );
  });
}

