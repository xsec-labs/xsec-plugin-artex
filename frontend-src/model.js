import { RETEST_STATUS, SEVERITY_ORDER, TASK_STATUS, lookup, severityKey } from "./labels.js";

// 把 ARTEX 返回的几种外层写法（数组，或 {key: 数组}）收成数组。
export function listOf(value, ...keys) {
  if (Array.isArray(value)) return value;
  for (const key of keys) {
    const inner = value?.[key];
    if (Array.isArray(inner)) return inner;
    if (inner && typeof inner === "object") {
      const nested = listOf(inner, ...keys);
      if (nested.length > 0) return nested;
    }
  }
  return [];
}

export function severityCounts(findings) {
  if (!findings || typeof findings !== "object") return [];
  return SEVERITY_ORDER.map((key) => ({ key, count: Number(findings[key] || 0) })).filter((item) => item.count > 0);
}

export function findingTotal(findings) {
  if (typeof findings === "number") return findings;
  return severityCounts(findings).reduce((sum, item) => sum + item.count, 0);
}

export function normalizeTask(task, boundIds) {
  const id = String(task.id);
  const status = lookup(TASK_STATUS, task.status);
  return {
    id,
    name: String(task.name || task.goal || task.description || `任务 ${id}`),
    goal: String(task.goal || ""),
    description: String(task.description || ""),
    status,
    phase: taskPhase(status),
    findings: severityCounts(task.findings),
    findingTotal: findingTotal(task.findings),
    createdAt: task.created_at || task.ts || task.started_at || "",
    bound: boundIds.has(id),
  };
}

function taskPhase(status) {
  if (status === TASK_STATUS.running || status === TASK_STATUS.queued) return "running";
  if (status === TASK_STATUS.paused) return "paused";
  if (status === TASK_STATUS.failed || status === TASK_STATUS.timeout) return "failed";
  if (status.label === TASK_STATUS.done.label) return "done";
  return "other";
}

const PHASE_ORDER = { running: 0, paused: 1, failed: 2, done: 3, other: 4 };

export function parseTaskList(result) {
  const boundIds = new Set(listOf(result?.project_bindings).map((b) => String(b.artex_task_id)));
  return listOf(result?.active_tasks ?? result, "tasks")
    .map((task) => normalizeTask(task, boundIds))
    .sort((a, b) => PHASE_ORDER[a.phase] - PHASE_ORDER[b.phase] || Number(b.id) - Number(a.id) || 0);
}

// 待审批列表是 ARTEX 全局的，只取属于这个任务的；没有带任务号的记录无法归属，不算进来。
export function pendingOf(result, taskId) {
  return listOf(result?.pending, "pending", "items").filter((item) => String(item.task_id ?? item.task ?? "") === taskId);
}

// 任务页顶部只给一个“现在该做什么”。xSec 这边有没有核验过，插件拿不到，所以不显示核验进度。
export function nextStep(task, pendingApprovals = 0) {
  if (pendingApprovals > 0) {
    return { tone: "warn", title: `有 ${pendingApprovals} 个操作在等人审批`, detail: "到 ARTEX 里放行或拒绝后，测试才会继续", action: "approvals", label: "查看" };
  }
  const found = task.findingTotal;
  switch (task.phase) {
    case "running":
      return { tone: "info", title: found > 0 ? `正在测试，已有 ${found} 个发现` : `ARTEX ${task.status.label === "排队中" ? "还没开始，正在排队" : "正在测试"}`, action: "message", label: "补充说明" };
    case "done":
      return found > 0
        ? { tone: "ok", title: `测试已结束，共 ${found} 个发现`, detail: "核验通过后才写进报告", action: "verify", label: "让 Agent 核验并出报告", primary: true }
        : { tone: "ok", title: "测试已结束，没有发现问题", action: "verify", label: "让 Agent 核对并出报告", primary: true };
    case "paused":
      return { tone: "warn", title: "任务已暂停", detail: "到 ARTEX 里继续", action: "message", label: "查看会话" };
    case "failed":
      return { tone: "danger", title: `任务${task.status.label.replace(/^已/, "")}`, action: "message", label: "查看会话" };
    default:
      return null;
  }
}

export function verifyTaskPrompt(task) {
  const head = `ARTEX 任务 #${task.id}「${task.name}」已结束。`;
  if (task.findingTotal === 0) {
    return `${head}它没有给出发现。请用 artex_task_report_bundle(task_id="${task.id}") 核对测试范围和覆盖情况，说明哪些没有测到，再用 xsec_report_submit 生成正式报告。`;
  }
  return `${head}请用 artex_task_report_bundle(task_id="${task.id}") 和 artex_traffic_detail 逐条核验 ${task.findingTotal} 个发现的原始请求、响应和复测结论，把核验通过的写入项目成果（xsec_outcome_record），再用 xsec_report_submit 生成正式报告。`;
}

export function verifyFindingPrompt(finding) {
  return `请核验 ARTEX 发现 #${finding.id}「${finding.name}」：用 artex_finding_detail(finding_id="${finding.id}") 和 artex_traffic_detail 检查原始请求、响应和复测结论，成立的话写入项目成果（xsec_outcome_record）。`;
}

export function trafficPrompt(spec) {
  if (spec.source === "proxy") return `请查看 ARTEX 录制的流量：artex_traffic_detail(source="proxy", exchange_id="${spec.exchangeId}")。`;
  return `请查看 ARTEX 发现 #${spec.findingId} 的证据流量：artex_traffic_detail(source="finding_evidence", finding_id="${spec.findingId}", binding_id="${spec.bindingId}")。`;
}

export function normalizeFinding(finding) {
  return {
    raw: finding,
    id: String(finding?.finding_id ?? finding?.id ?? ""),
    taskId: String(finding?.task_id ?? ""),
    name: String(finding?.name || finding?.title || finding?.vulnclass || "未命名发现"),
    severity: severityKey(finding?.severity),
    status: finding?.status,
    kind: String(finding?.vulnclass || ""),
    summary: String(finding?.summary || ""),
    time: finding?.ts || finding?.created_at || "",
  };
}

export function sortBySeverity(findings) {
  const rank = (f) => { const i = SEVERITY_ORDER.indexOf(f.severity); return i < 0 ? SEVERITY_ORDER.length : i; };
  return [...findings].sort((a, b) => rank(a) - rank(b));
}

// 一次复测的结论优先于它的运行状态：跑完的复测显示“仍可复现 / 已修复”，而不是“完成”。
export function retestOutcome(retest) {
  const verdict = retest?.verdict || retest?.result || retest?.conclusion;
  return lookup(RETEST_STATUS, verdict && RETEST_STATUS[String(verdict).toLowerCase()] ? verdict : retest?.status);
}

export function latestRetest(retests) {
  return listOf(retests, "retests").reduce((best, item) => (!best || Number(item.id) > Number(best.id) ? item : best), null);
}

// 分组视图（按类型、按资产）的返回结构没有写死：取名字、数量和下面挂着的发现。
export function normalizeGroups(result) {
  return listOf(result, "items", "groups", "tree", "assets").map((group) => {
    const children = listOf(group, "findings", "items", "children");
    return {
      raw: group,
      id: String(group.key || group.vulnclass || group.asset || group.host || group.name || group.title || group.label || ""),
      name: String(group.name || group.title || group.vulnclass || group.asset || group.label || group.host || group.key || "未分类"),
      kind: String(group.vulnclass || ""),
      count: Number(group.count ?? group.total ?? children.length),
      severity: severityKey(group.severity || group.max_severity),
      children,
    };
  });
}

export function assetValue(asset) {
  if (asset.url) return asset.url;
  if (asset.domain) return asset.port ? `${asset.domain}:${asset.port}` : asset.domain;
  if (asset.ip) return asset.port ? `${asset.ip}:${asset.port}` : asset.ip;
  return String(asset.value || asset.app_name || asset.service_name || asset.root_domain || asset.label || `资产 ${asset.id ?? ""}`);
}

export function tokenSum(tokens) {
  if (!tokens || typeof tokens !== "object") return null;
  return Number(tokens.input_tokens || 0) + Number(tokens.output_tokens || 0);
}
