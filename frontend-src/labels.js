// 状态值到“中文名 + 语气”的对照表。同一个值在每个页面都是同一个名字；表里没有的值原样显示、语气中性，
// 这样 ARTEX 新增的状态不会被吞掉。
const entry = (label, tone = "") => ({ label, tone });

const RUNNING = entry("进行中", "info");
const FAILED = entry("失败", "danger");
const PAUSED = entry("已暂停", "warn");
const QUEUED = entry("排队中", "warn");

export const TASK_STATUS = {
  running: RUNNING, exploring: RUNNING, active: RUNNING, planning: RUNNING,
  queued: QUEUED, pending: QUEUED, created: QUEUED,
  paused: PAUSED,
  done: entry("已结束", "ok"), completed: entry("已结束", "ok"), finished: entry("已结束", "ok"),
  failed: FAILED, error: FAILED, timeout: entry("已超时", "danger"),
  stopped: entry("已停止"), cancelled: entry("已停止"), canceled: entry("已停止"), closed: entry("已关闭"), archived: entry("已归档"),
};

export const NODE_STATE = {
  open: entry("待处理"), pending: entry("待处理"), queued: entry("待处理"),
  claimed: RUNNING, running: RUNNING, exploring: RUNNING, active: RUNNING,
  done: entry("已完成", "ok"), completed: entry("已完成", "ok"), closed: entry("已关闭"),
  confirmed: entry("已确认", "ok"), rejected: entry("已排除"), dismissed: entry("已排除"),
  paused: PAUSED, blocked: entry("受阻", "warn"), failed: FAILED, error: FAILED, idle: entry("空闲"),
};

export const FINDING_STATUS = {
  confirmed: entry("已确认", "ok"), verified: entry("已确认", "ok"),
  open: entry("待确认", "warn"), pending: entry("待确认", "warn"), unconfirmed: entry("待确认", "warn"), new: entry("待确认", "warn"),
  fixed: entry("已修复"), closed: entry("已关闭"), resolved: entry("已关闭"),
  rejected: entry("已排除"), false_positive: entry("误报"), ignored: entry("已忽略"),
};

export const RETEST_STATUS = {
  queued: entry("等待复测", "info"), pending: entry("等待复测", "info"), running: entry("复测中", "info"),
  reproduced: entry("仍可复现", "danger"), fixed: entry("已修复", "ok"), inconclusive: entry("无法确定", "warn"),
  done: entry("复测完成"), completed: entry("复测完成"),
  failed: entry("复测失败", "danger"), error: entry("复测失败", "danger"), timeout: entry("复测超时", "danger"),
};

export const INTERCEPT_STATUS = {
  allowed: entry("已放行", "ok"), approved: entry("已放行", "ok"), allow: entry("已放行", "ok"),
  denied: entry("已拦截", "danger"), blocked: entry("已拦截", "danger"), rejected: entry("已拦截", "danger"), deny: entry("已拦截", "danger"),
  pending: entry("等待审批", "warn"), ask: entry("等待审批", "warn"), timeout: entry("审批超时", "warn"),
};

export const DECISION_SOURCE = { rule: "规则", judge: "模型", human: "人工" };

export const SEVERITY = {
  critical: entry("严重", "critical"), high: entry("高危", "danger"), medium: entry("中危", "warn"), low: entry("低危", "info"), info: entry("信息"),
};

export const NODE_TYPE = {
  task: { label: "任务", icon: "flag" }, begin: { label: "开始", icon: "flag" }, goal: { label: "目标", icon: "flag" },
  intent: { label: "测试方向", icon: "compass" }, fact: { label: "事实", icon: "note" }, finding: { label: "发现", icon: "alert" },
  hint: { label: "提示", icon: "bulb" }, digest: { label: "小结", icon: "note" },
};

export const ASSET_TYPE = {
  company: "组织", root_domain: "主域名", subdomain: "子域名", domain: "域名", ip: "IP", service: "服务", app: "应用", endpoint: "接口", url: "网址",
};

export const EVIDENCE_ROLE = { proof: "证明", control: "对照", evidence: "证据", request: "请求", baseline: "基线" };

export function lookup(table, value) {
  const raw = String(value ?? "").trim();
  if (!raw) return entry("未知");
  return table[raw.toLowerCase()] ?? entry(raw);
}

export function nodeType(node) {
  const raw = String(node?.type || node?.kind || "").toLowerCase();
  return { key: raw, ...(NODE_TYPE[raw] ?? { label: raw || "节点", icon: "note" }) };
}

const SEVERITY_ALIASES = { 严重: "critical", 高: "high", 高危: "high", 中: "medium", 中危: "medium", 低: "low", 低危: "low", 信息: "info", informational: "info" };
export const SEVERITY_ORDER = ["critical", "high", "medium", "low", "info"];

export function severityKey(value) {
  const raw = String(value ?? "").trim().toLowerCase();
  return SEVERITY_ALIASES[raw] ?? raw;
}

export function parseTime(value) {
  if (value === null || value === undefined || value === "") return null;
  // ARTEX 的时间可能是 ISO 字符串，也可能是秒或毫秒时间戳。
  const numeric = typeof value === "number" ? value : /^\d+$/.test(String(value)) ? Number(value) : NaN;
  const date = Number.isNaN(numeric) ? new Date(value) : new Date(numeric < 1e12 ? numeric * 1000 : numeric);
  return Number.isNaN(date.getTime()) || date.getTime() <= 0 ? null : date;
}

const pad = (n) => String(n).padStart(2, "0");

export function formatTime(value) {
  const d = parseTime(value);
  return d ? `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}` : "";
}

export function relativeTime(value, now = Date.now()) {
  const d = parseTime(value);
  if (!d) return "";
  const minutes = Math.floor((now - d.getTime()) / 60_000);
  if (minutes < 1) return "刚刚";
  if (minutes < 60) return `${minutes} 分钟前`;
  if (minutes < 60 * 24) return `${Math.floor(minutes / 60)} 小时前`;
  if (minutes < 60 * 24 * 30) return `${Math.floor(minutes / (60 * 24))} 天前`;
  return formatTime(value).slice(0, 10);
}

export function formatCount(value) {
  const n = Number(value);
  if (value === null || value === undefined || value === "" || !Number.isFinite(n)) return "";
  if (n >= 1e8) return `${trimZero(n / 1e8)} 亿`;
  if (n >= 1e4) return `${trimZero(n / 1e4)} 万`;
  return n.toLocaleString("en-US");
}

function trimZero(n) {
  return n.toFixed(1).replace(/\.0$/, "");
}
