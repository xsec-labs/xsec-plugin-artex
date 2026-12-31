import { NODE_STATE, TASK_STATUS, lookup, parseTime, severityKey } from "./labels.js";
import { listOf, severityCounts } from "./model.js";

const PERCENT_SCALE = 100;
const TRIGGER_TITLE_RE = /^(?:工具触发|Tool trigger)\s*[·:]/i;
const TASK_REF_RE = /\btask#(\d+)\b/i;

const INTENT_STATE_RANK = {
  running: 0,
  claimed: 0,
  exploring: 0,
  active: 0,
  open: 1,
  pending: 1,
  queued: 1,
  paused: 2,
  blocked: 2,
  done: 3,
  completed: 3,
  closed: 3,
  failed: 4,
  error: 4,
};

// ARTEX GET /api/tasks/{id}/coverage 返回的 pct 为 0~1 小数比例（如 11/19 = 0.5789）。
export function normalizeCoverage(cov) {
  if (cov?.enabled === false) {
    return { enabled: false, pct: null, rounded: null, tested: NaN, total: NaN };
  }
  const tested = Number(cov?.tested ?? NaN);
  const total = Number(cov?.denominator ?? NaN);
  const rawPct = cov?.pct === null || cov?.pct === undefined ? NaN : Number(cov.pct);
  if (!Number.isFinite(rawPct)) {
    return { enabled: true, pct: null, rounded: null, tested, total };
  }
  const pct = Math.max(0, Math.min(PERCENT_SCALE, rawPct * PERCENT_SCALE));
  return { enabled: true, pct, rounded: Math.round(pct), tested, total };
}

export function parsePayloadObject(raw) {
  if (raw && typeof raw === "object") return raw;
  if (typeof raw !== "string") return null;
  const trimmed = raw.trim();
  if (!trimmed.startsWith("{") || !trimmed.endsWith("}")) return null;
  try {
    const parsed = JSON.parse(trimmed);
    return parsed && typeof parsed === "object" && !Array.isArray(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

export function parsePayloadText(raw, fallback = "") {
  const obj = parsePayloadObject(raw);
  if (obj) {
    const candidate = obj.summary || obj.text || obj.description || obj.title || obj.goal || obj.name;
    if (typeof candidate === "string" && candidate.trim()) return candidate.trim();
  }
  if (typeof raw === "string" && raw.trim()) return raw.trim();
  return fallback;
}

export function parseIntent(intent) {
  const id = String(intent?.id ?? "");
  const obj = parsePayloadObject(intent?.payload);
  const summary = parsePayloadText(intent?.payload, String(intent?.summary || "子任务"));
  const stateKey = String(intent?.state || "open").toLowerCase();
  return {
    raw: intent,
    id,
    key: `intent:${id}`,
    summary,
    vulnclass: String(obj?.vulnclass || intent?.vulnclass || "").trim(),
    stateKey,
    status: lookup(NODE_STATE, stateKey),
    priority: Number(intent?.priority ?? 0),
    ts: intent?.ts || intent?.created_at || "",
  };
}

export function sortIntents(intents) {
  const rank = (it) => INTENT_STATE_RANK[it.stateKey] ?? 5;
  return [...intents].sort((a, b) => rank(a) - rank(b) || Number(b.id) - Number(a.id));
}

// ARTEX GET /api/exploration/findings/groups 按任务聚合，返回 task_id / task_name / task_description 与严重度计数。
export function normalizeFindingGroups(result) {
  const rows = listOf(result, "items", "groups");
  return rows.map((group) => {
    const taskId = group?.task_id !== undefined && group?.task_id !== null && String(group.task_id).trim() !== ""
      ? String(group.task_id).trim()
      : "";
    const vulnclass = String(group?.vulnclass || "").trim();
    const name = String(
      group?.task_name || group?.task_description || (taskId ? `任务 #${taskId}` : "") || group?.name || group?.title || vulnclass || "",
    ).trim();
    if (!name) {
      throw new Error("发现分组返回缺少任务或类别标识字段");
    }
    const counts = severityCounts(group);
    const totalFromCounts = counts.reduce((sum, item) => sum + item.count, 0);
    return {
      raw: group,
      id: taskId ? `task:${taskId}` : (vulnclass || name),
      taskId,
      vulnclass,
      name,
      status: group?.task_status ? lookup(TASK_STATUS, group.task_status) : null,
      counts,
      severity: counts[0]?.key || severityKey(group?.severity || group?.max_severity),
      count: Number(group?.count ?? group?.total ?? totalFromCounts),
      time: group?.last_found_at || group?.updated_at || "",
    };
  });
}

// ARTEX GET /api/exploration/findings/asset-tree 返回扁平 nodes（含 key / parent / kind / label / total）。
export function normalizeAssetTree(result) {
  const rawNodes = listOf(result, "nodes", "tree", "items", "assets");
  const byKey = new Map();
  const normalized = rawNodes.map((node) => {
    const key = String(node?.key || "").trim();
    const label = String(node?.label || node?.asset || node?.name || key).trim();
    if (!key || !label) {
      throw new Error("资产树返回节点缺少 key 或 label 字段");
    }
    const counts = severityCounts(node);
    const item = {
      raw: node,
      key,
      parent: String(node?.parent || "").trim(),
      kind: String(node?.kind || node?.type || "").trim(),
      label,
      selfCount: Number(node?.self ?? 0),
      count: Number(node?.total ?? node?.count ?? counts.reduce((sum, c) => sum + c.count, 0)),
      counts,
      severity: counts[0]?.key || severityKey(node?.severity || node?.max_severity),
      time: node?.last_found_at || node?.updated_at || "",
      children: [],
    };
    byKey.set(key, item);
    return item;
  });

  const roots = [];
  for (const node of normalized) {
    if (node.parent && byKey.has(node.parent) && node.parent !== node.key) {
      byKey.get(node.parent).children.push(node);
    } else {
      roots.push(node);
    }
  }
  return roots;
}

export function isTriggeredConversation(conv) {
  if (conv?.trigger || conv?.source === "trigger" || conv?.kind === "trigger") return true;
  return TRIGGER_TITLE_RE.test(String(conv?.title || "").trim());
}

export function normalizeConversations(data) {
  const rawAgents = listOf(data?.agents, "agents", "items");
  const agentLabels = new Map(rawAgents.map((a) => [String(a.key), String(a.name || a.key)]));
  const chatAgents = rawAgents
    .filter((a) => a?.enabled !== false && (!a?.role || a.role === "assistant"))
    .map((a) => ({ value: String(a.key), label: String(a.name || a.key) }));

  const items = listOf(data?.conversations, "conversations", "items").map((c) => {
    const id = String(c.id);
    const title = String(c.title || `对话 ${id}`).trim();
    const agentKey = String(c.agent_key || "");
    const taskMatch = title.match(TASK_REF_RE);
    const updatedAt = c.updated_at || c.created_at || "";
    return {
      raw: c,
      id,
      title,
      agentKey,
      agentLabel: agentLabels.get(agentKey) || agentKey,
      triggered: isTriggeredConversation(c),
      taskId: taskMatch ? taskMatch[1] : "",
      pinned: Boolean(c.pinned),
      running: Boolean(c.running),
      updatedAt,
      sortTime: parseTime(updatedAt)?.getTime() ?? 0,
    };
  });

  items.sort((a, b) => Number(b.pinned) - Number(a.pinned) || b.sortTime - a.sortTime || Number(b.id) - Number(a.id));
  return { conversations: items, agents: chatAgents };
}
