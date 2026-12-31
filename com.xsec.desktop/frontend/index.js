// frontend-src/icons.js
var SVG_NAMESPACE = "http://www.w3.org/2000/svg";
var PATHS = {
  back: ["M19 12H5", "M11 6l-6 6 6 6"],
  check: ["M5 12.5l4.5 4.5L19 7.5"],
  chevron: ["M9 6l6 6-6 6"],
  close: ["M6 6l12 12", "M18 6L6 18"],
  alert: ["M12 4l9 16H3z", "M12 10v4", "M12 17v.01"],
  flag: ["M5 21V4", "M5 4h12l-2.5 4L17 12H5"],
  compass: ["M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18Z", "M15.5 8.5l-2 5-5 2 2-5z"],
  bulb: ["M9 18h6", "M10 21h4", "M8.5 14.5A6 6 0 1 1 15.5 14.5c-.6.6-1 1.300-1 2.500h-5c0-1.200-.4-1.900-1-2.500Z"],
  note: ["M6 3h9l4 4v14H6z", "M9 12h7", "M9 16h5"],
  plus: ["M12 5v14", "M5 12h14"],
  refresh: ["M20 11a8 8 0 0 0-14.300-4.300L4 8.500", "M4 4v4.500h4.500", "M4 13a8 8 0 0 0 14.300 4.300l1.700-1.800", "M20 20v-4.500h-4.500"],
  search: ["M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14Z", "M16.500 16.500L21 21"],
  send: ["M12 19V5", "M6 11l6-6 6 6"]
};
function svgNode(tag, attrs = {}) {
  const node = document.createElementNS(SVG_NAMESPACE, tag);
  for (const [name, value] of Object.entries(attrs)) node.setAttribute(name, String(value));
  return node;
}
function icon(name, size = 16) {
  const svg = svgNode("svg", {
    "aria-hidden": "true",
    class: "ax-icon",
    viewBox: "0 0 24 24",
    width: size,
    height: size,
    fill: "none",
    stroke: "currentColor",
    "stroke-width": 1.75,
    "stroke-linecap": "round",
    "stroke-linejoin": "round"
  });
  for (const d of PATHS[name] ?? []) svg.append(svgNode("path", { d }));
  return svg;
}

// frontend-src/dom.js
function el(tag, attrs = {}, children = []) {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v === void 0 || v === null || v === false) continue;
    if (k === "class") node.className = v;
    else if (k === "text") node.textContent = String(v);
    else if (k.startsWith("on") && typeof v === "function") node.addEventListener(k.slice(2).toLowerCase(), v);
    else if (k === "checked" || k === "disabled" || k === "value") node[k] = v;
    else node.setAttribute(k, v === true ? "" : String(v));
  }
  append(node, children);
  return node;
}
function append(node, children) {
  for (const child of Array.isArray(children) ? children : [children]) {
    if (child === null || child === void 0 || child === false || child === "") continue;
    if (Array.isArray(child)) append(node, child);
    else node.append(child);
  }
  return node;
}
function clear(node) {
  node.replaceChildren();
}
function badge(label, tone = "") {
  return el("span", { class: tone ? `ax-badge is-${tone}` : "ax-badge", text: label });
}
function statusBadge(status) {
  return badge(status.label, status.tone);
}
function button(label, onClick, { variant = "", iconName = "", disabled = false, type = "button" } = {}) {
  return el("button", { class: `ax-btn ${variant && `is-${variant}`}`.trim(), type, disabled, onClick }, [iconName && icon(iconName, 15), label]);
}
function iconButton(name, label, onClick, extra = {}) {
  return el("button", { class: "ax-iconbtn", type: "button", "aria-label": label, title: label, onClick, ...extra }, [icon(name)]);
}
function subline(items) {
  return el("span", { class: "ax-row-sub" }, items.filter(Boolean).map((item) => typeof item === "string" ? el("span", { text: item }) : item));
}
function redraw(host, children) {
  const active = document.activeElement;
  const label = host.contains(active) ? active.getAttribute("aria-label") : null;
  host.replaceChildren(...append(document.createDocumentFragment(), children).childNodes);
  if (label) [...host.querySelectorAll("[aria-label]")].find((node) => node.getAttribute("aria-label") === label)?.focus();
}
async function withBusy(control, work) {
  if (control.disabled) return;
  control.disabled = true;
  control.setAttribute("aria-busy", "true");
  try {
    await work();
  } finally {
    control.disabled = false;
    control.removeAttribute("aria-busy");
  }
}
function tabs(items, active, onSelect, { label, className = "ax-tabs" }) {
  const list2 = el("div", { class: className, role: "tablist", "aria-label": label });
  items.forEach((item) => {
    list2.append(el("button", {
      type: "button",
      role: "tab",
      class: "ax-tab",
      "data-id": item.id,
      "aria-selected": String(item.id === active),
      tabindex: item.id === active ? "0" : "-1",
      onClick: () => onSelect(item.id)
    }, [item.label, item.count ? el("span", { class: "ax-tab-count", text: item.count }) : null]));
  });
  list2.addEventListener("keydown", (event) => {
    const step = { ArrowRight: 1, ArrowLeft: -1 }[event.key];
    if (!step) return;
    event.preventDefault();
    const index = items.findIndex((item) => item.id === event.target.dataset?.id);
    const next = items[(index + step + items.length) % items.length];
    onSelect(next.id);
    list2.ownerDocument.querySelector(`[role="tablist"][aria-label="${label}"] [data-id="${next.id}"]`)?.focus();
  });
  return list2;
}
function select(options, value, onChange, { label }) {
  const node = el(
    "select",
    { class: "ax-select", "aria-label": label, onChange: () => onChange(node.value) },
    options.map((o) => el("option", { value: o.value, text: o.label }))
  );
  node.value = value;
  return node;
}
function searchInput(value, onSearch, { label, live = false } = {}) {
  const input = el("input", {
    class: "ax-input",
    type: "search",
    value,
    placeholder: label,
    "aria-label": label,
    onKeydown: (event) => {
      if (event.key === "Enter" && !event.isComposing) onSearch(input.value.trim());
    },
    onInput: live ? () => onSearch(input.value.trim()) : void 0,
    // 点输入框里的清除按钮时，WebKit 和 Chromium 发 search 事件。
    onSearch: () => {
      if (input.value === "") onSearch("");
    }
  });
  return el("div", { class: "ax-search" }, [icon("search", 15), input]);
}
function chip(label, onRemove, { removeLabel = `清除${label}` } = {}) {
  return el("span", { class: "ax-chip" }, [
    el("span", { class: "ax-chip-text", text: label, title: label }),
    el("button", { type: "button", class: "ax-chip-x", "aria-label": removeLabel, title: removeLabel, onClick: onRemove }, [icon("close", 12)])
  ]);
}
function emptyState(title, { detail = "", action = null } = {}) {
  return el("div", { class: "ax-empty" }, [el("div", { class: "ax-empty-title", text: title }), detail && el("div", { text: detail }), action]);
}
function skeleton(rows = 4) {
  return el("div", { class: "ax-skeleton", role: "status", "aria-label": "正在加载" }, Array.from({ length: rows }, () => el("div")));
}
function disclosure(title, children, { open = false, onToggle } = {}) {
  const node = el("details", { class: "ax-disclosure", open }, [el("summary", {}, [icon("chevron", 14), title]), el("div", { class: "ax-disclosure-body" }, children)]);
  if (onToggle) node.addEventListener("toggle", () => onToggle(node.open));
  return node;
}
function section(title, children, trailing = null) {
  return el("section", { class: "ax-section" }, [el("div", { class: "ax-section-head" }, [el("h3", { text: title }), trailing]), children]);
}
function codeBlock(text) {
  return el("pre", { class: "ax-pre", text, tabindex: "0" });
}
function showToast(root, message, tone = "") {
  root.querySelector(".ax-toast")?.remove();
  const node = el("div", { class: tone ? `ax-toast is-${tone}` : "ax-toast", role: tone === "danger" ? "alert" : "status", text: message });
  root.append(node);
  setTimeout(() => node.remove(), tone === "danger" ? 8e3 : 3500);
}

// frontend-src/labels.js
var entry = (label, tone = "") => ({ label, tone });
var RUNNING = entry("进行中", "info");
var FAILED = entry("失败", "danger");
var PAUSED = entry("已暂停", "warn");
var QUEUED = entry("排队中", "warn");
var TASK_STATUS = {
  running: RUNNING,
  exploring: RUNNING,
  active: RUNNING,
  planning: RUNNING,
  queued: QUEUED,
  pending: QUEUED,
  created: QUEUED,
  paused: PAUSED,
  done: entry("已结束", "ok"),
  completed: entry("已结束", "ok"),
  finished: entry("已结束", "ok"),
  failed: FAILED,
  error: FAILED,
  timeout: entry("已超时", "danger"),
  stopped: entry("已停止"),
  cancelled: entry("已停止"),
  canceled: entry("已停止"),
  closed: entry("已关闭"),
  archived: entry("已归档")
};
var NODE_STATE = {
  open: entry("待处理"),
  pending: entry("待处理"),
  queued: entry("待处理"),
  claimed: RUNNING,
  running: RUNNING,
  exploring: RUNNING,
  active: RUNNING,
  done: entry("已完成", "ok"),
  completed: entry("已完成", "ok"),
  closed: entry("已关闭"),
  confirmed: entry("已确认", "ok"),
  rejected: entry("已排除"),
  dismissed: entry("已排除"),
  paused: PAUSED,
  blocked: entry("受阻", "warn"),
  failed: FAILED,
  error: FAILED,
  idle: entry("空闲")
};
var FINDING_STATUS = {
  confirmed: entry("已确认", "ok"),
  verified: entry("已确认", "ok"),
  open: entry("待确认", "warn"),
  pending: entry("待确认", "warn"),
  unconfirmed: entry("待确认", "warn"),
  new: entry("待确认", "warn"),
  fixed: entry("已修复"),
  closed: entry("已关闭"),
  resolved: entry("已关闭"),
  rejected: entry("已排除"),
  false_positive: entry("误报"),
  ignored: entry("已忽略")
};
var RETEST_STATUS = {
  queued: entry("等待复测", "info"),
  pending: entry("等待复测", "info"),
  running: entry("复测中", "info"),
  reproduced: entry("仍可复现", "danger"),
  fixed: entry("已修复", "ok"),
  inconclusive: entry("无法确定", "warn"),
  done: entry("复测完成"),
  completed: entry("复测完成"),
  failed: entry("复测失败", "danger"),
  error: entry("复测失败", "danger"),
  timeout: entry("复测超时", "danger")
};
var INTERCEPT_STATUS = {
  allowed: entry("已放行", "ok"),
  approved: entry("已放行", "ok"),
  allow: entry("已放行", "ok"),
  denied: entry("已拦截", "danger"),
  blocked: entry("已拦截", "danger"),
  rejected: entry("已拦截", "danger"),
  deny: entry("已拦截", "danger"),
  pending: entry("等待审批", "warn"),
  ask: entry("等待审批", "warn"),
  timeout: entry("审批超时", "warn")
};
var DECISION_SOURCE = { rule: "规则", judge: "模型", human: "人工" };
var SEVERITY = {
  critical: entry("严重", "critical"),
  high: entry("高危", "danger"),
  medium: entry("中危", "warn"),
  low: entry("低危", "info"),
  info: entry("信息")
};
var NODE_TYPE = {
  task: { label: "任务", icon: "flag" },
  begin: { label: "开始", icon: "flag" },
  goal: { label: "目标", icon: "flag" },
  intent: { label: "测试方向", icon: "compass" },
  fact: { label: "事实", icon: "note" },
  finding: { label: "发现", icon: "alert" },
  hint: { label: "提示", icon: "bulb" },
  digest: { label: "小结", icon: "note" }
};
var ASSET_TYPE = {
  company: "组织",
  root_domain: "主域名",
  subdomain: "子域名",
  domain: "域名",
  ip: "IP",
  service: "服务",
  app: "应用",
  endpoint: "接口",
  url: "网址"
};
var EVIDENCE_ROLE = { proof: "证明", control: "对照", evidence: "证据", request: "请求", baseline: "基线" };
function lookup(table2, value) {
  const raw = String(value ?? "").trim();
  if (!raw) return entry("未知");
  return table2[raw.toLowerCase()] ?? entry(raw);
}
function nodeType(node) {
  const raw = String(node?.type || node?.kind || "").toLowerCase();
  return { key: raw, ...NODE_TYPE[raw] ?? { label: raw || "节点", icon: "note" } };
}
var SEVERITY_ALIASES = { 严重: "critical", 高: "high", 高危: "high", 中: "medium", 中危: "medium", 低: "low", 低危: "low", 信息: "info", informational: "info" };
var SEVERITY_ORDER = ["critical", "high", "medium", "low", "info"];
function severityKey(value) {
  const raw = String(value ?? "").trim().toLowerCase();
  return SEVERITY_ALIASES[raw] ?? raw;
}
function parseTime(value) {
  if (value === null || value === void 0 || value === "") return null;
  const numeric = typeof value === "number" ? value : /^\d+$/.test(String(value)) ? Number(value) : NaN;
  const date = Number.isNaN(numeric) ? new Date(value) : new Date(numeric < 1e12 ? numeric * 1e3 : numeric);
  return Number.isNaN(date.getTime()) || date.getTime() <= 0 ? null : date;
}
var pad = (n) => String(n).padStart(2, "0");
function formatTime(value) {
  const d = parseTime(value);
  return d ? `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}` : "";
}
function relativeTime(value, now = Date.now()) {
  const d = parseTime(value);
  if (!d) return "";
  const minutes = Math.floor((now - d.getTime()) / 6e4);
  if (minutes < 1) return "刚刚";
  if (minutes < 60) return `${minutes} 分钟前`;
  if (minutes < 60 * 24) return `${Math.floor(minutes / 60)} 小时前`;
  if (minutes < 60 * 24 * 30) return `${Math.floor(minutes / (60 * 24))} 天前`;
  return formatTime(value).slice(0, 10);
}
function formatCount(value) {
  const n = Number(value);
  if (value === null || value === void 0 || value === "" || !Number.isFinite(n)) return "";
  if (n >= 1e8) return `${trimZero(n / 1e8)} 亿`;
  if (n >= 1e4) return `${trimZero(n / 1e4)} 万`;
  return n.toLocaleString("en-US");
}
function trimZero(n) {
  return n.toFixed(1).replace(/\.0$/, "");
}

// frontend-src/model.js
function listOf(value, ...keys) {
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
function severityCounts(findings) {
  if (!findings || typeof findings !== "object") return [];
  return SEVERITY_ORDER.map((key) => ({ key, count: Number(findings[key] || 0) })).filter((item) => item.count > 0);
}
function findingTotal(findings) {
  if (typeof findings === "number") return findings;
  return severityCounts(findings).reduce((sum, item) => sum + item.count, 0);
}
function normalizeTask(task, boundIds) {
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
    bound: boundIds.has(id)
  };
}
function taskPhase(status) {
  if (status === TASK_STATUS.running || status === TASK_STATUS.queued) return "running";
  if (status === TASK_STATUS.paused) return "paused";
  if (status === TASK_STATUS.failed || status === TASK_STATUS.timeout) return "failed";
  if (status.label === TASK_STATUS.done.label) return "done";
  return "other";
}
var PHASE_ORDER = { running: 0, paused: 1, failed: 2, done: 3, other: 4 };
function parseTaskList(result) {
  const boundIds = new Set(listOf(result?.project_bindings).map((b) => String(b.artex_task_id)));
  return listOf(result?.active_tasks ?? result, "tasks").map((task) => normalizeTask(task, boundIds)).sort((a, b) => PHASE_ORDER[a.phase] - PHASE_ORDER[b.phase] || Number(b.id) - Number(a.id) || 0);
}
function pendingOf(result, taskId) {
  return listOf(result?.pending, "pending", "items").filter((item) => String(item.task_id ?? item.task ?? "") === taskId);
}
function nextStep(task, pendingApprovals = 0) {
  if (pendingApprovals > 0) {
    return { tone: "warn", title: `有 ${pendingApprovals} 个操作在等人审批`, detail: "到 ARTEX 里放行或拒绝后，测试才会继续", action: "approvals", label: "查看" };
  }
  const found = task.findingTotal;
  switch (task.phase) {
    case "running":
      return { tone: "info", title: found > 0 ? `正在测试，已有 ${found} 个发现` : `ARTEX ${task.status.label === "排队中" ? "还没开始，正在排队" : "正在测试"}`, action: "message", label: "补充说明" };
    case "done":
      return found > 0 ? { tone: "ok", title: `测试已结束，共 ${found} 个发现`, detail: "核验通过后才写进报告", action: "verify", label: "让 Agent 核验并出报告", primary: true } : { tone: "ok", title: "测试已结束，没有发现问题", action: "verify", label: "让 Agent 核对并出报告", primary: true };
    case "paused":
      return { tone: "warn", title: "任务已暂停", detail: "到 ARTEX 里继续", action: "message", label: "查看会话" };
    case "failed":
      return { tone: "danger", title: `任务${task.status.label.replace(/^已/, "")}`, action: "message", label: "查看会话" };
    default:
      return null;
  }
}
function verifyTaskPrompt(task) {
  const head = `ARTEX 任务 #${task.id}「${task.name}」已结束。`;
  if (task.findingTotal === 0) {
    return `${head}它没有给出发现。请用 artex_task_report_bundle(task_id="${task.id}") 核对测试范围和覆盖情况，说明哪些没有测到，再用 xsec_report_submit 生成正式报告。`;
  }
  return `${head}请用 artex_task_report_bundle(task_id="${task.id}") 和 artex_traffic_detail 逐条核验 ${task.findingTotal} 个发现的原始请求、响应和复测结论，把核验通过的写入项目成果（xsec_outcome_record），再用 xsec_report_submit 生成正式报告。`;
}
function verifyFindingPrompt(finding) {
  return `请核验 ARTEX 发现 #${finding.id}「${finding.name}」：用 artex_finding_detail(finding_id="${finding.id}") 和 artex_traffic_detail 检查原始请求、响应和复测结论，成立的话写入项目成果（xsec_outcome_record）。`;
}
function trafficPrompt(spec) {
  if (spec.source === "proxy") return `请查看 ARTEX 录制的流量：artex_traffic_detail(source="proxy", exchange_id="${spec.exchangeId}")。`;
  return `请查看 ARTEX 发现 #${spec.findingId} 的证据流量：artex_traffic_detail(source="finding_evidence", finding_id="${spec.findingId}", binding_id="${spec.bindingId}")。`;
}
function normalizeFinding(finding) {
  return {
    raw: finding,
    id: String(finding?.finding_id ?? finding?.id ?? ""),
    taskId: String(finding?.task_id ?? ""),
    name: String(finding?.name || finding?.title || finding?.vulnclass || "未命名发现"),
    severity: severityKey(finding?.severity),
    status: finding?.status,
    kind: String(finding?.vulnclass || ""),
    summary: String(finding?.summary || ""),
    time: finding?.ts || finding?.created_at || ""
  };
}
function sortBySeverity(findings) {
  const rank = (f) => {
    const i = SEVERITY_ORDER.indexOf(f.severity);
    return i < 0 ? SEVERITY_ORDER.length : i;
  };
  return [...findings].sort((a, b) => rank(a) - rank(b));
}
function retestOutcome(retest) {
  const verdict = retest?.verdict || retest?.result || retest?.conclusion;
  return lookup(RETEST_STATUS, verdict && RETEST_STATUS[String(verdict).toLowerCase()] ? verdict : retest?.status);
}
function latestRetest(retests) {
  return listOf(retests, "retests").reduce((best, item) => !best || Number(item.id) > Number(best.id) ? item : best, null);
}
function assetValue(asset) {
  if (asset.url) return asset.url;
  if (asset.domain) return asset.port ? `${asset.domain}:${asset.port}` : asset.domain;
  if (asset.ip) return asset.port ? `${asset.ip}:${asset.port}` : asset.ip;
  return String(asset.value || asset.app_name || asset.service_name || asset.root_domain || asset.label || `资产 ${asset.id ?? ""}`);
}
function tokenSum(tokens) {
  if (!tokens || typeof tokens !== "object") return null;
  return Number(tokens.input_tokens || 0) + Number(tokens.output_tokens || 0);
}

// frontend-src/fields.js
var FIELD_LABELS = {
  name: "名称",
  title: "标题",
  url: "地址",
  host: "主机",
  domain: "域名",
  ip: "IP",
  port: "端口",
  method: "方法",
  status: "状态码",
  tool_name: "工具",
  tool: "工具",
  command: "命令",
  reason: "原因",
  note: "说明",
  notes: "说明",
  kind: "类型",
  type: "类型",
  pattern: "目标",
  created_at: "时间",
  ts: "时间",
  started_at: "开始",
  finished_at: "结束",
  summary: "说明",
  payload: "内容",
  asset: "位置",
  asset_value: "位置",
  service_name: "服务",
  app_name: "应用",
  root_domain: "主域名",
  model: "模型",
  worker: "执行者",
  id: "编号"
};
var TIME_KEYS = /* @__PURE__ */ new Set(["created_at", "updated_at", "ts", "started_at", "finished_at", "decided_at"]);
var isPlain = (value) => ["string", "number", "boolean"].includes(typeof value) && value !== "";
function pairs(rows) {
  const shown = rows.filter(([, value]) => value !== void 0 && value !== null && value !== "");
  if (shown.length === 0) return null;
  return el("dl", { class: "ax-pairs" }, shown.flatMap(([label, value]) => [el("dt", { text: label }), el("dd", {}, [typeof value === "number" ? String(value) : value])]));
}
function recordFields(record, { skip = [] } = {}) {
  return pairs(Object.entries(record ?? {}).filter(([key, value]) => FIELD_LABELS[key] && isPlain(value) && !skip.includes(key)).map(([key, value]) => [FIELD_LABELS[key], TIME_KEYS.has(key) ? formatTime(value) || String(value) : String(value)]));
}
function rawData(value) {
  return disclosure("原始数据", [codeBlock(typeof value === "string" ? value : JSON.stringify(value, null, 2))]);
}
function entryText(entry2) {
  if (isPlain(entry2)) return String(entry2);
  const main = ["text", "content", "payload", "summary", "description", "name", "title", "pattern", "value", "target", "url", "domain"].map((k) => entry2?.[k]).find(isPlain);
  const note = isPlain(entry2?.note) ? entry2.note : "";
  if (!main) return JSON.stringify(entry2);
  return note ? `${main}（${note}）` : String(main);
}
function entryList(value, ...keys) {
  const items = listOf(value, ...keys);
  if (items.length === 0) return null;
  return el("ul", { class: "ax-list" }, items.map((item) => el("li", { text: entryText(item) })));
}

// frontend-src/markdown.js
function renderMarkdown(source) {
  const lines = String(source ?? "").replace(/\r\n?/g, "\n").split("\n");
  const root = el("div", { class: "ax-markdown" });
  let index = 0;
  const takeWhile = (test) => {
    const taken = [];
    while (index < lines.length && test(lines[index])) taken.push(lines[index++]);
    return taken;
  };
  while (index < lines.length) {
    const line = lines[index];
    if (line.trim() === "") {
      index++;
      continue;
    }
    const fence = line.match(/^\s*(```+|~~~+)/);
    if (fence) {
      index++;
      const body = takeWhile((l) => !l.trim().startsWith(fence[1]));
      index++;
      root.append(codeBlock(body.join("\n")));
      continue;
    }
    const heading = line.match(/^(#{1,6})\s+(.*)$/);
    if (heading) {
      index++;
      root.append(append(el(`h${Math.min(heading[1].length + 1, 5)}`), inline(heading[2].replace(/\s+#+\s*$/, ""))));
      continue;
    }
    if (/^\s*([-*_])(\s*\1){2,}\s*$/.test(line)) {
      index++;
      root.append(el("hr"));
      continue;
    }
    if (isTable(lines, index)) {
      root.append(table(takeWhile((l) => l.includes("|"))));
      continue;
    }
    if (/^\s*>/.test(line)) {
      const quoted = takeWhile((l) => /^\s*>/.test(l)).map((l) => l.replace(/^\s*>\s?/, "")).join("\n");
      root.append(el("blockquote", {}, [renderMarkdown(quoted)]));
      continue;
    }
    if (LIST_ITEM.test(line)) {
      root.append(list(takeWhile((l) => LIST_ITEM.test(l) || /^\s{2,}\S/.test(l))));
      continue;
    }
    const text = [lines[index++], ...takeWhile((l) => l.trim() !== "" && !startsBlock(l))];
    root.append(append(el("p"), inline(text.join(" "))));
  }
  return root;
}
var LIST_ITEM = /^(\s*)([-*+]|\d+[.)])\s+(.*)$/;
var startsBlock = (line) => /^\s*(```|~~~|>)|^#{1,6}\s/.test(line) || LIST_ITEM.test(line) || line.trim().startsWith("|");
function isTable(lines, index) {
  return lines[index].includes("|") && /^\s*\|?\s*:?-{2,}:?\s*(\|\s*:?-{2,}:?\s*)*\|?\s*$/.test(lines[index + 1] ?? "");
}
var ESCAPED_PIPE = "\0";
var cells = (row2) => row2.trim().replaceAll("\\|", ESCAPED_PIPE).replace(/^\|/, "").replace(/\|$/, "").split("|").map((c) => c.trim().replaceAll(ESCAPED_PIPE, "|"));
function table(rows) {
  const [head, , ...body] = rows;
  return el("div", { class: "ax-table-wrap" }, [el("table", { class: "ax-table" }, [
    el("thead", {}, [el("tr", {}, cells(head).map((c) => append(el("th"), inline(c))))]),
    el("tbody", {}, body.map((row2) => el("tr", {}, cells(row2).map((c) => append(el("td"), inline(c))))))
  ])]);
}
function list(lines) {
  const base = lines[0].match(LIST_ITEM)[1].length;
  const root = el(/\d/.test(lines[0].match(LIST_ITEM)[2]) ? "ol" : "ul");
  let nested = [];
  const flush = () => {
    if (nested.length === 0) return;
    const host = root.lastElementChild;
    if (LIST_ITEM.test(nested[0])) host.append(list(nested));
    else append(host, [" ", ...inline(nested.map((l) => l.trim()).join(" "))]);
    nested = [];
  };
  for (const line of lines) {
    const item = line.match(LIST_ITEM);
    if (item && item[1].length <= base) {
      flush();
      root.append(append(el("li"), inline(item[3])));
    } else {
      nested.push(line);
    }
  }
  flush();
  return root;
}
function inline(text) {
  const out = [];
  const pattern = /(`+)(.+?)\1|\*\*(.+?)\*\*|__(.+?)__|\*([^*\s][^*]*?)\*(?!\w)|!?\[([^\]]*)\]\(([^)\s]+)[^)]*\)/g;
  let last = 0;
  for (const match of text.matchAll(pattern)) {
    if (match.index > last) out.push(text.slice(last, match.index));
    const [, , code, strong, strongAlt, emphasis, label, href] = match;
    if (code !== void 0) out.push(el("code", { text: code.trim() }));
    else if (strong ?? strongAlt) out.push(append(el("strong"), inline(strong ?? strongAlt)));
    else if (emphasis !== void 0) out.push(/[*\w]/.test(text[match.index - 1] ?? "") ? match[0] : append(el("em"), inline(emphasis)));
    else out.push(label && label !== href ? `${label}（${href}）` : href);
    last = match.index + match[0].length;
  }
  if (last < text.length) out.push(text.slice(last));
  return out;
}

// frontend-src/errors.js
var SETTINGS = "设置 → 插件 → ARTEX 协同";
var RULES = [
  { test: /缺少凭据|未配置 ARTEX 凭据|account context/i, title: "还没有填写 ARTEX 凭据", hint: `到「${SETTINGS}」填写后再试` },
  { test: /explicit retry/i, title: "ARTEX 连接需要重新启动", hint: "到插件页对 ARTEX 协同点“重试”" },
  { test: /远端连接开关未开启/, title: "只允许连接本机的 ARTEX", hint: `要连接其他机器，先在「${SETTINGS}」里允许` },
  { test: /登录.*(HTTP 401|密码错误)|用户名或密码错误|HTTP 401/, title: "ARTEX 拒绝了登录", hint: `检查「${SETTINGS}」里的凭据`, connection: true },
  { test: /connection refused|no such host|actively refused|connect: /i, title: "连不上 ARTEX", hint: `确认 ARTEX 已经启动，或在「${SETTINGS}」里改地址`, connection: true },
  { test: /deadline exceeded|timeout|timed out|超时/i, title: "ARTEX 没有及时响应", hint: "稍后再试", connection: true },
  { test: /HTTP 404/, title: "ARTEX 里找不到这条记录", hint: "它可能已被删除或归档" }
];
function explainError(err) {
  const raw = err instanceof Error ? err.message : String(err ?? "");
  const rule = RULES.find((item) => item.test.test(raw));
  if (rule) return { title: rule.title, hint: rule.hint, raw, connection: Boolean(rule.connection) };
  const http = raw.match(/HTTP (\d{3})(?::\s*(.*))?$/s);
  if (http) return { title: `ARTEX 返回了错误（${http[1]}）`, hint: (http[2] || "").slice(0, 200), raw };
  return { title: "操作没有完成", hint: raw.slice(0, 200), raw: raw.length > 200 ? raw : "" };
}
function errorLine(err) {
  const { title, hint } = explainError(err);
  return hint ? `${title}。${hint}` : title;
}

// frontend-src/region.js
function errorState(err, onRetry) {
  const { title, hint, raw } = explainError(err);
  return el("div", { class: "ax-error", role: "alert" }, [
    el("div", { class: "ax-error-title", text: title }),
    hint && el("div", { class: "ax-error-hint", text: hint }),
    onRetry && button("重试", onRetry, { iconName: "refresh" }),
    raw && raw !== hint && el("details", { class: "ax-error-raw" }, [el("summary", { text: "原始信息" }), el("code", { text: raw })])
  ]);
}
function createRegion(host, { load, render, onStale = () => {
}, rows = 4 }) {
  let token = 0;
  let shown = "";
  let failed = "";
  let stale = false;
  let disposed = false;
  async function run(silent) {
    const mine = ++token;
    const keep = silent && (shown !== "" || failed !== "");
    if (!keep) {
      shown = "";
      failed = "";
      host.replaceChildren(skeleton(rows));
    }
    try {
      const data = await load();
      if (disposed || mine !== token) return;
      if (stale) {
        stale = false;
        onStale(null);
      }
      const signature = JSON.stringify(data) ?? "null";
      if (keep && signature === shown) return;
      const top = host.scrollTop;
      const focused = host.contains(document.activeElement) ? document.activeElement.dataset.id : "";
      clear(host);
      render(data, host);
      shown = signature;
      failed = "";
      if (keep) host.scrollTop = top;
      if (focused) [...host.querySelectorAll("[data-id]")].find((node) => node.dataset.id === focused)?.focus({ preventScroll: true });
    } catch (err) {
      if (disposed || mine !== token) return;
      const reason = String(err?.message ?? err) || "error";
      if (shown !== "") {
        stale = true;
        onStale(err);
        return;
      }
      if (reason !== failed) host.replaceChildren(errorState(err, () => start(false)));
      failed = reason;
    }
  }
  let running = null;
  let queued = null;
  function start(silent) {
    const mine = run(silent).finally(() => {
      if (running === mine) running = null;
    });
    running = mine;
    return mine;
  }
  function refresh() {
    if (!running) return start(true);
    queued ??= (async () => {
      while (running) await running;
      queued = null;
      if (!disposed) await start(true);
    })();
    return queued;
  }
  return { reload: () => start(false), refresh, dispose: () => {
    disposed = true;
  } };
}
var FULL_REFRESH_PAGES = 5;
function createPager({ pageSize, fetchPage }) {
  let pages = 1;
  let loaded = 0;
  let items = [];
  let last = 0;
  let epoch = 0;
  return {
    reset() {
      pages = 1;
      loaded = 0;
      items = [];
      epoch += 1;
    },
    more() {
      pages += 1;
    },
    async load() {
      const want = pages;
      const mine = epoch;
      const all = want <= FULL_REFRESH_PAGES;
      const indexes = Array.from({ length: want }, (_, index) => index).filter((index) => all || index === 0 || index >= loaded);
      const results = await Promise.all(indexes.map((index) => fetchPage(index, pageSize)));
      const [first, ...rest] = results.map((r) => r.items);
      const { total, extra } = results[0];
      const known = new Set(items.map(rowKey));
      const gap = !all && items.length > 0 && first.length > 0 && !first.some((row2) => known.has(rowKey(row2)));
      if (gap && mine === epoch) pages = 1;
      const merged = uniqueRows(gap ? first : all ? [...first, ...rest.flat()] : [...first, ...items, ...rest.flat()]);
      const lastCount = gap ? first.length : indexes[indexes.length - 1] === want - 1 ? results[results.length - 1].items.length : last;
      if (mine === epoch) {
        items = merged;
        loaded = gap ? 1 : want;
        last = lastCount;
      }
      return { items: merged, total, hasMore: Number.isFinite(total) ? merged.length < total && lastCount > 0 : lastCount >= pageSize, first: extra };
    }
  };
}
var rowKey = (row2) => String(row2?.id || row2?.finding_id || JSON.stringify(row2));
function uniqueRows(rows) {
  const seen = /* @__PURE__ */ new Set();
  return rows.filter((row2) => {
    const key = rowKey(row2);
    return !seen.has(key) && seen.add(key);
  });
}
function moreButton(onMore, label = "加载更多") {
  return el("div", { class: "ax-more" }, [button(label, onMore, { variant: "ghost" })]);
}

// frontend-src/chat-panel.js
var PAGE = 60;
var TOOL_KINDS = /tool|call|exec|result|observation/;
var USER_KINDS = /^(user|human|prompt)/;
var NEAR_BOTTOM = 80;
function classifyStep(item) {
  const kind = String(item.kind || item.role || "").toLowerCase();
  if (USER_KINDS.test(kind) || String(item.role).toLowerCase() === "user") return "user";
  if (TOOL_KINDS.test(kind)) return "tool";
  return "text";
}
function groupSteps(items) {
  const groups = [];
  for (const item of items) {
    const type = classifyStep(item);
    const last = groups[groups.length - 1];
    if (type === "tool" && last?.type === "tool") last.items.push(item);
    else groups.push({ type, items: [item] });
  }
  return groups;
}
function mountChat(ctx, host, { loadPage, loadDetail, send, placeholder, emptyText, draftKey, footer = null }) {
  const stream = el("div", { class: "ax-scroll ax-stream", tabindex: "0", "aria-label": "会话记录" });
  clear(host);
  host.append(stream);
  let pinned = true;
  stream.addEventListener("scroll", () => {
    pinned = stream.scrollHeight - stream.scrollTop - stream.clientHeight < NEAR_BOTTOM;
  });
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
      if (pinned) requestAnimationFrame(() => {
        stream.scrollTop = stream.scrollHeight;
      });
    },
    onStale: ctx.onStale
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
    const drafts = ctx.state.messages ??= {};
    const input = el("textarea", {
      class: "ax-textarea",
      rows: 1,
      placeholder,
      "aria-label": placeholder,
      value: drafts[draftKey] || "",
      onInput: () => {
        drafts[draftKey] = input.value;
        ctx.persist();
        fit();
      },
      onKeydown: (event) => {
        if (event.key !== "Enter" || event.shiftKey || event.isComposing) return;
        event.preventDefault();
        submit.click();
      }
    });
    const fit = () => {
      input.style.height = "auto";
      input.style.height = `${Math.min(input.scrollHeight + 2, 160)}px`;
    };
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
var textOf = (item) => String(item.summary || item.text || item.content || "");
function renderGroup(ctx, group, loadDetail) {
  const [item] = group.items;
  if (group.type === "tool") {
    return el("div", { class: "ax-tools" }, group.items.map((step) => el("button", {
      type: "button",
      class: "ax-tool-step",
      title: textOf(step),
      onClick: () => openStep(ctx, step, loadDetail)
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
        const parts = [["工具", record.tool ?? record.tool_name], ["输入", record.input ?? record.args ?? record.tool_input], ["输出", record.output ?? record.result ?? record.detail]].filter(([, value]) => value !== void 0 && value !== null && value !== "");
        append(target, [
          el("p", { class: "ax-lead", text: textOf(step) }),
          parts.map(([label, value]) => el("section", { class: "ax-section" }, [el("h3", { text: label }), el("pre", { class: "ax-pre", tabindex: "0", text: typeof value === "string" ? value : JSON.stringify(value, null, 2) })])),
          rawData(detail)
        ]);
      }
    });
    void region.reload();
  }, { fresh: true });
}

// frontend-src/view-models.js
var PERCENT_SCALE = 100;
var TRIGGER_TITLE_RE = /^(?:工具触发|Tool trigger)\s*[·:]/i;
var TASK_REF_RE = /\btask#(\d+)\b/i;
var INTENT_STATE_RANK = {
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
  error: 4
};
function normalizeCoverage(cov) {
  if (cov?.enabled === false) {
    return { enabled: false, pct: null, rounded: null, tested: NaN, total: NaN };
  }
  const tested = Number(cov?.tested ?? NaN);
  const total = Number(cov?.denominator ?? NaN);
  const rawPct = cov?.pct === null || cov?.pct === void 0 ? NaN : Number(cov.pct);
  if (!Number.isFinite(rawPct)) {
    return { enabled: true, pct: null, rounded: null, tested, total };
  }
  const pct = Math.max(0, Math.min(PERCENT_SCALE, rawPct * PERCENT_SCALE));
  return { enabled: true, pct, rounded: Math.round(pct), tested, total };
}
function parsePayloadObject(raw) {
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
function parsePayloadText(raw, fallback = "") {
  const obj = parsePayloadObject(raw);
  if (obj) {
    const candidate = obj.summary || obj.text || obj.description || obj.title || obj.goal || obj.name;
    if (typeof candidate === "string" && candidate.trim()) return candidate.trim();
  }
  if (typeof raw === "string" && raw.trim()) return raw.trim();
  return fallback;
}
function parseIntent(intent) {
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
    ts: intent?.ts || intent?.created_at || ""
  };
}
function sortIntents(intents) {
  const rank = (it) => INTENT_STATE_RANK[it.stateKey] ?? 5;
  return [...intents].sort((a, b) => rank(a) - rank(b) || Number(b.id) - Number(a.id));
}
function normalizeFindingGroups(result) {
  const rows = listOf(result, "items", "groups");
  return rows.map((group) => {
    const taskId = group?.task_id !== void 0 && group?.task_id !== null && String(group.task_id).trim() !== "" ? String(group.task_id).trim() : "";
    const vulnclass = String(group?.vulnclass || "").trim();
    const name = String(
      group?.task_name || group?.task_description || (taskId ? `任务 #${taskId}` : "") || group?.name || group?.title || vulnclass || ""
    ).trim();
    if (!name) {
      throw new Error("发现分组返回缺少任务或类别标识字段");
    }
    const counts = severityCounts(group);
    const totalFromCounts = counts.reduce((sum, item) => sum + item.count, 0);
    return {
      raw: group,
      id: taskId ? `task:${taskId}` : vulnclass || name,
      taskId,
      vulnclass,
      name,
      status: group?.task_status ? lookup(TASK_STATUS, group.task_status) : null,
      counts,
      severity: counts[0]?.key || severityKey(group?.severity || group?.max_severity),
      count: Number(group?.count ?? group?.total ?? totalFromCounts),
      time: group?.last_found_at || group?.updated_at || ""
    };
  });
}
function normalizeAssetTree(result) {
  const rawNodes = listOf(result, "nodes", "tree", "items", "assets");
  const byKey = /* @__PURE__ */ new Map();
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
      children: []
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
function isTriggeredConversation(conv) {
  if (conv?.trigger || conv?.source === "trigger" || conv?.kind === "trigger") return true;
  return TRIGGER_TITLE_RE.test(String(conv?.title || "").trim());
}
function normalizeConversations(data) {
  const rawAgents = listOf(data?.agents, "agents", "items");
  const agentLabels = new Map(rawAgents.map((a) => [String(a.key), String(a.name || a.key)]));
  const chatAgents = rawAgents.filter((a) => a?.enabled !== false && (!a?.role || a.role === "assistant")).map((a) => ({ value: String(a.key), label: String(a.name || a.key) }));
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
      sortTime: parseTime(updatedAt)?.getTime() ?? 0
    };
  });
  items.sort((a, b) => Number(b.pinned) - Number(a.pinned) || b.sortTime - a.sortTime || Number(b.id) - Number(a.id));
  return { conversations: items, agents: chatAgents };
}

// frontend-src/task-sessions.js
var BASE_SESSIONS = [
  { id: "main", label: "主 Agent" },
  { id: "plan", label: "规划" }
];
var WORKER_FILTERS = [
  { id: "all", label: "全部" },
  { id: "active", label: "进行中" },
  { id: "done", label: "已完成" }
];
var ACTIVE_STATES = /* @__PURE__ */ new Set(["running", "claimed", "exploring", "active", "open", "pending", "queued"]);
var DONE_STATES = /* @__PURE__ */ new Set(["done", "completed", "closed", "failed", "error"]);
var WORKER_BATCH = 50;
function mountSessions(ctx, host) {
  const taskId = ctx.task().id;
  const state = { mainStatus: lookup(NODE_STATE, "idle"), intents: [], active: "main", chat: null };
  const bar = el("div", { class: "ax-session-bar" });
  const body = el("div", { class: "ax-chat" });
  host.append(bar, body);
  const open = (key) => {
    state.active = key;
    renderSessionBar(bar, { state, onSelect: open, onPickWorker: () => openWorkerPicker(ctx, state, open) });
    state.chat?.dispose();
    state.chat = mountChat(ctx, body, buildSessionChat(ctx, { taskId, key, onBackMain: () => open("main") }));
  };
  const region = createRegion(bar, {
    rows: 1,
    load: () => ctx.api.callMCP("xsec.artex.tasks.sessions.list", { task_id: taskId }),
    render(data) {
      state.mainStatus = lookup(NODE_STATE, data?.chat_status?.running ? "running" : "idle");
      state.intents = sortIntents(listOf(data?.intents, "items", "intents").map(parseIntent));
      renderSessionBar(bar, { state, onSelect: open, onPickWorker: () => openWorkerPicker(ctx, state, open) });
    },
    onStale: ctx.onStale
  });
  void region.reload().then(() => open("main"));
  return {
    refresh({ full } = {}) {
      if (full && !bar.contains(document.activeElement)) void region.refresh();
      void state.chat?.refresh();
    },
    dispose() {
      region.dispose();
      state.chat?.dispose();
    }
  };
}
function renderSessionBar(bar, { state, onSelect, onPickWorker }) {
  const activeWorker = state.intents.find((it) => it.key === state.active);
  const runningCount = state.intents.filter((it) => it.stateKey === "running").length;
  const workerLabel = state.intents.length === 0 ? "子任务" : runningCount > 0 ? `子任务 ${runningCount}/${state.intents.length}` : `子任务 ${state.intents.length}`;
  redraw(bar, [
    tabs(BASE_SESSIONS, activeWorker ? "" : state.active, onSelect, { label: "任务会话", className: "ax-seg" }),
    state.active === "main" ? statusBadge(state.mainStatus) : "",
    state.intents.length > 0 ? button(workerLabel, onPickWorker, { variant: activeWorker ? "primary" : "" }) : "",
    activeWorker ? el("span", { class: "ax-session-current" }, [
      el("strong", { text: `#${activeWorker.id} ${activeWorker.summary}`, title: activeWorker.summary }),
      statusBadge(activeWorker.status)
    ]) : ""
  ]);
}
function openWorkerPicker(ctx, state, onSelect) {
  let scope = "all";
  let query = "";
  let shown = WORKER_BATCH;
  ctx.drawer.open(`子任务会话（${state.intents.length}）`, (host) => {
    const controls = el("div", { class: "ax-session-pick" });
    const list2 = el("div");
    host.append(controls, list2);
    const paintList = () => {
      clear(list2);
      const matched = filterWorkers(state.intents, scope, query);
      if (matched.length === 0) {
        list2.append(emptyState(query ? "没有匹配的子任务" : "这个状态下没有子任务"));
        return;
      }
      const visible = matched.slice(0, shown);
      list2.append(el("div", { class: "ax-rows" }, visible.map((it) => workerRow(it, state.active, () => {
        ctx.drawer.close();
        onSelect(it.key);
      }))));
      if (matched.length > visible.length) {
        list2.append(moreButton(() => {
          shown += WORKER_BATCH;
          paintList();
        }, `加载更多（剩余 ${matched.length - visible.length}）`));
      }
    };
    const paintControls = () => {
      const counts = {
        all: state.intents.length,
        active: state.intents.filter((it) => ACTIVE_STATES.has(it.stateKey)).length,
        done: state.intents.filter((it) => DONE_STATES.has(it.stateKey)).length
      };
      controls.replaceChildren(
        tabs(WORKER_FILTERS.map((f) => ({ ...f, count: counts[f.id] })), scope, (next) => {
          scope = next;
          shown = WORKER_BATCH;
          paintControls();
          paintList();
        }, { label: "子任务状态", className: "ax-seg" }),
        searchInput(query, (next) => {
          query = next;
          shown = WORKER_BATCH;
          paintList();
        }, { label: "搜索子任务", live: true })
      );
    };
    paintControls();
    paintList();
  });
}
function filterWorkers(intents, scope, query) {
  const needle = query.toLowerCase();
  return intents.filter((it) => {
    if (scope === "active" && !ACTIVE_STATES.has(it.stateKey)) return false;
    if (scope === "done" && !DONE_STATES.has(it.stateKey)) return false;
    if (!needle) return true;
    return `${it.id} ${it.vulnclass} ${it.summary}`.toLowerCase().includes(needle);
  });
}
function workerRow(intent, activeKey, onChoose) {
  return el("button", {
    type: "button",
    class: "ax-row",
    "data-id": intent.key,
    "aria-current": intent.key === activeKey ? "true" : void 0,
    onClick: onChoose
  }, [
    el("span", { class: "ax-row-main" }, [
      el("span", { class: "ax-row-title is-clamp2", text: intent.summary, title: intent.summary }),
      subline([
        `#${intent.id}`,
        intent.vulnclass && badge(intent.vulnclass),
        intent.ts && el("span", { title: formatTime(intent.ts), text: relativeTime(intent.ts) })
      ])
    ]),
    statusBadge(intent.status)
  ]);
}
function buildSessionChat(ctx, { taskId, key, onBackMain }) {
  const writable = key === "main";
  return {
    loadPage: async (before, limit) => {
      const result = await ctx.api.callMCP("xsec.artex.tasks.sessions.messages", { task_id: taskId, session: key, before: before || void 0, limit });
      return bySeq(listOf(result?.history ?? result, "items"));
    },
    loadDetail: async (step) => (await ctx.api.callMCP("xsec.artex.tasks.sessions.messages", { task_id: taskId, seq: Number(step.seq ?? step.id) }))?.detail,
    send: writable ? (message) => ctx.api.callMCP("xsec.artex.tasks.main-message.send", { task_id: taskId, message }) : null,
    placeholder: "给主 Agent 补充说明",
    emptyText: "还没有记录",
    draftKey: `task:${taskId}`,
    footer: el("div", { class: "ax-composer is-note" }, [
      el("span", { class: "ax-muted", text: "子任务只能查看" }),
      button("给主 Agent 发消息", onBackMain)
    ])
  };
}
function bySeq(items) {
  return items.map((item) => ({ ...item, seq: item.seq ?? item.id })).sort((a, b) => Number(a.seq) - Number(b.seq));
}

// frontend-src/conversations-view.js
var NEW = "0";
var DEFAULT_AGENT = "auto";
var LIST_BATCH = 50;
var SCOPE_MINE = "mine";
var SCOPE_TRIGGERED = "triggered";
function mountConversations(ctx, host) {
  const ui = {
    conversations: [],
    agents: [],
    scope: ctx.state.conversationScope === SCOPE_TRIGGERED ? SCOPE_TRIGGERED : SCOPE_MINE,
    active: ctx.state.conversationId || "",
    agent: DEFAULT_AGENT,
    query: "",
    shown: LIST_BATCH,
    narrowChat: false,
    chat: null
  };
  const listHead = el("div", { class: "ax-list-head" });
  const listBody = el("div", { class: "ax-scroll" });
  const chatHead = el("div", { class: "ax-chat-head" });
  const chatBody = el("div", { class: "ax-chat" });
  const split = el("div", { class: "ax-split is-chat" }, [
    el("aside", { class: "ax-side" }, [listHead, listBody]),
    el("div", { class: "ax-detail" }, [chatHead, chatBody])
  ]);
  host.append(split);
  const actions = createActions({ ctx, ui, split, listHead, listBody, chatHead, chatBody });
  const region = createRegion(listBody, {
    load: () => ctx.api.callMCP("xsec.artex.conversations.list", { include_agents: true }),
    render: (data) => actions.onLoaded(data),
    onStale: ctx.onStale
  });
  actions.setRegion(region);
  void region.reload();
  return {
    refresh({ full } = {}) {
      if (full && !listHead.contains(document.activeElement)) void region.refresh();
      void ui.chat?.refresh();
    },
    dispose() {
      region.dispose();
      ui.chat?.dispose();
    }
  };
}
function createActions({ ctx, ui, split, listHead, listBody, chatHead, chatBody }) {
  let region = null;
  const paintAll = () => {
    split.classList.toggle("has-task", ui.narrowChat);
    renderSidebarHead(listHead, { ui, onScope, onSearch, onNew: () => open(NEW, { enterNarrow: true }) });
    renderSidebarList(listBody, { ui, onOpen: (id) => open(id, { enterNarrow: true }), onMore });
    renderChatHeader(chatHead, { ui, onBack: () => {
      ui.narrowChat = false;
      split.classList.remove("has-task");
    }, onAgent: (v) => {
      ui.agent = v;
    } });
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
  return { setRegion: (r) => {
    region = r;
  }, onLoaded };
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
      { label: "对话分类", className: "ax-seg" }
    ),
    button("新对话", onNew, { variant: "primary", iconName: "plus" }),
    searchInput(ui.query, onSearch, { label: "搜索对话", live: true })
  );
}
function renderSidebarList(host, { ui, onOpen, onMore }) {
  clear(host);
  const pool = ui.conversations.filter((c) => ui.scope === SCOPE_TRIGGERED ? c.triggered : !c.triggered);
  const needle = ui.query.toLowerCase();
  const matched = needle ? pool.filter((c) => `${c.title} ${c.id} ${c.taskId ? `task#${c.taskId}` : ""} ${c.agentLabel}`.toLowerCase().includes(needle)) : pool;
  if (matched.length === 0) {
    host.append(emptyState(
      ui.query ? "没有匹配的对话" : ui.scope === SCOPE_MINE ? "还没有你的对话" : "还没有工具触发记录",
      { detail: !ui.query && ui.scope === SCOPE_MINE ? "点击上方「新对话」开始提问，工具自动触发的记录已收纳到右侧分类" : "" }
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
    type: "button",
    class: "ax-row",
    "data-id": conv.id,
    "aria-current": conv.id === activeId ? "true" : void 0,
    onClick: () => onOpen(conv.id)
  }, [
    el("span", { class: "ax-row-main" }, [
      el("span", { class: "ax-row-title is-clamp2", text: conv.title, title: conv.title }),
      subline([
        conv.agentLabel,
        conv.taskId && `任务 #${conv.taskId}`,
        conv.updatedAt && el("span", { title: formatTime(conv.updatedAt), text: relativeTime(conv.updatedAt) })
      ])
    ]),
    el("span", { class: "ax-row-end" }, [
      conv.running ? badge("运行中", "info") : null,
      conv.pinned ? badge("置顶") : null
    ])
  ]);
}
function renderChatHeader(host, { ui, onBack, onAgent }) {
  const current = ui.conversations.find((c) => c.id === ui.active);
  const title = ui.active === NEW ? "新对话" : current?.title || `对话 ${ui.active}`;
  host.replaceChildren(
    iconButton("back", "返回对话列表", onBack, { class: "ax-iconbtn ax-only-narrow" }),
    el("h2", { text: title, title }),
    ui.active === NEW && ui.agents.length > 1 ? select(ui.agents, ui.agent, onAgent, { label: "由谁回答" }) : "",
    current?.agentLabel ? badge(current.agentLabel) : "",
    current?.running ? badge("运行中", "info") : ""
  );
}
function buildChatOptions({ ctx, ui, id, onCreated }) {
  return {
    loadPage: async (before, limit) => {
      if (id === NEW) return [];
      const result = await ctx.api.callMCP("xsec.artex.conversations.messages", { conversation_id: Number(id), before: before || void 0, limit });
      return bySeq(listOf(result, "items", "messages"));
    },
    loadDetail: (step) => ctx.api.callMCP("xsec.artex.conversations.messages", { conversation_id: Number(id), seq: Number(step.seq) }),
    send: async (message) => {
      const sent = await ctx.api.callMCP("xsec.artex.conversations.send", {
        conversation_id: id === NEW ? void 0 : Number(id),
        agent_key: id === NEW ? ui.agent : void 0,
        message
      });
      if (id !== NEW || !sent?.conversation_id) return;
      delete ctx.state.messages?.[`conversation:${NEW}`];
      await onCreated(String(sent.conversation_id));
    },
    placeholder: "给 ARTEX 发消息",
    emptyText: id === NEW ? "问 ARTEX 任何跨任务的问题，例如对比两次测试的结论" : "这个对话还没有消息",
    draftKey: `conversation:${id}`
  };
}

// frontend-src/drawer.js
function createDrawer(root) {
  const stack = [];
  let backdrop = null;
  let panel = null;
  let opener = null;
  function open(title, render, { fresh = false } = {}) {
    if (fresh) stack.length = 0;
    if (!panel) build();
    stack.push({ title, render });
    paint();
  }
  function build() {
    opener = document.activeElement;
    backdrop = el("div", { class: "ax-backdrop", onClick: close });
    panel = el("div", { class: "ax-drawer", role: "dialog", "aria-modal": "true", tabindex: "-1" });
    panel.addEventListener("keydown", onKeydown);
    root.append(backdrop, panel);
  }
  function onKeydown(event) {
    if (event.isComposing) return;
    if (event.key === "Escape") {
      event.stopPropagation();
      back();
    }
    if (event.key === "Tab") trapFocus(event);
  }
  function trapFocus(event) {
    const items = [...panel.querySelectorAll("button, input, select, textarea, summary, pre[tabindex]")].filter((n) => !n.disabled && n.offsetParent !== null);
    if (items.length === 0) return;
    const [first, last] = [items[0], items[items.length - 1]];
    if (event.shiftKey && (document.activeElement === first || document.activeElement === panel)) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  }
  function paint() {
    const { title, render } = stack[stack.length - 1];
    clear(panel);
    panel.setAttribute("aria-label", title);
    const body = el("div", { class: "ax-drawer-body" });
    panel.append(el("div", { class: "ax-drawer-head" }, [
      stack.length > 1 ? iconButton("back", "返回", back) : null,
      el("h2", { text: title, title }),
      iconButton("close", "关闭", close)
    ]), body);
    render(body);
    panel.focus();
  }
  function back() {
    if (stack.length <= 1) return close();
    stack.pop();
    paint();
  }
  function close() {
    stack.length = 0;
    backdrop?.remove();
    panel?.remove();
    backdrop = null;
    panel = null;
    if (opener?.isConnected) opener.focus();
  }
  return { open, back, close };
}

// frontend-src/traffic-viewer.js
function openTraffic(ctx, spec) {
  ctx.drawer.open(spec.source === "proxy" ? spec.title || `流量 #${spec.exchangeId}` : "证据流量", (host) => {
    const region = createRegion(host, {
      load: () => ctx.api.callMCP("xsec.artex.traffic.detail", spec.source === "proxy" ? { source: "proxy", exchange_id: String(spec.exchangeId) } : { source: "finding_evidence", finding_id: spec.findingId, binding_id: spec.bindingId, context_task_id: spec.contextTaskId || void 0 }),
      render(data, target) {
        target.append(
          el("div", { class: "ax-actions" }, [button("让 Agent 查看", () => {
            ctx.drawer.close();
            void ctx.askAgent(trafficPrompt(spec));
          })]),
          el("div", { class: "ax-http-pair" }, spec.source === "proxy" ? proxySides(data?.exchange ?? {}) : evidenceSides(ctx, spec, data?.detail ?? {}))
        );
      }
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
    side("响应", snap.resp_head, chunked(ctx, spec, "response", detail.response))
  ];
}
function side(label, head, extra = []) {
  const text = String(head ?? "");
  return section(label, text || extra.length > 0 ? [text && el("pre", { class: "ax-pre is-http", tabindex: "0", text }), ...extra] : el("p", { class: "ax-muted", text: "没有录到内容" }));
}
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
        source: "finding_evidence",
        finding_id: spec.findingId,
        binding_id: spec.bindingId,
        context_task_id: spec.contextTaskId || void 0,
        body_side: bodySide,
        body_offset: offset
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
function prettyJSON(body) {
  if (body.truncated || !/^\s*[[{]/.test(body.content)) return body.content;
  try {
    return JSON.stringify(JSON.parse(body.content), null, 2);
  } catch {
    return body.content;
  }
}

// frontend-src/finding-detail.js
var TEXT_FIELDS = [["description", "问题说明"], ["impact", "影响"], ["reproduction", "复现步骤"], ["poc", "复现步骤"], ["remediation", "修复建议"], ["recommendation", "修复建议"]];
function severityBadge(severity) {
  return severity ? statusBadge(lookup(SEVERITY, severity)) : null;
}
function severityDots(counts) {
  if (!counts || counts.length === 0) return null;
  const text = counts.map((c) => `${lookup(SEVERITY, c.key).label} ${c.count}`).join("，");
  return el("span", { class: "ax-sev-dots", title: text, "aria-label": text }, counts.map((c) => el("span", { class: `is-${lookup(SEVERITY, c.key).tone}` }, [String(c.count)])));
}
function findingList(ctx, findings, { retests = /* @__PURE__ */ new Map(), showTask = false, contextTaskId = "" } = {}) {
  return el("div", { class: "ax-rows" }, sortBySeverity(findings).map((finding) => {
    const retest = latestRetest(retests.get(finding.id));
    return el("button", { type: "button", class: "ax-row", "data-id": finding.id, onClick: () => openFinding(ctx, finding, contextTaskId) }, [
      el("span", { class: "ax-row-sev" }, [severityBadge(finding.severity)]),
      el("span", { class: "ax-row-main" }, [
        el("span", { class: "ax-row-title is-wrap", text: finding.name }),
        subline([
          `#${finding.id}`,
          finding.kind !== finding.name && finding.kind,
          showTask && finding.taskId && `任务 #${finding.taskId}`,
          finding.time && el("span", { title: formatTime(finding.time), text: relativeTime(finding.time) })
        ])
      ]),
      el("span", { class: "ax-row-end" }, [retest && statusBadge(retestOutcome(retest)), finding.status && statusBadge(lookup(FINDING_STATUS, finding.status))])
    ]);
  }));
}
function openFinding(ctx, finding, contextTaskId = "") {
  ctx.drawer.open(finding.name, (host) => {
    const region = createRegion(host, {
      load: () => ctx.api.callMCP("xsec.artex.findings.detail", { finding_id: finding.id, context_task_id: contextTaskId || void 0 }),
      render: (data, target) => renderDetail(ctx, target, data, finding, contextTaskId)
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
      button("让 Agent 核验", () => {
        ctx.drawer.close();
        void ctx.askAgent(verifyFindingPrompt(finding));
      }, { variant: "primary" }),
      button("复测", () => openRetest(ctx, finding))
    ]),
    pairs([
      ["编号", `#${finding.id}`],
      ["类型", finding.kind],
      ["位置", raw.asset || raw.url || raw.asset_value],
      ["任务", finding.taskId && `#${finding.taskId}`],
      ["发现时间", formatTime(finding.time)]
    ]) ?? "",
    section(`证据流量 ${bindings.length || ""}`.trim(), bindings.length === 0 ? el("p", { class: "ax-muted", text: "ARTEX 没有给这个发现绑定原始流量，核验时要重新取证" }) : el("div", { class: "ax-rows is-boxed" }, bindings.map((b) => evidenceRow(ctx, b, finding, contextTaskId)))),
    ...uniqueTexts(raw).map(([label, text]) => section(label, el("div", { class: "ax-prewrap", text }))),
    retests.length > 0 ? section("复测记录", el("ul", { class: "ax-plain" }, retests.map(retestItem))) : "",
    lineage.length > 0 ? disclosure("怎么发现的", [el("ol", { class: "ax-trail" }, lineage.map((node) => el("li", {}, [icon(nodeType(node).icon, 14), el("span", {}, [el("span", { class: "ax-muted", text: `${nodeType(node).label} ` }), String(node.payload || node.summary || `#${node.id}`)])])))]) : "",
    rawData(data)
  );
}
function uniqueTexts(raw) {
  const seen = /* @__PURE__ */ new Set();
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
      subline([el("code", { text: `${snap.method || ""} ${snap.url || ""}`.trim() })])
    ]),
    el("span", { class: "ax-row-end" }, [binding.note && EVIDENCE_ROLE[binding.role] && el("span", { class: "ax-muted", text: EVIDENCE_ROLE[binding.role] }), snap.status && httpStatus(snap.status)])
  ]);
}
function httpStatus(status) {
  const code = Number(status);
  const tone = code >= 500 ? "danger" : code >= 400 ? "warn" : code >= 200 && code < 300 ? "ok" : "";
  return el("span", { class: tone ? `ax-http is-${tone}` : "ax-http", text: String(status) });
}
function retestItem(retest) {
  const time = retest.finished_at || retest.started_at || retest.created_at;
  return el("li", {}, [
    el("div", { class: "ax-inline" }, [statusBadge(retestOutcome(retest)), el("span", { class: "ax-muted", text: formatTime(time) })]),
    retest.summary || retest.notes ? el("div", { class: "ax-prewrap", text: retest.summary || retest.notes }) : null
  ]);
}
function openRetest(ctx, finding) {
  ctx.drawer.open("复测", (host) => {
    const notes = el("textarea", { id: "ax-retest-notes", class: "ax-textarea", rows: 3, maxlength: 4e3, placeholder: "例如：已在 1.8.2 修复，请换一个新订单号再试" });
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
      el("div", { class: "ax-form-actions" }, [button("取消", ctx.drawer.back), start])
    );
  });
}

// frontend-src/findings-view.js
var VIEWS = [
  { id: "flat", label: "列表" },
  { id: "groups", label: "按任务" },
  { id: "asset_tree", label: "按资产" }
];
var PAGE_SIZE = 50;
var INDENT_PX = 18;
var DEFAULT_OPEN_DEPTH = 1;
var CHEVRON_SIZE = 14;
function mountFindings(ctx, host) {
  const filter = { view: "flat", query: "", severity: "", taskId: "", taskLabel: "", assetScope: "", assetLabel: "", vulnclass: "" };
  const viewState = { counts: {}, expanded: /* @__PURE__ */ new Map(), treeRoots: [] };
  const bar = el("div", { class: "ax-toolbar" });
  const chips = el("div");
  const body = el("div", { class: "ax-scroll" });
  host.append(el("div", { class: "ax-page" }, [bar, chips, body]));
  const pager = createPager({
    pageSize: PAGE_SIZE,
    async fetchPage(index, limit) {
      const result = await ctx.api.callMCP("xsec.artex.findings.list", buildParams(filter, index, limit));
      return { items: parseViewItems(filter.view, result), total: Number(result?.total ?? NaN) };
    }
  });
  const apply = (change) => {
    Object.assign(filter, change);
    pager.reset();
    renderToolbar(bar, { filter, counts: viewState.counts, onApply: apply });
    renderFilterChips(chips, { filter, onApply: apply });
    void region.reload();
  };
  const region = createRegion(body, {
    load: () => pager.load(),
    render: (payload, target) => renderFindingsBody(target, { ctx, filter, payload, viewState, pager, region, onApply: apply }),
    onStale: ctx.onStale
  });
  const loadStats = async () => {
    try {
      const stats = await ctx.api.callMCP("xsec.artex.findings.list", { view: "stats" });
      viewState.counts = Object.fromEntries(severityCounts(stats?.by_severity ?? stats?.severity ?? stats).map((c) => [c.key, c.count]));
      renderToolbar(bar, { filter, counts: viewState.counts, onApply: apply });
    } catch (err) {
      ctx.onStale(err);
    }
  };
  renderToolbar(bar, { filter, counts: viewState.counts, onApply: apply });
  renderFilterChips(chips, { filter, onApply: apply });
  void region.reload();
  void loadStats();
  return {
    refresh({ full } = {}) {
      void region.refresh();
      if (full) void loadStats();
    },
    dispose: region.dispose
  };
}
function renderToolbar(bar, { filter, counts, onApply }) {
  if (bar.contains(document.activeElement) && document.activeElement.tagName === "INPUT") return;
  const sevOptions = [
    { value: "", label: "全部严重度" },
    ...SEVERITY_ORDER.map((key) => ({ value: key, label: counts[key] ? `${SEVERITY[key].label} ${counts[key]}` : SEVERITY[key].label }))
  ];
  const onSwitch = (view) => {
    const patch = { view };
    if (view === "groups") Object.assign(patch, { taskId: "", taskLabel: "" });
    if (view === "asset_tree") Object.assign(patch, { assetScope: "", assetLabel: "" });
    console.info("artex.findings.view", { view });
    onApply(patch);
  };
  redraw(bar, [
    tabs(VIEWS, filter.view, onSwitch, { label: "发现视图", className: "ax-seg" }),
    el("span", { class: "ax-spacer" }),
    select(sevOptions, filter.severity, (severity) => onApply({ severity }), { label: "严重度" }),
    searchInput(filter.query, (query) => onApply({ query }), { label: "搜索发现" })
  ]);
}
function renderFilterChips(host, { filter, onApply }) {
  const active = [];
  if (filter.view === "flat" && filter.taskId) {
    active.push(chip(`任务：#${filter.taskId} ${filter.taskLabel}`, () => onApply({ taskId: "", taskLabel: "" }), { removeLabel: "清除任务筛选" }));
  }
  if (filter.view === "flat" && filter.assetScope) {
    active.push(chip(`资产：${filter.assetLabel || filter.assetScope}`, () => onApply({ assetScope: "", assetLabel: "" }), { removeLabel: "清除资产筛选" }));
  }
  if (filter.vulnclass) {
    active.push(chip(`类型：${filter.vulnclass}`, () => onApply({ vulnclass: "" }), { removeLabel: "清除类型筛选" }));
  }
  if (active.length === 0) {
    clear(host);
    host.className = "";
    return;
  }
  host.className = "ax-chips";
  host.replaceChildren(...active);
}
function renderFindingsBody(target, { ctx, filter, payload, viewState, pager, region, onApply }) {
  const { items, hasMore } = payload;
  if (items.length === 0) {
    const filtered = hasActiveFilter(filter);
    const clearAll = () => onApply({ query: "", severity: "", taskId: "", taskLabel: "", assetScope: "", assetLabel: "", vulnclass: "" });
    target.append(emptyState(filtered ? "没有匹配的发现" : "ARTEX 还没有发现", {
      action: filtered ? button("清空筛选", clearAll, { variant: "ghost" }) : null
    }));
    return;
  }
  if (filter.view === "flat") {
    target.append(findingList(ctx, items.map(normalizeFinding), { showTask: true }));
  } else if (filter.view === "groups") {
    target.append(el("div", { class: "ax-rows" }, items.map((g) => taskGroupRow(g, onApply))));
  } else {
    viewState.treeRoots = items;
    paintAssetTree(target, { roots: items, expanded: viewState.expanded, onApply });
  }
  if (hasMore && filter.view !== "asset_tree") target.append(moreButton(() => {
    pager.more();
    void region.refresh();
  }));
}
function taskGroupRow(group, onApply) {
  const drill = group.taskId ? { view: "flat", taskId: group.taskId, taskLabel: group.name, assetScope: "", assetLabel: "", vulnclass: "" } : { view: "flat", vulnclass: group.vulnclass, taskId: "", taskLabel: "", assetScope: "", assetLabel: "" };
  return el("button", {
    type: "button",
    class: "ax-row",
    "data-id": group.id,
    onClick: () => {
      console.info("artex.findings.drilldown", { from: "groups", taskId: group.taskId || void 0 });
      onApply(drill);
    }
  }, [
    el("span", { class: "ax-row-sev" }, [severityBadge(group.severity)]),
    el("span", { class: "ax-row-main" }, [
      el("span", { class: "ax-row-title", text: group.name, title: group.name }),
      subline([
        group.taskId && `#${group.taskId}`,
        group.status && statusBadge(group.status),
        group.time && el("span", { title: formatTime(group.time), text: relativeTime(group.time) })
      ])
    ]),
    el("span", { class: "ax-row-end" }, [severityDots(group.counts), el("span", { class: "ax-muted", text: `${group.count} 个` })])
  ]);
}
function paintAssetTree(target, { roots, expanded, onApply }) {
  const rows = [];
  const repaint = () => paintAssetTree(target, { roots, expanded, onApply });
  const walk = (nodes, depth) => {
    for (const node of nodes) {
      const hasChildren = node.children.length > 0;
      const isOpen = expanded.has(node.key) ? expanded.get(node.key) : depth < DEFAULT_OPEN_DEPTH;
      rows.push(assetTreeRow(node, { depth, hasChildren, isOpen, expanded, onRepaint: repaint, onApply }));
      if (hasChildren && isOpen) walk(node.children, depth + 1);
    }
  };
  walk(roots, 0);
  target.replaceChildren(el("div", { class: "ax-rows" }, rows));
}
function assetTreeRow(node, { depth, hasChildren, isOpen, expanded, onRepaint, onApply }) {
  const toggle = hasChildren ? el("button", {
    type: "button",
    class: isOpen ? "ax-tree-toggle is-open" : "ax-tree-toggle",
    "aria-label": isOpen ? `收起 ${node.label}` : `展开 ${node.label}`,
    "aria-expanded": String(isOpen),
    onClick: () => {
      expanded.set(node.key, !isOpen);
      onRepaint();
    }
  }, [icon("chevron", CHEVRON_SIZE)]) : el("span", { class: "ax-tree-spacer" });
  const row2 = el("button", {
    type: "button",
    class: "ax-row",
    "data-id": node.key,
    onClick: () => {
      console.info("artex.findings.drilldown", { from: "asset_tree", assetScope: node.key });
      onApply({ view: "flat", assetScope: node.key, assetLabel: node.label, taskId: "", taskLabel: "", vulnclass: "" });
    }
  }, [
    el("span", { class: "ax-row-main" }, [
      el("span", { class: "ax-row-title", text: node.label, title: node.label }),
      subline([
        node.kind && badge(ASSET_TYPE[node.kind] ?? node.kind),
        node.time && el("span", { title: formatTime(node.time), text: relativeTime(node.time) })
      ])
    ]),
    el("span", { class: "ax-row-end" }, [severityDots(node.counts), el("span", { class: "ax-muted", text: `${node.count} 个` })])
  ]);
  return el("div", { class: "ax-tree-row", style: `padding-left:${depth * INDENT_PX}px;` }, [toggle, row2]);
}
function buildParams(filter, index, limit) {
  return {
    view: filter.view,
    task_id: filter.view === "flat" && filter.taskId ? filter.taskId : void 0,
    asset_scope: filter.view === "flat" && filter.assetScope ? filter.assetScope : void 0,
    vulnclass: filter.vulnclass || void 0,
    query: filter.query || void 0,
    severity: filter.severity || void 0,
    page: index + 1,
    limit
  };
}
function parseViewItems(view, result) {
  if (view === "flat") return listOf(result, "items");
  if (view === "groups") return normalizeFindingGroups(result);
  return normalizeAssetTree(result);
}
function hasActiveFilter(filter) {
  return Boolean(filter.query || filter.severity || filter.vulnclass || filter.view === "flat" && (filter.taskId || filter.assetScope));
}

// frontend-src/graph-views.js
var NODE_W = 190;
var NODE_H = 48;
var COL_GAP = 56;
var ROW_GAP = 14;
var PAD = 12;
var HEAD = 26;
var TYPE_ORDER = ["task", "begin", "goal", "hint", "fact", "intent", "finding", "digest"];
var shorten = (text, max) => {
  const chars = [...String(text)];
  return chars.length > max ? `${chars.slice(0, max - 1).join("")}…` : chars.join("");
};
function clickable(group, label, onSelect) {
  group.setAttribute("tabindex", "0");
  group.setAttribute("role", "button");
  group.setAttribute("aria-label", label);
  group.addEventListener("click", onSelect);
  group.addEventListener("keydown", (event) => {
    if (event.key !== "Enter" && event.key !== " ") return;
    event.preventDefault();
    onSelect();
  });
  const title = svgNode("title");
  title.textContent = label;
  group.append(title);
  return group;
}
function renderExplorationGraph({ nodes, edges, frontier }, onSelect) {
  const columns = groupByType(nodes);
  const position = /* @__PURE__ */ new Map();
  columns.forEach((column, x) => column.nodes.forEach((node, y) => {
    position.set(String(node.id), { x: PAD + x * (NODE_W + COL_GAP), y: PAD + HEAD + y * (NODE_H + ROW_GAP), node, column: x });
  }));
  const width = PAD * 2 + columns.length * NODE_W + (columns.length - 1) * COL_GAP;
  const height = PAD * 2 + HEAD + Math.max(...columns.map((c) => c.nodes.length)) * (NODE_H + ROW_GAP);
  const svg = svgNode("svg", { width, height, viewBox: `0 0 ${width} ${height}`, role: "group", "aria-label": "探索链路" });
  columns.forEach((column, x) => {
    const label = svgNode("text", { x: PAD + x * (NODE_W + COL_GAP), y: PAD + 12, class: "ax-graph-col" });
    label.textContent = `${column.label} ${column.nodes.length}`;
    svg.append(label);
  });
  for (const edge of edges) {
    const from = position.get(String(edge.src ?? edge.from ?? edge.source ?? ""));
    const to = position.get(String(edge.dst ?? edge.to ?? edge.target ?? ""));
    if (from && to) svg.append(svgNode("path", { d: edgePath(from, to), class: "ax-graph-edge" }));
  }
  for (const item of position.values()) svg.append(graphNode(item, frontier.has(String(item.node.id)), onSelect));
  return el("div", { class: "ax-graph" }, [svg]);
}
function groupByType(nodes) {
  const groups = /* @__PURE__ */ new Map();
  for (const node of nodes) {
    const type = nodeType(node);
    if (!groups.has(type.key)) groups.set(type.key, { key: type.key, label: type.label, nodes: [] });
    groups.get(type.key).nodes.push(node);
  }
  const rank = (key) => {
    const i = TYPE_ORDER.indexOf(key);
    return i < 0 ? TYPE_ORDER.length : i;
  };
  return [...groups.values()].sort((a, b) => rank(a.key) - rank(b.key));
}
function edgePath(a, b) {
  const [y1, y2] = [a.y + NODE_H / 2, b.y + NODE_H / 2];
  if (b.column <= a.column) {
    const x = Math.max(a.x, b.x) + NODE_W;
    return `M${a.x + NODE_W} ${y1}C${x + COL_GAP / 2} ${y1} ${x + COL_GAP / 2} ${y2} ${b.x + NODE_W} ${y2}`;
  }
  const middle = (a.x + NODE_W + b.x) / 2;
  return `M${a.x + NODE_W} ${y1}C${middle} ${y1} ${middle} ${y2} ${b.x} ${y2}`;
}
function graphNode({ x, y, node }, isFrontier, onSelect) {
  const type = nodeType(node);
  const text = String(node.payload || node.summary || node.title || node.text || `#${node.id}`);
  const group = svgNode("g", { class: `ax-graph-node is-${type.key}${isFrontier ? " is-frontier" : ""}`, transform: `translate(${x} ${y})` });
  group.append(svgNode("rect", { width: NODE_W, height: NODE_H, rx: 8 }));
  const title = svgNode("text", { x: 10, y: 20, class: "ax-graph-title" });
  title.textContent = shorten(text, 13);
  const sub = svgNode("text", { x: 10, y: 37, class: "ax-graph-sub" });
  sub.textContent = [`#${node.id}`, node.state && lookup(NODE_STATE, node.state).label].filter(Boolean).join(" · ");
  group.append(title, sub);
  return clickable(group, `${type.label}：${text}`, () => onSelect(node));
}
function renderCoverageGraph({ nodes, edges }, labelOf, onSelect) {
  const size = Math.max(440, Math.min(900, nodes.length * 34));
  const center = size / 2;
  const degree = /* @__PURE__ */ new Map();
  for (const edge of edges) for (const end of [edge.src ?? edge.source ?? edge.from, edge.dst ?? edge.target ?? edge.to]) degree.set(String(end), (degree.get(String(end)) ?? 0) + 1);
  const keyOf = (node) => String(node.key ?? node.id);
  const hub = nodes.reduce((best, node) => (degree.get(keyOf(node)) ?? 0) > (degree.get(keyOf(best)) ?? 0) ? node : best, nodes[0]);
  const ring = nodes.filter((node) => node !== hub);
  const points = /* @__PURE__ */ new Map([[keyOf(hub), { x: center, y: center, node: hub }]]);
  ring.forEach((node, index) => {
    const angle = 2 * Math.PI * index / ring.length - Math.PI / 2;
    points.set(keyOf(node), { x: center + center * 0.62 * Math.cos(angle), y: center + center * 0.72 * Math.sin(angle), node });
  });
  const svg = svgNode("svg", { width: size, height: size, viewBox: `0 0 ${size} ${size}`, role: "group", "aria-label": "资产覆盖图" });
  for (const edge of edges) {
    const a = points.get(String(edge.src ?? edge.source ?? edge.from ?? ""));
    const b = points.get(String(edge.dst ?? edge.target ?? edge.to ?? ""));
    if (a && b) svg.append(svgNode("line", { x1: a.x, y1: a.y, x2: b.x, y2: b.y, class: "ax-graph-edge" }));
  }
  for (const { x, y, node } of points.values()) {
    const text = labelOf(node);
    const group = svgNode("g", { class: node.tested ? "ax-cover-node is-tested" : "ax-cover-node" });
    group.append(svgNode("circle", { cx: x, cy: y, r: node === hub ? 9 : 7 }));
    const label = svgNode("text", { x, y: y + 22, "text-anchor": "middle", class: "ax-graph-sub" });
    label.textContent = shorten(text.replace(/^https?:\/\/[^/]+(?=\/.)/, ""), 26);
    group.append(label);
    svg.append(clickable(group, `${text}，${node.tested ? "已测" : "未测"}`, () => onSelect(node)));
  }
  return el("div", { class: `ax-graph is-centered${nodes.length <= 13 ? " is-fit" : ""}` }, [svg]);
}

// frontend-src/task-assets.js
var VIEWS2 = [{ id: "list", label: "列表" }, { id: "coverage", label: "覆盖图" }];
function mountAssets(ctx, host) {
  const taskId = ctx.task().id;
  const { state } = ctx;
  let counts = {};
  let view = null;
  const coverage = el("div", { class: "ax-summary" });
  const bar = el("div", { class: "ax-toolbar" });
  const body = el("div", { class: "ax-scroll" });
  host.append(coverage, bar, body);
  const graph = createRegion(coverage, {
    rows: 1,
    load: () => ctx.api.callMCP("xsec.artex.tasks.coverage-graph", { task_id: taskId }),
    render: (data, target) => target.append(coverageBar(data?.coverage ?? {})),
    onStale: ctx.onStale
  });
  function show(id) {
    state.assetView = id;
    ctx.persist();
    view?.dispose();
    bar.replaceChildren(tabs(VIEWS2, id, show, { label: "资产视图", className: "ax-seg" }));
    clear(body);
    view = id === "coverage" ? mountCoverage() : mountList();
  }
  function mountCoverage() {
    const region = createRegion(body, {
      load: () => ctx.api.callMCP("xsec.artex.tasks.coverage-graph", { task_id: taskId }),
      render(data, target) {
        const nodes = listOf(data?.graph, "nodes");
        if (nodes.length === 0) {
          target.append(emptyState("还没有覆盖数据"));
          return;
        }
        target.append(
          renderCoverageGraph({ nodes, edges: listOf(data?.graph, "edges") }, (n) => String(n.label || n.value || assetValue(n)), (n) => openAsset(ctx, taskId, n)),
          el("p", { class: "ax-muted ax-legend", text: "实心已测，空心未测" })
        );
      },
      onStale: ctx.onStale
    });
    void region.reload();
    return region;
  }
  function mountList() {
    let type = "";
    let dsl = "";
    const pager = createPager({
      pageSize: 50,
      async fetchPage(index, limit) {
        const result = await ctx.api.callMCP("xsec.artex.assets.list", { task_id: taskId, dsl: dsl || void 0, type: type || void 0, limit, offset: index * limit });
        return { items: listOf(result?.assets, "assets", "items"), total: Number(result?.assets?.total ?? NaN), extra: result?.counts };
      }
    });
    const filters = el("div", { class: "ax-toolbar-end" });
    bar.append(filters);
    const renderFilters = () => {
      const known = Object.entries(counts).filter(([, n]) => typeof n === "number" && n > 0);
      if (filters.contains(document.activeElement)) return;
      filters.replaceChildren(
        select([{ value: "", label: "全部类型" }, ...known.map(([key, n]) => ({ value: key, label: `${ASSET_TYPE[key] ?? key} ${formatCount(n)}` }))], type, (v) => {
          type = v;
          restart();
        }, { label: "资产类型" }),
        searchInput(dsl, (v) => {
          dsl = v;
          restart();
        }, { label: "搜索资产" })
      );
    };
    const region = createRegion(body, {
      load: () => pager.load(),
      render({ items, hasMore, first }, target) {
        counts = first ?? counts;
        renderFilters();
        if (items.length === 0) {
          target.append(emptyState(type || dsl ? "没有匹配的资产" : "还没有资产"));
          return;
        }
        target.append(el("div", { class: "ax-rows" }, items.map((asset) => el("button", { type: "button", class: "ax-row", onClick: () => openAsset(ctx, taskId, asset) }, [
          el("span", { class: "ax-row-main" }, [
            el("span", { class: "ax-row-title" }, [asset.method && el("code", { class: "ax-method", text: asset.method }), assetValue(asset)]),
            subline([asset.task_source_summary || asset.task_source])
          ]),
          badge(ASSET_TYPE[asset.type] ?? asset.type ?? "资产")
        ]))));
        if (hasMore) target.append(moreButton(() => {
          pager.more();
          void region.refresh();
        }));
      },
      onStale: ctx.onStale
    });
    const restart = () => {
      pager.reset();
      void region.reload();
    };
    renderFilters();
    void region.reload();
    return region;
  }
  void graph.reload();
  show(VIEWS2.some((v) => v.id === state.assetView) ? state.assetView : "list");
  return {
    refresh({ full } = {}) {
      if (!full) return;
      void graph.refresh();
      void view.refresh();
    },
    dispose() {
      graph.dispose();
      view?.dispose();
    }
  };
}
function coverageBar(cov) {
  const { enabled, pct, rounded, tested, total } = normalizeCoverage(cov);
  if (!enabled) return el("div", { class: "ax-meter-row ax-muted", text: "这个任务没有开启覆盖统计" });
  if (pct === null) return el("div", { class: "ax-meter-row ax-muted", text: "还没有覆盖数据" });
  return el("div", { class: "ax-meter-row" }, [
    el("strong", { text: `已覆盖 ${rounded}%` }),
    el("div", { class: "ax-meter", role: "meter", "aria-label": "资产覆盖率", "aria-valuenow": rounded, "aria-valuemin": 0, "aria-valuemax": 100 }, [el("span", { style: `width:${pct}%` })]),
    Number.isFinite(tested) && Number.isFinite(total) ? el("span", { class: "ax-muted", text: `${tested} / ${total} 个资产` }) : null
  ]);
}
function assetId(asset) {
  const id = Number(asset.asset_id ?? NaN);
  if (id > 0) return id;
  const match = String(asset.key ?? "").match(/^a:(\d+)$/);
  if (match) return Number(match[1]);
  return Number(asset.id) > 0 ? Number(asset.id) : 0;
}
function openAsset(ctx, taskId, asset) {
  const id = assetId(asset);
  ctx.drawer.open(String(asset.label || assetValue(asset)), (host) => {
    const fields = recordFields(asset, { skip: ["type", "id"] });
    const refs = el("div");
    host.append(badge(ASSET_TYPE[asset.type] ?? asset.type ?? "资产"), fields ?? "", refs, rawData(asset));
    if (!id) return;
    const region = createRegion(refs, {
      load: async () => (await ctx.api.callMCP("xsec.artex.tasks.coverage-graph", { task_id: taskId, asset_id: id }))?.asset_refs ?? {},
      render(data, target) {
        const findings = listOf(data.findings, "findings", "items").map(normalizeFinding);
        const tests = [...listOf(data.intents, "intents", "items"), ...listOf(data.facts, "facts", "items")];
        if (findings.length > 0) target.append(section("相关发现", findingList(ctx, findings, { contextTaskId: taskId })));
        if (tests.length > 0) target.append(section("测过什么", el("ul", { class: "ax-plain" }, tests.map((t) => el("li", { class: "ax-inline" }, [el("span", { text: entryText(t) }), t.state && statusBadge(lookup(NODE_STATE, t.state))])))));
        if (findings.length + tests.length === 0) target.append(el("p", { class: "ax-muted", text: "还没有针对这个资产的测试" }));
      }
    });
    void region.reload();
  });
}

// frontend-src/create-task.js
function openCreateTask(ctx, onCreated) {
  const draft = ctx.state.draft;
  ctx.drawer.open("下发 ARTEX 任务", (host) => {
    const goal = field(draft, "goal", { label: "测试目标", rows: 2, placeholder: "例如：核查登录鉴权、越权访问和未授权接口" });
    const scope = field(draft, "description", { label: "授权范围", rows: 6, placeholder: "可以测试的域名、IP 和测试账号；禁止的操作和不能碰的系统" });
    const name = field(draft, "name", { label: "任务名称", optional: true, placeholder: "留空时使用测试目标" });
    const error = el("div", { class: "ax-form-error", role: "alert" });
    const submit = button("下发任务", () => withBusy(submit, send), { variant: "primary" });
    async function send() {
      const missing = [goal, scope].filter((f) => !f.validate());
      if (missing.length > 0) return missing[0].focus();
      error.textContent = "";
      try {
        const result = await ctx.api.callMCP("xsec.artex.tasks.create", {
          name: draft.name?.trim() || draft.goal.trim().slice(0, 60),
          goal: draft.goal.trim(),
          description: draft.description.trim(),
          coverage_enabled: true
        });
        ctx.state.draft = {};
        ctx.persist();
        ctx.drawer.close();
        ctx.toast("任务已下发，并关联到本项目");
        await onCreated(result?.task?.id);
      } catch (err) {
        error.textContent = errorLine(err);
      }
    }
    host.append(goal.node, scope.node, name.node, error, el("div", { class: "ax-form-actions" }, [button("取消", ctx.drawer.close), submit]));
    host.addEventListener("input", ctx.persist);
  });
}
function field(draft, key, { label, rows = 0, placeholder, optional = false }) {
  const id = `ax-task-${key}`;
  const problem = el("div", { class: "ax-field-error", id: `${id}-error` });
  const input = el(rows ? "textarea" : "input", {
    id,
    class: rows ? "ax-textarea" : "ax-input",
    rows: rows || void 0,
    placeholder,
    value: draft[key] || "",
    "aria-required": optional ? void 0 : "true",
    "aria-describedby": `${id}-error`,
    onInput: () => {
      draft[key] = input.value;
      if (input.value.trim()) setProblem("");
    }
  });
  function setProblem(text) {
    problem.textContent = text;
    if (text) input.setAttribute("aria-invalid", "true");
    else input.removeAttribute("aria-invalid");
  }
  return {
    node: el("div", { class: "ax-field" }, [el("label", { for: id }, [label, optional && el("span", { class: "ax-muted", text: "（可选）" })]), input, problem]),
    focus: () => input.focus(),
    validate() {
      const ok = Boolean(draft[key]?.trim());
      setProblem(ok ? "" : `请填写${label}`);
      return ok;
    }
  };
}

// frontend-src/task-findings.js
function mountTaskFindings(ctx, host) {
  const taskId = ctx.task().id;
  let retests = /* @__PURE__ */ new Map();
  let retestError = null;
  let latest = null;
  const body = el("div", { class: "ax-scroll" });
  host.append(body);
  const viewCtx = { ...ctx, onRetestStarted: () => void loadRetests() };
  const pager = createPager({
    pageSize: 50,
    async fetchPage(index, limit) {
      const result = await ctx.api.callMCP("xsec.artex.findings.list", { task_id: taskId, view: "flat", page: index + 1, limit });
      return { items: listOf(result, "items"), total: Number(result?.total ?? NaN) };
    }
  });
  const region = createRegion(body, { load: () => pager.load(), render: (data) => {
    latest = data;
    paint();
  }, onStale: ctx.onStale });
  function paint() {
    if (!latest) return;
    const findings = latest.items.map(normalizeFinding);
    if (findings.length === 0) {
      body.replaceChildren(emptyState(ctx.task().phase === "running" ? "还没有发现" : "没有发现问题"));
      return;
    }
    const top = body.scrollTop;
    body.replaceChildren(
      findingList(viewCtx, findings, { retests, contextTaskId: taskId }),
      latest.hasMore ? moreButton(() => {
        pager.more();
        void region.refresh();
      }) : "",
      retestError ? el("div", { class: "ax-note" }, [`没有取到复测状态。${errorLine(retestError)}`, button("重试", () => void loadRetests(), { variant: "ghost" })]) : ""
    );
    body.scrollTop = top;
  }
  async function loadRetests() {
    try {
      const result = await ctx.api.callMCP("xsec.artex.retests.list", { task_id: taskId });
      retests = new Map(listOf(result, "items").map((item) => [String(item.finding_id), listOf(item.retests, "retests")]));
      retestError = null;
    } catch (err) {
      retestError = err;
    }
    paint();
  }
  const retesting = () => [...retests.values()].some((items) => {
    const outcome = items.length > 0 && retestOutcome(latestRetest(items));
    return outcome === RETEST_STATUS.running || outcome === RETEST_STATUS.queued;
  });
  void region.reload();
  void loadRetests();
  return {
    refresh({ full } = {}) {
      void region.refresh();
      if (full || retesting()) void loadRetests();
    },
    dispose: region.dispose
  };
}

// frontend-src/task-progress.js
var VIEWS3 = [{ id: "feed", label: "动态" }, { id: "graph", label: "探索链路" }, { id: "approvals", label: "审批记录" }];
var FEED_PAGE = 30;
var FEED_TYPES = ["goal", "intent", "fact", "finding", "hint"];
function mountProgress(ctx, host) {
  const taskId = ctx.task().id;
  const { state } = ctx;
  let view = null;
  const summary = el("div", { class: "ax-summary" });
  const bar = el("div", { class: "ax-toolbar" });
  const body = el("div", { class: "ax-scroll" });
  host.append(summary, bar, body);
  const overview = createRegion(summary, {
    rows: 1,
    load: () => ctx.api.callMCP("xsec.artex.tasks.overview", { task_id: taskId }),
    render: renderSummary,
    onStale: ctx.onStale
  });
  function showView(id) {
    state.progressView = id;
    ctx.persist();
    view?.dispose();
    const viewTabs = tabs(VIEWS3, id, showView, { label: "进展内容", className: "ax-seg" });
    clear(body);
    bar.replaceChildren(viewTabs);
    view = { feed: mountFeed, graph: mountGraph, approvals: mountApprovals }[id](ctx, body, bar, taskId);
  }
  void overview.reload();
  showView(VIEWS3.some((v) => v.id === state.progressView) ? state.progressView : "feed");
  return {
    refresh({ full } = {}) {
      if (full) void overview.refresh();
      view?.refresh(full);
    },
    dispose() {
      overview.dispose();
      view?.dispose();
    }
  };
}
function renderSummary(data, host) {
  const stats = data?.stats ?? {};
  const usage = tokenSum(data?.tokens?.total ?? data?.task?.tokens);
  const facts = [
    ["资产", formatCount(stats.assets)],
    ["测试方向", formatCount(stats.intents)],
    ["用量", usage === null ? "" : `${formatCount(usage)} Token`]
  ].filter(([, value]) => value !== "");
  const models = listOf(data?.tokens_by_model, "models").map((m) => `${m.model || m.name || "模型"} ${formatCount(tokenSum(m))}`).join("；");
  host.append(disclosure(
    el("span", { class: "ax-facts" }, [el("strong", { text: "任务说明" }), facts.map(([label, value]) => el("span", {}, [`${label} `, el("b", { text: value })]))]),
    [pairs([
      ["授权范围", data?.task?.description && el("div", { class: "ax-prewrap", text: data.task.description })],
      ["目标", entryList(data?.goals, "goals")],
      ["约束", entryList(data?.constraints, "constraints")],
      ["测试范围", entryList(data?.scope, "scope")],
      ["资产规则", rules(data?.intercept_rules)],
      ["按模型用量", models]
    ]) ?? el("span", { class: "ax-muted", text: "任务没有填写说明" })]
  ));
}
function rules(value) {
  const items = listOf(value, "rules");
  if (items.length === 0) return null;
  const KIND = { deny: "禁止", block: "禁止", allow: "允许", ask: "需审批" };
  return el("ul", { class: "ax-list" }, items.map((rule) => el("li", { class: rule.enabled === false ? "ax-muted" : "" }, [
    `${KIND[rule.kind] ?? rule.kind ?? ""} ${entryText(rule)}${rule.enabled === false ? "（未启用）" : ""}`.trim()
  ])));
}
function mountFeed(ctx, host, bar, taskId) {
  let kind = "";
  let query = "";
  const pager = createPager({
    pageSize: FEED_PAGE,
    async fetchPage(index, size) {
      const result = await ctx.api.callMCP("xsec.artex.tasks.broadcast.list", {
        task_id: taskId,
        page: index + 1,
        size,
        kinds: kind ? [kind] : void 0,
        query: query || void 0,
        order: "desc"
      });
      return { items: listOf(result, "items"), total: Number(result?.total ?? NaN) };
    }
  });
  const region = createRegion(host, {
    load: () => pager.load(),
    render({ items, hasMore }, target) {
      if (items.length === 0) {
        target.append(emptyState(kind || query ? "没有匹配的动态" : "还没有动态"));
        return;
      }
      target.append(el("ol", { class: "ax-feed" }, items.map((node) => feedItem(ctx, node))));
      if (hasMore) target.append(moreButton(() => {
        pager.more();
        void region.refresh();
      }));
    },
    onStale: ctx.onStale
  });
  const restart = () => {
    pager.reset();
    void region.reload();
  };
  bar.append(
    el("span", { class: "ax-spacer" }),
    select([{ value: "", label: "全部类型" }, ...FEED_TYPES.map((t) => ({ value: t, label: NODE_TYPE[t].label }))], kind, (v) => {
      kind = v;
      restart();
    }, { label: "动态类型" }),
    searchInput(query, (v) => {
      query = v;
      restart();
    }, { label: "搜索动态" })
  );
  void region.reload();
  return region;
}
function nodeText(node) {
  return parsePayloadText(node.payload, String(node.summary || node.title || node.text || `节点 ${node.id}`));
}
function feedItem(ctx, node) {
  const type = nodeType(node);
  const time = node.ts || node.created_at;
  return el("li", {}, [el("button", { type: "button", class: `ax-feed-item is-${type.key}`, onClick: () => openNode(ctx, node) }, [
    el("span", { class: "ax-feed-icon" }, [icon(type.icon, 15)]),
    el("span", { class: "ax-row-main" }, [
      el("span", { class: "ax-feed-text", text: nodeText(node) }),
      subline([type.label, time && el("span", { title: formatTime(time), text: relativeTime(time) })])
    ]),
    node.state && node.state !== "open" ? statusBadge(lookup(NODE_STATE, node.state)) : null
  ])]);
}
function openNode(ctx, node) {
  const type = nodeType(node);
  ctx.drawer.open(`${type.label} #${node.id}`, (host) => {
    host.append(
      el("p", { class: "ax-lead", text: nodeText(node) }),
      pairs([["状态", node.state && statusBadge(lookup(NODE_STATE, node.state))], ["时间", formatTime(node.ts || node.created_at)]]) ?? "",
      rawData(node)
    );
  });
}
function mountGraph(ctx, host, bar, taskId) {
  const region = createRegion(host, {
    load: () => ctx.api.callMCP("xsec.artex.tasks.exploration-graph", { task_id: taskId }),
    render(data, target) {
      const frontier = new Set(listOf(data?.frontier, "items", "frontier", "nodes").map((n) => String(n?.id ?? n)));
      const nodes = listOf(data?.graph, "nodes");
      if (nodes.length === 0) {
        target.append(emptyState("还没有探索链路"));
        return;
      }
      target.append(renderExplorationGraph({ nodes, edges: listOf(data?.graph, "edges"), frontier }, (node) => openNode(ctx, node)));
      if (frontier.size > 0) target.append(el("p", { class: "ax-muted ax-legend", text: `虚线框是还没展开的 ${frontier.size} 个方向` }));
    },
    onStale: ctx.onStale
  });
  void region.reload();
  return { refresh: (full) => full && region.refresh(), dispose: region.dispose };
}
function mountApprovals(ctx, host, bar, taskId) {
  const pager = createPager({
    pageSize: 30,
    async fetchPage(index, size) {
      const result = await ctx.api.callMCP("xsec.artex.intercept.list", { task_id: taskId, page: index + 1, size, include_pending: index === 0 });
      return { items: listOf(result?.records, "items", "records"), total: Number(result?.records?.total ?? NaN), extra: pendingOf(result, taskId) };
    }
  });
  const region = createRegion(host, {
    load: () => pager.load(),
    render({ items, hasMore, first: pending }, target) {
      const pendingIds = new Set(pending.map((p) => String(p.id)));
      const rows = [...pending, ...items.filter((r) => !pendingIds.has(String(r.id)))];
      if (rows.length === 0) {
        target.append(emptyState("没有需要审批的操作"));
        return;
      }
      target.append(el("div", { class: "ax-rows" }, rows.map((record) => approvalRow(ctx, record))));
      if (hasMore) target.append(moreButton(() => {
        pager.more();
        void region.refresh();
      }));
    },
    onStale: ctx.onStale
  });
  void region.reload();
  return region;
}
function approvalRow(ctx, record) {
  const time = record.created_at || record.ts;
  const source = DECISION_SOURCE[record.decision_source] ?? record.decision_source;
  return el("button", { type: "button", class: "ax-row", onClick: () => openApproval(ctx, record) }, [
    el("span", { class: "ax-row-main" }, [
      el("span", { class: "ax-row-title", text: record.reason || record.tool_name || `记录 ${record.id}` }),
      subline([record.tool_name && el("code", { text: record.tool_name }), source && `${source}判定`, time && el("span", { title: formatTime(time), text: relativeTime(time) })])
    ]),
    statusBadge(lookup(INTERCEPT_STATUS, record.status))
  ]);
}
function openApproval(ctx, record) {
  ctx.drawer.open(`审批记录 #${record.id}`, (host) => {
    const region = createRegion(host, {
      load: () => ctx.api.callMCP("xsec.artex.intercept.detail", {
        record_id: Number(record.id),
        conversation_id: record.conversation_id ? Number(record.conversation_id) : void 0
      }),
      render(data, target) {
        const detail = { ...record, ...data?.detail };
        const input = detail.tool_input ?? detail.input ?? detail.args;
        target.append(
          el("div", { class: "ax-inline" }, [statusBadge(lookup(INTERCEPT_STATUS, detail.status)), detail.decision_source && badge(`${DECISION_SOURCE[detail.decision_source] ?? detail.decision_source}判定`)]),
          recordFields(detail, { skip: ["status", "id"] }) ?? "",
          input ? pairs([["参数", el("pre", { class: "ax-pre", text: typeof input === "string" ? input : JSON.stringify(input, null, 2) })]]) : "",
          rawData(data)
        );
      }
    });
    void region.reload();
  });
}

// frontend-src/task-report.js
function mountReport(ctx, host) {
  const body = el("div", { class: "ax-scroll" });
  host.append(body);
  const region = createRegion(body, {
    load: async () => (await ctx.api.callMCP("xsec.artex.tasks.report-bundle", { task_id: ctx.task().id, include_evidence: false }))?.artex_report_md ?? "",
    render(report, target) {
      if (!report.trim()) {
        target.append(emptyState("还没有报告", { detail: ctx.task().phase === "running" ? "测试结束后，ARTEX 写的报告会显示在这里" : "" }));
        return;
      }
      target.append(el("article", { class: "ax-report" }, [el("div", { class: "ax-inline" }, [badge("ARTEX 原始报告"), badge("未经核验", "warn")]), renderMarkdown(report)]));
    },
    onStale: ctx.onStale
  });
  void region.reload();
  return { refresh: ({ full } = {}) => full && region.refresh(), dispose: region.dispose };
}

// frontend-src/tasks-view.js
var TABS = [
  { id: "progress", label: "进展", mount: mountProgress },
  { id: "findings", label: "发现", mount: mountTaskFindings },
  { id: "sessions", label: "会话", mount: mountSessions },
  { id: "assets", label: "资产", mount: mountAssets },
  { id: "report", label: "报告", mount: mountReport }
];
var SEARCH_FROM = 8;
function mountTasks(ctx, host) {
  const { state } = ctx;
  let tasks = [];
  let query = "";
  let page = null;
  const listHead = el("div", { class: "ax-list-head" });
  const listBody = el("div", { class: "ax-scroll" });
  const detail = el("div", { class: "ax-detail" });
  const split = el("div", { class: "ax-split" }, [el("aside", { class: "ax-side" }, [listHead, listBody]), detail]);
  host.append(split);
  const region = createRegion(listBody, {
    load: () => ctx.api.callMCP("xsec.artex.tasks.list", { include_archives: false, include_meta: false }),
    render: (result) => {
      tasks = parseTaskList(result);
      if (!state.scope) state.scope = tasks.some((t) => t.bound) ? "project" : "all";
      if (state.taskId && !tasks.some((t) => t.id === state.taskId)) state.taskId = "";
      renderList();
      syncDetail();
    },
    onStale: ctx.onStale
  });
  const visible = () => tasks.filter((t) => state.scope === "all" || t.bound).filter((t) => !query || `${t.id} ${t.name} ${t.goal}`.toLowerCase().includes(query.toLowerCase()));
  function renderList() {
    const bound = tasks.filter((t) => t.bound).length;
    listHead.replaceChildren(
      tabs([{ id: "project", label: "本项目", count: bound }, { id: "all", label: "全部", count: tasks.length }], state.scope, (scope) => {
        state.scope = scope;
        ctx.persist();
        renderList();
      }, { label: "任务范围", className: "ax-seg" }),
      button("下发任务", create, { variant: "primary", iconName: "plus" })
    );
    if (tasks.length >= SEARCH_FROM) {
      listHead.append(searchInput(query, (value) => {
        query = value;
        renderList();
      }, { label: "搜索任务" }));
    }
    clear(listBody);
    const items = visible();
    if (items.length > 0) listBody.append(...items.map(taskRow));
    else if (query) listBody.append(emptyState("没有匹配的任务"));
    else if (tasks.length === 0) listBody.append(emptyState("还没有 ARTEX 任务"));
    else listBody.append(emptyState("本项目还没有 ARTEX 任务", { detail: "可以从“全部”里选一个关联进来" }));
    split.classList.toggle("has-task", Boolean(state.taskId));
  }
  function taskRow(task) {
    return el("button", {
      type: "button",
      class: "ax-row",
      "data-id": task.id,
      "aria-current": task.id === state.taskId ? "true" : void 0,
      onClick: () => select2(task.id)
    }, [
      el("span", { class: "ax-row-main" }, [
        el("span", { class: "ax-row-title", text: task.name }),
        subline([
          `#${task.id}`,
          task.createdAt && el("span", { title: formatTime(task.createdAt), text: relativeTime(task.createdAt) }),
          state.scope === "all" && task.bound && "本项目"
        ])
      ]),
      el("span", { class: "ax-row-end" }, [statusBadge(task.status), severityDots2(task.findings)])
    ]);
  }
  function select2(taskId) {
    state.taskId = taskId;
    state.tab = "progress";
    ctx.persist();
    renderList();
    syncDetail();
  }
  function create() {
    openCreateTask(ctx, async (taskId) => {
      state.scope = "project";
      if (taskId) state.taskId = String(taskId);
      state.tab = "progress";
      ctx.persist();
      await region.refresh();
    });
  }
  function syncDetail() {
    const task = tasks.find((t) => t.id === state.taskId);
    if (!task) {
      page?.dispose();
      page = null;
      detail.replaceChildren(tasks.length > 0 ? emptyState("选择一个任务查看进展") : "");
      return;
    }
    if (page?.taskId === task.id) {
      page.update(task);
      return;
    }
    page?.dispose();
    page = mountTaskPage(ctx, detail, task, {
      onBack: () => select2(""),
      onBindingChanged: () => region.refresh()
    });
  }
  void region.reload();
  return {
    async refresh(options) {
      await region.refresh();
      page?.refresh(options);
    },
    dispose() {
      region.dispose();
      page?.dispose();
    }
  };
}
function severityDots2(counts) {
  if (counts.length === 0) return null;
  const text = counts.map((c) => `${lookup(SEVERITY, c.key).label} ${c.count}`).join("，");
  return el("span", { class: "ax-sev-dots", title: text, "aria-label": text }, counts.map((c) => el("span", { class: `is-${lookup(SEVERITY, c.key).tone}` }, [String(c.count)])));
}
function mountTaskPage(ctx, host, initial, { onBack, onBindingChanged }) {
  const { state } = ctx;
  let task = initial;
  let pending = 0;
  let tab = null;
  let headSignature = "";
  const head = el("div", { class: "ax-task-head" });
  const step = el("div");
  const tabBar = el("div");
  const body = el("div", { class: "ax-tab-body" });
  host.replaceChildren(head, step, tabBar, body);
  const taskCtx = {
    ...ctx,
    task: () => task,
    showTab
  };
  function renderHead() {
    const signature = JSON.stringify([task, pending, state.tab]);
    if (signature === headSignature) return;
    headSignature = signature;
    const bind = button(task.bound ? "取消关联" : "关联到本项目", () => withBusy(bind, async () => {
      try {
        await ctx.api.callMCP("xsec.artex.project-tasks.bind", { task_id: task.id, action: task.bound ? "unbind" : "bind" });
        await onBindingChanged();
      } catch (err) {
        ctx.fail(err);
      }
    }), { variant: task.bound ? "ghost" : "" });
    head.replaceChildren(
      el("div", { class: "ax-task-title" }, [
        iconButton("back", "返回任务列表", onBack, { class: "ax-iconbtn ax-only-narrow" }),
        el("h2", { text: task.name, title: task.name }),
        statusBadge(task.status),
        bind
      ]),
      task.goal && task.goal !== task.name ? el("p", { class: "ax-task-goal", text: task.goal, title: task.goal }) : ""
    );
    renderStep();
    tabBar.replaceChildren(tabs(TABS.map((t) => ({ ...t, count: t.id === "findings" ? task.findingTotal : 0 })), state.tab, showTab, { label: "任务内容" }));
  }
  function renderStep() {
    const next = nextStep(task, pending);
    if (!next) return step.replaceChildren();
    const run = {
      verify: () => ctx.askAgent(verifyTaskPrompt(task)),
      message: () => showTab("sessions"),
      approvals: () => {
        state.progressView = "approvals";
        showTab("progress", true);
      }
    }[next.action];
    step.replaceChildren(el("div", { class: `ax-step is-${next.tone}`, role: "status" }, [
      el("div", { class: "ax-step-text" }, [el("strong", { text: next.title }), next.detail && el("span", { text: next.detail })]),
      button(next.label, run, { variant: next.primary ? "primary" : "" })
    ]));
  }
  function showTab(id, force = false) {
    if (id === state.tab && tab && !force) return;
    state.tab = id;
    ctx.persist();
    renderHead();
    tab?.dispose?.();
    body.replaceChildren();
    tab = TABS.find((t) => t.id === id).mount(taskCtx, body);
  }
  async function loadPending() {
    try {
      const result = await ctx.api.callMCP("xsec.artex.intercept.list", { task_id: initial.id, page: 1, size: 1, include_pending: true });
      pending = pendingOf(result, initial.id).length;
      renderHead();
    } catch (err) {
      ctx.onStale(err);
    }
  }
  showTab(TABS.some((t) => t.id === state.tab) ? state.tab : "progress", true);
  void loadPending();
  return {
    taskId: initial.id,
    update(next) {
      task = next;
      renderHead();
    },
    refresh(options) {
      void loadPending();
      tab?.refresh?.(options);
    },
    dispose: () => tab?.dispose?.()
  };
}

// frontend-src/traffic-view.js
var METHODS = ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"];
function mountTraffic(ctx, host) {
  const filter = { host: "", method: "", query: "" };
  let hosts = [];
  const bar = el("div", { class: "ax-toolbar" });
  const body = el("div", { class: "ax-scroll" });
  host.append(el("div", { class: "ax-page" }, [bar, body]));
  const pager = createPager({
    pageSize: 50,
    async fetchPage(index, size) {
      const result = await ctx.api.callMCP("xsec.artex.traffic.list", {
        page: index,
        size,
        host: filter.host || void 0,
        method: filter.method || void 0,
        query: filter.query || void 0,
        include_hosts: index === 0
      });
      return { items: listOf(result?.traffic, "items", "exchanges"), total: Number(result?.traffic?.total ?? NaN), extra: result?.hosts };
    }
  });
  const region = createRegion(body, {
    load: () => pager.load(),
    render({ items, hasMore, first }, target) {
      hosts = listOf(first, "hosts", "items").map((h) => String(h?.host ?? h));
      renderBar();
      if (items.length === 0) {
        target.append(emptyState(filter.host || filter.method || filter.query ? "没有匹配的流量" : "ARTEX 还没有录到流量"));
        return;
      }
      target.append(el("div", { class: "ax-rows" }, items.map((item) => trafficRow(ctx, item))));
      if (hasMore) target.append(moreButton(() => {
        pager.more();
        void region.refresh();
      }));
    },
    onStale: ctx.onStale
  });
  function apply(change) {
    Object.assign(filter, change);
    pager.reset();
    void region.reload();
  }
  function renderBar() {
    if (bar.contains(document.activeElement) && document.activeElement.tagName === "INPUT") return;
    const known = filter.host && !hosts.includes(filter.host) ? [filter.host, ...hosts] : hosts;
    redraw(bar, [
      searchInput(filter.query, (query) => apply({ query }), { label: "搜索路径或关键词" }),
      select([{ value: "", label: "全部主机" }, ...known.map((h) => ({ value: h, label: h }))], filter.host, (value) => apply({ host: value }), { label: "主机" }),
      select([{ value: "", label: "全部方法" }, ...METHODS.map((m) => ({ value: m, label: m }))], filter.method, (method) => apply({ method }), { label: "请求方法" })
    ]);
  }
  renderBar();
  void region.reload();
  return region;
}
function trafficRow(ctx, item) {
  const time = item.ts || item.created_at || item.time;
  return el("button", { type: "button", class: "ax-row", onClick: () => openTraffic(ctx, { source: "proxy", exchangeId: String(item.id), title: `${item.method || "GET"} ${item.path || item.url || "/"}` }) }, [
    el("code", { class: "ax-method", text: item.method || "GET" }),
    el("span", { class: "ax-row-main" }, [
      el("span", { class: "ax-row-title is-code", text: item.path || item.url || "/" }),
      subline([item.host, time && el("span", { title: formatTime(time), text: relativeTime(time) })])
    ]),
    httpStatus(item.status ?? "无响应")
  ]);
}

// frontend-src/app.js
var VIEWS4 = [
  { id: "tasks", label: "任务", mount: mountTasks },
  { id: "findings", label: "发现", mount: mountFindings },
  { id: "conversations", label: "对话", mount: mountConversations },
  { id: "traffic", label: "流量", mount: mountTraffic }
];
var POLL_MS = 1e4;
var FULL_EVERY = 6;
function mountWorkspace(root, rpc, host) {
  const saved = host.getState?.() ?? {};
  const state = { view: "tasks", scope: "", taskId: "", tab: "progress", progressView: "feed", assetView: "list", draft: {}, ...saved };
  const conn = { info: null, error: null, offline: null, stale: null };
  let current = null;
  let disposed = false;
  let ticks = 0;
  const api = {
    ...rpc,
    async callMCP(...args) {
      try {
        const result = await rpc.callMCP(...args);
        conn.offline = null;
        renderStatus();
        return result;
      } catch (err) {
        if (explainError(err).connection) conn.offline = err;
        renderStatus();
        throw err;
      }
    }
  };
  const topbar = el("header", { class: "ax-topbar" });
  const status = el("div", { class: "ax-conn" });
  const body = el("div", { class: "ax-body" });
  const shell = el("div", { class: "ax-shell" }, [topbar, body]);
  root.append(shell);
  const ctx = {
    api,
    state,
    drawer: createDrawer(root),
    persist: () => host.setState?.({ ...state }),
    toast: (message) => showToast(root, message),
    fail: (err) => showToast(root, errorLine(err), "danger"),
    onStale: (err) => {
      if (err && explainError(err).connection) return;
      conn.stale = err;
      renderStatus();
    },
    openTask,
    async askAgent(text) {
      try {
        await api.insertComposer(text);
        showToast(root, "已写入会话输入框，发送后 Agent 开始处理");
      } catch {
        showToast(root, "没能写入会话输入框。在一个项目会话里打开 ARTEX 协同再试", "danger");
      }
    }
  };
  function openTask(taskId, tab = "progress") {
    Object.assign(state, { view: "tasks", taskId: String(taskId), tab });
    ctx.persist();
    ctx.drawer.close();
    showView();
  }
  async function connect() {
    renderTopbar();
    try {
      conn.info = await api.callMCP("xsec.artex.diagnostics");
      conn.error = null;
      conn.stale = null;
    } catch (err) {
      conn.info = null;
      conn.error = err;
    }
    if (disposed) return;
    renderTopbar();
    showView();
  }
  function showView() {
    current?.dispose?.();
    current = null;
    conn.stale = null;
    clear(body);
    if (conn.error) {
      body.append(el("div", { class: "ax-blocked" }, [errorState(conn.error, () => void connect())]));
      return;
    }
    renderTopbar();
    current = (VIEWS4.find((view) => view.id === state.view) ?? VIEWS4[0]).mount(ctx, body);
  }
  function renderTopbar() {
    renderStatus();
    topbar.replaceChildren(
      tabs(VIEWS4, state.view, (id) => {
        if (id === "tasks" && state.view === "tasks") state.taskId = "";
        state.view = id;
        ctx.persist();
        showView();
      }, { label: "ARTEX 协同", className: "ax-nav" }),
      status,
      iconButton("refresh", "刷新", () => void refreshAll())
    );
  }
  function renderStatus() {
    const problem = conn.error ?? conn.offline ?? conn.stale;
    const label = problem ? explainError(problem).title : conn.info ? "已连接" : "正在连接";
    const tone = problem ? "is-danger" : conn.info ? "is-ok" : "";
    status.title = conn.info ? [conn.info.base_url, conn.info.health?.version && `版本 ${conn.info.health.version}`].filter(Boolean).join(" · ") : label;
    if (status.textContent !== label) status.replaceChildren(el("span", { class: `ax-dot ${tone}` }), el("span", { class: "ax-conn-label", text: label }));
  }
  async function refreshAll() {
    if (conn.error) return connect();
    conn.stale = null;
    renderStatus();
    current?.refresh?.({ full: true });
  }
  async function tick() {
    if (disposed || document.hidden) return;
    ticks += 1;
    if (conn.error) {
      try {
        await api.callMCP("xsec.artex.diagnostics");
      } catch {
        return;
      }
      if (!disposed) await connect();
      return;
    }
    const full = ticks % FULL_EVERY === 0;
    if (full) conn.stale = null;
    current?.refresh?.({ full });
  }
  const timer = setInterval(() => void tick(), POLL_MS);
  void connect();
  return {
    dispose() {
      disposed = true;
      clearInterval(timer);
      current?.dispose?.();
      ctx.drawer.close();
    }
  };
}

// frontend-src/rpc.js
var CONFIG_KEYS = {
  baseUrl: "artex.base_url",
  allowRemote: "artex.allow_remote_endpoint",
  timeoutSeconds: "artex.request_timeout_seconds"
};
var CREDENTIAL_SLOT = "artex-admin-password";
function createHostAPI(host) {
  async function callHost(method, params = {}) {
    console.debug("artex.rpc.request", { method });
    try {
      return await host.request(method, params);
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      console.error("artex.rpc.failed", { method, message });
      throw err;
    }
  }
  async function callMCP(method, params = {}) {
    const raw = await callHost(method, params);
    return unwrapMCPResult(raw, method);
  }
  return {
    callHost,
    callMCP,
    insertComposer: (text) => callHost("host.workspace.composer.insert", { kind: "text", text }),
    getConfig: (key) => callHost("host.config.get", { key }),
    setConfig: (key, value) => callHost("host.config.set", { key, value }),
    getSecretStatus: (slots) => callHost("host.secrets.status", { slots }),
    setSecret: (slot, value) => callHost("host.secrets.set", { slot, value }),
    deleteSecret: (slot) => callHost("host.secrets.delete", { slot })
  };
}
function unwrapMCPResult(raw, method) {
  if (!raw || typeof raw !== "object") {
    return raw;
  }
  if (raw.isError) {
    const msg = extractTextContent(raw.content) || `${method} 返回错误`;
    throw new Error(msg);
  }
  if (Array.isArray(raw.content)) {
    const text = extractTextContent(raw.content);
    if (!text) return {};
    try {
      return JSON.parse(text);
    } catch {
      return { text };
    }
  }
  return raw;
}
function extractTextContent(content) {
  if (!Array.isArray(content)) return "";
  return content.filter((item) => item && typeof item.text === "string").map((item) => item.text).join("\n").trim();
}

// frontend-src/settings-view.js
var DEFAULT_BASE_URL = "http://127.0.0.1:8787";
var DEFAULT_TIMEOUT = 30;
var TIMEOUT_RANGE = [5, 120];
function mountSettingsView(root, api) {
  const page = el("div", { class: "ax-settings" });
  root.append(page);
  async function load() {
    page.replaceChildren(el("h1", { text: "ARTEX 协同" }), el("div", { class: "ax-skeleton", role: "status", "aria-label": "正在加载" }, [el("div"), el("div"), el("div")]));
    try {
      const keys = Object.values(CONFIG_KEYS);
      const [secrets, ...values] = await Promise.all([api.getSecretStatus([CREDENTIAL_SLOT]), ...keys.map((key) => api.getConfig(key))]);
      render(Object.fromEntries(keys.map((key, index) => [key, values[index]?.found ? values[index].value : void 0])), Boolean(secrets?.slots?.find((s) => s.slot === CREDENTIAL_SLOT)?.configured));
    } catch (err) {
      page.replaceChildren(el("h1", { text: "ARTEX 协同" }), errorState(err, () => void load()));
    }
  }
  function render(saved, configured) {
    const error = el("div", { class: "ax-form-error", role: "alert" });
    const url = el("input", { id: "ax-url", class: "ax-input", value: saved[CONFIG_KEYS.baseUrl] || DEFAULT_BASE_URL, placeholder: DEFAULT_BASE_URL, spellcheck: "false" });
    const remote = el("input", { id: "ax-remote", type: "checkbox", class: "ax-switch", role: "switch", checked: saved[CONFIG_KEYS.allowRemote] === true });
    const timeout = el("input", { id: "ax-timeout", class: "ax-input is-short", type: "number", min: TIMEOUT_RANGE[0], max: TIMEOUT_RANGE[1], value: String(saved[CONFIG_KEYS.timeoutSeconds] || DEFAULT_TIMEOUT) });
    const secret = el("input", { id: "ax-secret", class: "ax-input", type: "password", autocomplete: "off", placeholder: configured ? "已配置，留空保持不变" : "管理员密码，或已签发的 JWT" });
    const secretState = badge(configured ? "已配置" : "未配置", configured ? "ok" : "warn");
    const save = button("保存", () => withBusy(save, submit), { variant: "primary" });
    const remove = button("清除凭据", () => withBusy(remove, async () => {
      try {
        await api.deleteSecret(CREDENTIAL_SLOT);
        await load();
        showToast(root, "凭据已清除");
      } catch (err) {
        error.textContent = errorLine(err);
      }
    }), { variant: "danger-quiet" });
    async function submit() {
      const problem = validate();
      error.textContent = problem;
      if (problem) return;
      try {
        if (secret.value.trim()) await api.setSecret(CREDENTIAL_SLOT, secret.value.trim());
        secret.value = "";
        await api.setConfig(CONFIG_KEYS.baseUrl, url.value.trim());
        await api.setConfig(CONFIG_KEYS.allowRemote, remote.checked);
        await api.setConfig(CONFIG_KEYS.timeoutSeconds, Number(timeout.value));
        await load();
        showToast(root, "已保存");
      } catch (err) {
        error.textContent = errorLine(err);
      }
    }
    function validate() {
      const address = parseURL(url.value.trim());
      if (!address) return "服务地址要以 http:// 或 https:// 开头";
      if (!remote.checked && !isLoopback(address.hostname)) return "这个地址不在本机。要连接它，请先打开“允许连接其他机器”";
      const seconds = Number(timeout.value);
      if (!Number.isInteger(seconds) || seconds < TIMEOUT_RANGE[0] || seconds > TIMEOUT_RANGE[1]) return `请求超时要在 ${TIMEOUT_RANGE.join("–")} 秒之间`;
      if (!secret.value.trim() && !configured) return "请填写凭据";
      return "";
    }
    page.replaceChildren(
      el("h1", { text: "ARTEX 协同" }),
      el("section", { class: "ax-card" }, [
        el("h2", { text: "连接" }),
        row("ax-url", "服务地址", url),
        row("ax-remote", "允许连接其他机器", remote, "关闭时只能连接本机的 ARTEX"),
        row("ax-timeout", `请求超时（${TIMEOUT_RANGE.join("–")} 秒）`, timeout)
      ]),
      el("section", { class: "ax-card" }, [
        el("h2", {}, ["登录 ARTEX", secretState]),
        row("ax-secret", "凭据", secret, "存进系统密钥库，不会再显示出来")
      ]),
      error,
      el("div", { class: "ax-form-actions" }, [configured ? remove : null, el("span", { class: "ax-spacer" }), save])
    );
  }
  void load();
  return { dispose() {
  } };
}
function row(id, label, control, hint = "") {
  if (hint) control.setAttribute("aria-describedby", `${id}-hint`);
  return el("div", { class: "ax-pref" }, [
    el("div", {}, [el("label", { for: id, text: label }), hint && el("div", { class: "ax-muted", id: `${id}-hint`, text: hint })]),
    control
  ]);
}
function parseURL(value) {
  try {
    const url = new URL(value);
    return ["http:", "https:"].includes(url.protocol) && url.hostname ? url : null;
  } catch {
    return null;
  }
}
function isLoopback(hostname) {
  const host = hostname.toLowerCase().replace(/^\[|\]$/g, "");
  return host === "localhost" || host === "::1" || /^127(\.\d{1,3}){3}$/.test(host);
}

// frontend-src/theme.js
var themeStyles = `
:root {
  --d-canvas: #f7f7f8; --d-surface: #ffffff; --d-subtle: #f0f0f2; --d-hover: #eaeaed;
  --d-text: #18181b; --d-muted: #62626b; --d-border: #dcdce1; --d-accent: #0169cc;
  --d-danger: #b42318; --d-success: #187344; --d-warning: #8a5700;
}
@media (prefers-color-scheme: dark) {
  :root {
    --d-canvas: #111113; --d-surface: #19191c; --d-subtle: #232327; --d-hover: #2d2d33;
    --d-text: #f4f4f5; --d-muted: #a1a1aa; --d-border: #35353c; --d-accent: #3b9eff;
    --d-danger: #ff938a; --d-success: #7ad6a0; --d-warning: #e9bd70;
  }
}
:root {
  --ui-canvas: var(--xsec-window-background, var(--d-canvas));
  --ui-surface: var(--xsec-content-surface, var(--d-surface));
  --ui-subtle: var(--xsec-bg-subtle, var(--d-subtle));
  --ui-hover: var(--xsec-bg-hover, var(--d-hover));
  --ui-text: var(--xsec-text-primary, var(--d-text));
  --ui-muted: var(--xsec-text-secondary, var(--d-muted));
  --ui-border: var(--xsec-border-default, var(--d-border));
  --ui-hairline: var(--xsec-border-subtle, var(--d-border));
  --ui-accent: var(--xsec-accent, var(--d-accent));
  --ui-accent-fill: var(--xsec-text-accent, var(--d-accent));
  --ui-on-accent: var(--xsec-on-accent, #ffffff);
  --ui-focus: var(--xsec-focus, var(--ui-accent));
  --ui-danger: var(--xsec-status-error, var(--d-danger));
  --ui-success: var(--xsec-status-success, var(--d-success));
  --ui-warning: var(--xsec-status-warning, var(--d-warning));
  --ui-radius: var(--xsec-radius-md, 8px);
  --ui-radius-panel: var(--xsec-radius-lg, 12px);
  --ui-font-size: calc(var(--xsec-font-size-base, 14px) * var(--xsec-font-scale, 1));
  --ui-font-xs: calc(var(--ui-font-size) * 11 / 14);
  --ui-font-sm: calc(var(--ui-font-size) * 12 / 14);
  --ui-font-code: calc(var(--ui-font-size) * 13 / 14);
  --ui-font: -apple-system, BlinkMacSystemFont, "Segoe UI", "PingFang SC", "Microsoft YaHei", "Noto Sans CJK SC", system-ui, sans-serif;
  --ui-mono: ui-monospace, "SF Mono", "Cascadia Mono", Consolas, "Liberation Mono", monospace;
  --ui-ease: cubic-bezier(.2, 0, 0, 1);
  --ui-motion: var(--xsec-motion-state, 120ms);
  --ui-motion-panel: var(--xsec-motion-panel, 200ms);
  --ui-accent-soft: var(--ui-hover);
  --ui-accent-hover: var(--ui-accent-fill);
  --ui-danger-soft: var(--ui-subtle);
  --ui-success-soft: var(--ui-subtle);
  --ui-warning-soft: var(--ui-subtle);
  --ui-scrollbar: var(--ui-border);
  background: var(--ui-surface);
  color: var(--ui-text);
  font-family: var(--ui-font);
  font-size: var(--ui-font-size);
  line-height: 1.45;
  -webkit-font-smoothing: antialiased;
}
@supports (color: color-mix(in srgb, red 50%, blue)) {
  :root {
    --ui-accent-soft: color-mix(in srgb, var(--ui-accent) 14%, transparent);
    --ui-accent-hover: color-mix(in srgb, var(--ui-accent-fill) 88%, var(--ui-text));
    --ui-danger-soft: color-mix(in srgb, var(--ui-danger) 14%, transparent);
    --ui-success-soft: color-mix(in srgb, var(--ui-success) 14%, transparent);
    --ui-warning-soft: color-mix(in srgb, var(--ui-warning) 16%, transparent);
    --ui-scrollbar: color-mix(in srgb, var(--ui-muted) 40%, transparent);
  }
}
*, *::before, *::after { box-sizing: border-box; }
html, body, [data-xsec-plugin-root] { min-width: 0; min-height: 100%; margin: 0; }
button, textarea, input, select { font: inherit; color: inherit; }
:focus-visible { outline: 2px solid var(--ui-focus); outline-offset: 1px; }
* { scrollbar-width: thin; scrollbar-color: var(--ui-scrollbar) transparent; }
@media (prefers-reduced-motion: reduce) {
  :root { --ui-motion: 0ms; --ui-motion-panel: 0ms; }
  *, *::before, *::after { animation-duration: 0ms !important; animation-iteration-count: 1 !important; }
}
`;

// frontend-src/styles-extra.js
var extraStyles = `
.ax-chips { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; padding: 2px 12px 6px; }
.ax-chip { display: inline-flex; align-items: center; gap: 4px; max-width: 100%; padding: 2px 4px 2px 9px; border: 1px solid var(--ui-border); border-radius: 999px; background: var(--ui-subtle); color: var(--ui-text); font-size: var(--ui-font-sm); }
.ax-chip-text { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; max-width: 320px; }
.ax-chip-x { display: inline-flex; align-items: center; justify-content: center; width: 18px; height: 18px; padding: 0; border: 0; border-radius: 50%; background: transparent; color: var(--ui-muted); cursor: pointer; }
.ax-chip-x:hover { background: var(--ui-hover); color: var(--ui-text); }

.ax-tree-row { display: flex; align-items: center; gap: 4px; }
.ax-tree-row > .ax-row { flex: 1; min-width: 0; }
.ax-tree-toggle { display: inline-flex; align-items: center; justify-content: center; flex: 0 0 auto; width: 26px; height: 26px; padding: 0; border: 0; border-radius: var(--ui-radius); background: transparent; color: var(--ui-muted); cursor: pointer; }
.ax-tree-toggle:hover { background: var(--ui-subtle); color: var(--ui-text); }
.ax-tree-toggle.is-open .ax-icon { transform: rotate(90deg); }
.ax-tree-spacer { flex: 0 0 26px; }

.ax-row-title.is-clamp2 { display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; white-space: normal; overflow: hidden; }
.ax-chat-head { display: flex; align-items: center; gap: 8px; padding: 8px 12px; border-bottom: 1px solid var(--ui-hairline); min-height: 46px; }
.ax-chat-head h2 { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.ax-chat-head .ax-select { width: auto; max-width: 180px; }
.ax-session-pick { display: flex; flex-direction: column; gap: 10px; }
.ax-session-bar { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; padding: 10px 12px 6px; border-bottom: 1px solid var(--ui-hairline); }
.ax-session-current { display: flex; align-items: center; gap: 6px; min-width: 0; flex: 1 1 200px; font-size: var(--ui-font-sm); color: var(--ui-muted); }
.ax-session-current strong { color: var(--ui-text); font-weight: 500; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }

@media (min-width: 720px) {
  .ax-split.is-chat { grid-template-columns: 270px minmax(0, 1fr); }
  .ax-split.is-chat .ax-side, .ax-split.is-chat.has-task .ax-side { display: flex; border-right: 1px solid var(--ui-hairline); }
  .ax-split.is-chat .ax-detail { display: flex; }
  .ax-split.is-chat .ax-only-narrow { display: none; }
}
`;

// frontend-src/styles.js
var styles = `${themeStyles}${extraStyles}
.ax-shell { display: flex; flex-direction: column; height: 100vh; min-height: 0; background: var(--ui-surface); }
.ax-body { flex: 1; min-height: 0; display: flex; }
.ax-body > * { flex: 1; min-width: 0; }
.ax-page, .ax-detail, .ax-side, .ax-tab-body, .ax-chat { display: flex; flex-direction: column; min-width: 0; min-height: 0; }
.ax-tab-body, .ax-chat { flex: 1; }
.ax-scroll { flex: 1; min-height: 0; overflow: auto; padding: 8px 12px 16px; }
.ax-spacer { flex: 1; }
.ax-muted { color: var(--ui-muted); }
.ax-prewrap { white-space: pre-wrap; overflow-wrap: anywhere; }
.ax-icon { flex: 0 0 auto; }
.ax-shell h2, .ax-shell h3, .ax-drawer h2, .ax-drawer h3 { margin: 0; font-size: var(--ui-font-size); font-weight: 600; }

.ax-topbar { display: flex; align-items: center; gap: 4px; padding: 6px 8px 6px 12px; border-bottom: 1px solid var(--ui-hairline); }
.ax-nav { display: flex; gap: 2px; margin-right: auto; }
.ax-nav .ax-tab { height: 32px; padding: 0 11px; border-radius: var(--ui-radius); font-weight: 500; }
.ax-nav .ax-tab:hover { background: var(--ui-hover); }
.ax-nav .ax-tab[aria-selected="true"] { background: var(--ui-subtle); color: var(--ui-text); font-weight: 600; }
.ax-conn { display: flex; align-items: center; gap: 6px; padding: 0 6px; color: var(--ui-muted); font-size: var(--ui-font-sm); white-space: nowrap; }
.ax-dot { width: 7px; height: 7px; border-radius: 50%; background: var(--ui-muted); }
.ax-dot.is-ok { background: var(--ui-success); }
.ax-dot.is-danger { background: var(--ui-danger); }

.ax-tab { display: inline-flex; align-items: center; gap: 5px; border: 0; background: transparent; color: var(--ui-muted); cursor: pointer; white-space: nowrap; }
.ax-tab:hover { color: var(--ui-text); }
.ax-tab-count { color: var(--ui-muted); font-size: var(--ui-font-xs); font-weight: 400; font-variant-numeric: tabular-nums; }
.ax-tabs { display: flex; gap: 18px; padding: 0 16px; border-bottom: 1px solid var(--ui-hairline); overflow-x: auto; scrollbar-width: none; }
.ax-tabs .ax-tab { height: 38px; padding: 0; border-bottom: 2px solid transparent; }
.ax-tabs .ax-tab[aria-selected="true"] { border-bottom-color: var(--ui-accent); color: var(--ui-text); font-weight: 600; }
.ax-seg { display: inline-flex; flex: 0 0 auto; padding: 2px; border-radius: var(--ui-radius); background: var(--ui-subtle); }
.ax-seg .ax-tab { height: 28px; padding: 0 10px; border-radius: calc(var(--ui-radius) - 2px); font-size: var(--ui-font-sm); }
.ax-seg .ax-tab[aria-selected="true"] { background: var(--ui-surface); color: var(--ui-text); font-weight: 600; box-shadow: 0 0 0 1px var(--ui-border), 0 1px 2px rgba(0, 0, 0, .14); }

.ax-btn { display: inline-flex; align-items: center; justify-content: center; gap: 5px; min-height: 32px; padding: 0 12px; border: 0; border-radius: var(--ui-radius); background: var(--ui-subtle); color: var(--ui-text); cursor: pointer; font-size: var(--ui-font-sm); font-weight: 500; white-space: nowrap; }
.ax-btn:hover:not(:disabled) { background: var(--ui-hover); }
.ax-btn:disabled, .ax-iconbtn:disabled { opacity: .5; cursor: default; }
.ax-btn.is-primary, .ax-iconbtn.is-primary { background: var(--ui-accent-fill); color: var(--ui-on-accent); }
.ax-btn.is-primary:hover:not(:disabled), .ax-iconbtn.is-primary:hover:not(:disabled) { background: var(--ui-accent-hover); }
.ax-btn.is-ghost { background: transparent; color: var(--ui-muted); }
.ax-btn.is-ghost:hover:not(:disabled) { background: var(--ui-hover); color: var(--ui-text); }
.ax-btn.is-danger-quiet { color: var(--ui-danger); }
.ax-iconbtn { display: inline-flex; align-items: center; justify-content: center; flex: 0 0 auto; width: 32px; height: 32px; padding: 0; border: 0; border-radius: var(--ui-radius); background: transparent; color: var(--ui-muted); cursor: pointer; }
.ax-iconbtn:hover:not(:disabled) { background: var(--ui-hover); color: var(--ui-text); }

.ax-input, .ax-select, .ax-textarea { width: 100%; min-height: 32px; padding: 5px 10px; border: 1px solid var(--ui-border); border-radius: var(--ui-radius); background: var(--ui-surface); color: var(--ui-text); }
/* 系统下拉框在 WebKit 里不跟主题走（深色下是白底白字），所以箭头自己画。 */
.ax-select { padding-right: 28px; appearance: none; -webkit-appearance: none; background-image: linear-gradient(45deg, transparent 50%, currentColor 50%), linear-gradient(135deg, currentColor 50%, transparent 50%); background-position: right 14px center, right 10px center; background-size: 4px 4px; background-repeat: no-repeat; text-overflow: ellipsis; cursor: pointer; }
.ax-select option { background: var(--ui-surface); color: var(--ui-text); }
.ax-input::-webkit-inner-spin-button { display: none; }
.ax-textarea { display: block; padding: 7px 10px; line-height: 1.5; resize: vertical; }
.ax-input::placeholder, .ax-textarea::placeholder { color: var(--ui-muted); opacity: 1; }
.ax-input:focus-visible, .ax-select:focus-visible, .ax-textarea:focus-visible { border-color: var(--ui-focus); outline: 3px solid var(--ui-accent-soft); outline-offset: 0; }
.ax-input[aria-invalid="true"], .ax-textarea[aria-invalid="true"] { border-color: var(--ui-danger); }
.ax-search { position: relative; }
.ax-search .ax-icon { position: absolute; left: 9px; top: 50%; transform: translateY(-50%); color: var(--ui-muted); pointer-events: none; }
.ax-search .ax-input { padding-left: 30px; }

.ax-badge { display: inline-flex; align-items: center; flex: 0 0 auto; padding: 1px 7px; border-radius: 999px; background: var(--ui-subtle); color: var(--ui-muted); font-size: var(--ui-font-xs); font-weight: 500; line-height: 1.55; white-space: nowrap; }
.ax-badge.is-ok { background: var(--ui-success-soft); color: var(--ui-success); }
.ax-badge.is-warn { background: var(--ui-warning-soft); color: var(--ui-warning); }
.ax-badge.is-danger { background: var(--ui-danger-soft); color: var(--ui-danger); }
.ax-badge.is-critical { background: var(--ui-danger); color: var(--ui-surface); }
.ax-badge.is-info { background: var(--ui-accent-soft); color: var(--ui-accent); }

.ax-split { display: grid; grid-template-columns: minmax(0, 1fr); }
.ax-split .ax-detail, .ax-split.has-task .ax-side { display: none; }
.ax-split.has-task .ax-detail { display: flex; }
.ax-list-head { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 8px; padding: 10px 12px 6px; }
.ax-list-head .ax-search { flex: 1 0 100%; }
.ax-row { display: flex; align-items: center; gap: 10px; width: 100%; min-height: 44px; padding: 8px 10px; border: 0; border-radius: var(--ui-radius); background: transparent; color: var(--ui-text); text-align: left; cursor: pointer; }
.ax-row:hover { background: var(--ui-subtle); }
.ax-row[aria-current="true"] { background: var(--ui-accent-soft); }
.ax-row-main { display: flex; flex-direction: column; flex: 1; min-width: 0; gap: 1px; }
.ax-row-title { overflow: hidden; font-weight: 500; text-overflow: ellipsis; white-space: nowrap; }
.ax-row-title.is-wrap { white-space: normal; overflow-wrap: anywhere; }
.ax-row-title.is-code { font-family: var(--ui-mono); font-size: var(--ui-font-sm); font-weight: 400; }
.ax-row-sub { display: flex; flex-wrap: wrap; gap: 0 10px; min-width: 0; color: var(--ui-muted); font-size: var(--ui-font-sm); }
.ax-row-sub:empty { display: none; }
.ax-row-sub code { overflow: hidden; font-family: var(--ui-mono); text-overflow: ellipsis; white-space: nowrap; }
.ax-row-end { display: flex; flex: 0 0 auto; align-items: center; justify-content: flex-end; gap: 6px; }
.ax-side .ax-row-end { flex-direction: column; align-items: flex-end; gap: 4px; }
.ax-row-sev { display: flex; flex: 0 0 40px; }
.ax-rows .ax-row + .ax-row, .ax-group + .ax-row, .ax-row + .ax-group { box-shadow: inset 0 1px 0 var(--ui-hairline); border-radius: 0; }
.ax-rows.is-boxed { border: 1px solid var(--ui-hairline); border-radius: var(--ui-radius); overflow: hidden; }
.ax-rows.is-boxed .ax-row { border-radius: 0; }
.ax-group > summary { list-style: none; }
.ax-group > .ax-rows { margin-left: 18px; }
.ax-sev-dots { display: inline-flex; gap: 8px; font-size: var(--ui-font-xs); font-variant-numeric: tabular-nums; }
.ax-sev-dots span { display: inline-flex; align-items: center; gap: 4px; color: var(--ui-muted); }
.ax-sev-dots span::before { content: ""; width: 6px; height: 6px; border-radius: 2px; background: var(--ui-muted); }
.ax-sev-dots .is-critical::before, .ax-sev-dots .is-danger::before { background: var(--ui-danger); }
.ax-sev-dots .is-warn::before { background: var(--ui-warning); }
.ax-sev-dots .is-info::before { background: var(--ui-accent); }
.ax-more { display: flex; justify-content: center; padding: 8px; }
.ax-method { flex: 0 0 auto; min-width: 46px; margin-right: 8px; color: var(--ui-muted); font-family: var(--ui-mono); font-size: var(--ui-font-sm); font-weight: 600; }
.ax-row > .ax-method { margin-right: 0; }
.ax-http { color: var(--ui-muted); font-family: var(--ui-mono); font-size: var(--ui-font-sm); }
.ax-http.is-ok { color: var(--ui-success); }
.ax-http.is-warn { color: var(--ui-warning); }
.ax-http.is-danger { color: var(--ui-danger); }

.ax-task-head { padding: 10px 16px 0; }
.ax-task-title { display: flex; align-items: center; gap: 8px; }
.ax-task-title h2 { overflow: hidden; font-size: calc(var(--ui-font-size) * 16 / 14); text-overflow: ellipsis; white-space: nowrap; }
.ax-task-title .ax-btn { margin-left: auto; }
.ax-task-title .ax-only-narrow { margin-left: -8px; }
.ax-task-goal { display: -webkit-box; margin: 4px 0 0; overflow: hidden; color: var(--ui-muted); font-size: var(--ui-font-sm); -webkit-box-orient: vertical; -webkit-line-clamp: 2; }
.ax-step { display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 8px 12px; margin: 10px 16px 4px; padding: 8px 8px 8px 12px; border-radius: var(--ui-radius); background: var(--ui-subtle); }
.ax-step.is-ok { background: var(--ui-success-soft); }
.ax-step.is-warn { background: var(--ui-warning-soft); }
.ax-step.is-danger { background: var(--ui-danger-soft); }
.ax-step.is-info { background: var(--ui-accent-soft); }
.ax-step-text { display: flex; flex-wrap: wrap; gap: 0 10px; min-width: 0; }
.ax-step-text strong { font-weight: 600; }
.ax-step-text span { color: var(--ui-muted); }
.ax-step .ax-btn:not(.is-primary) { background: var(--ui-surface); }
.ax-step .ax-btn:not(.is-primary):hover { background: var(--ui-hover); }

.ax-toolbar { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; padding: 10px 12px 4px; }
.ax-toolbar .ax-select { width: auto; max-width: min(100%, 320px); }
.ax-toolbar .ax-search { flex: 0 1 220px; min-width: 150px; }
.ax-toolbar .ax-skeleton { flex: 1; padding: 0; }
.ax-toolbar-end { display: flex; flex: 1; flex-wrap: wrap; justify-content: flex-end; gap: 8px; }
.ax-summary { padding: 10px 16px 0; }
.ax-summary .ax-skeleton { padding: 0; }
.ax-facts { display: flex; flex-wrap: wrap; gap: 0 16px; min-width: 0; }
.ax-facts span { color: var(--ui-muted); }
.ax-facts b { color: var(--ui-text); font-weight: 500; font-variant-numeric: tabular-nums; }
.ax-meter-row { display: flex; flex-wrap: wrap; align-items: center; gap: 4px 12px; }
.ax-meter { flex: 1; min-width: 100px; height: 6px; overflow: hidden; border-radius: 3px; background: var(--ui-hover); }
.ax-meter span { display: block; height: 100%; border-radius: 3px; background: var(--ui-accent); }

.ax-disclosure > summary { display: flex; align-items: center; gap: 6px; width: fit-content; max-width: 100%; padding: 3px 0; border-radius: 4px; cursor: pointer; list-style: none; }
.ax-disclosure > summary::-webkit-details-marker, .ax-group > summary::-webkit-details-marker { display: none; }
.ax-disclosure > summary .ax-icon { color: var(--ui-muted); transition: transform var(--ui-motion) var(--ui-ease); }
.ax-disclosure[open] > summary > .ax-icon { transform: rotate(90deg); }
.ax-disclosure-body { padding: 8px 0 4px 20px; }
.ax-summary .ax-disclosure-body { max-height: 38vh; overflow: auto; }

.ax-pairs { display: grid; grid-template-columns: minmax(64px, max-content) minmax(0, 1fr); gap: 6px 16px; margin: 0; }
.ax-pairs dt { color: var(--ui-muted); }
.ax-pairs dd { margin: 0; overflow-wrap: anywhere; }
.ax-list { margin: 0; padding: 0; list-style: none; }
.ax-list li + li { margin-top: 2px; }
.ax-plain { display: grid; gap: 10px; margin: 0; padding: 0; list-style: none; }
.ax-inline { display: flex; flex-wrap: wrap; align-items: center; gap: 6px 8px; }

.ax-feed { margin: 0; padding: 0; list-style: none; }
.ax-feed-item { position: relative; display: flex; align-items: flex-start; gap: 10px; width: 100%; padding: 8px 10px; border: 0; border-radius: var(--ui-radius); background: transparent; color: var(--ui-text); text-align: left; cursor: pointer; }
.ax-feed-item:hover { background: var(--ui-subtle); }
.ax-feed li + li .ax-feed-item::before { content: ""; position: absolute; left: 22px; top: -8px; height: 12px; border-left: 1px solid var(--ui-border); }
.ax-feed-icon { display: inline-flex; align-items: center; justify-content: center; flex: 0 0 auto; width: 25px; height: 25px; border-radius: 50%; background: var(--ui-subtle); color: var(--ui-muted); }
.ax-feed-item:hover .ax-feed-icon { background: var(--ui-hover); }
.ax-feed-item.is-finding .ax-feed-icon { background: var(--ui-danger-soft); color: var(--ui-danger); }
.ax-feed-item.is-goal .ax-feed-icon, .ax-feed-item.is-intent .ax-feed-icon { background: var(--ui-accent-soft); color: var(--ui-accent); }
.ax-feed-text { overflow-wrap: anywhere; }
.ax-feed-item.is-finding .ax-feed-text { font-weight: 600; }

.ax-graph { overflow: auto; }
.ax-graph.is-centered { text-align: center; }
.ax-graph svg { display: inline-block; vertical-align: top; }
.ax-graph.is-fit svg { max-width: 100%; height: auto; }
.ax-graph text { fill: var(--ui-text); font-size: 12px; }
.ax-graph .ax-graph-col, .ax-graph .ax-graph-sub { fill: var(--ui-muted); font-size: 11px; }
.ax-graph-title { font-weight: 500; }
.ax-graph-edge { fill: none; stroke: var(--ui-border); stroke-width: 1.4; }
.ax-graph [role="button"] { cursor: pointer; outline: none; }
.ax-graph-node rect { fill: var(--ui-surface); stroke: var(--ui-border); }
.ax-graph-node:hover rect { fill: var(--ui-subtle); }
.ax-graph-node.is-finding rect { stroke: var(--ui-danger); }
.ax-graph-node.is-goal rect { stroke: var(--ui-accent); }
.ax-graph-node.is-frontier rect { stroke-dasharray: 4 3; }
.ax-graph-node:focus-visible rect, .ax-cover-node:focus-visible circle { stroke: var(--ui-focus); stroke-width: 2.5; }
.ax-cover-node circle { fill: var(--ui-surface); stroke: var(--ui-muted); stroke-width: 2; }
.ax-cover-node.is-tested circle { fill: var(--ui-success); stroke: var(--ui-success); }
.ax-legend { margin: 8px 4px 0; font-size: var(--ui-font-sm); }

.ax-stream { display: flex; flex-direction: column; gap: 12px; padding: 12px 16px; }
.ax-stream > .ax-empty { margin: auto; }
.ax-msg { max-width: 100%; min-width: 0; }
.ax-msg.is-user { align-self: flex-end; max-width: 85%; padding: 8px 12px; border-radius: var(--ui-radius-panel); background: var(--ui-subtle); }
.ax-msg-time { display: block; margin-top: 2px; color: var(--ui-muted); font-size: var(--ui-font-xs); }
.ax-tools { display: grid; min-width: 0; padding-left: 10px; border-left: 2px solid var(--ui-hairline); }
.ax-tool-step { display: block; min-width: 0; padding: 3px 6px; border: 0; border-radius: 6px; background: transparent; color: var(--ui-muted); text-align: left; cursor: pointer; }
.ax-tool-step:hover { background: var(--ui-subtle); color: var(--ui-text); }
.ax-tool-step code { display: block; overflow: hidden; font-family: var(--ui-mono); font-size: var(--ui-font-sm); text-overflow: ellipsis; white-space: nowrap; }
.ax-composer { display: flex; align-items: flex-end; gap: 8px; margin: 0 12px 12px; padding: 6px; border: 1px solid var(--ui-border); border-radius: var(--ui-radius-panel); }
.ax-composer:focus-within { border-color: var(--ui-focus); }
.ax-composer .ax-textarea { min-height: 32px; padding: 6px; border: 0; outline: 0; background: transparent; line-height: 1.4; resize: none; }
.ax-composer.is-note { align-items: center; justify-content: space-between; padding-left: 12px; }

.ax-pre { max-height: 420px; margin: 0; padding: 10px 12px; overflow: auto; border-radius: var(--ui-radius); background: var(--ui-subtle); font-family: var(--ui-mono); font-size: var(--ui-font-sm); line-height: 1.55; overflow-wrap: anywhere; white-space: pre-wrap; }
.ax-pre + .ax-pre { margin-top: 6px; }
.ax-section { margin-top: 20px; }
.ax-section-head { display: flex; align-items: center; justify-content: space-between; margin-bottom: 8px; }
.ax-section > h3 { margin-bottom: 8px; }
.ax-lead { margin: 0; line-height: 1.6; overflow-wrap: anywhere; }
.ax-actions { display: flex; flex-wrap: wrap; gap: 8px; }
.ax-trail { display: grid; gap: 8px; margin: 0; padding: 0; list-style: none; }
.ax-trail li { display: flex; gap: 8px; }
.ax-trail .ax-icon { margin-top: 3px; color: var(--ui-muted); }
.ax-report { max-width: 760px; padding: 4px 4px 24px; }
.ax-markdown { line-height: 1.65; overflow-wrap: anywhere; }
.ax-markdown > :first-child { margin-top: 0; }
.ax-markdown > :last-child { margin-bottom: 0; }
.ax-markdown h2, .ax-markdown h3, .ax-markdown h4, .ax-markdown h5 { margin: 20px 0 8px; font-weight: 600; line-height: 1.4; }
.ax-shell .ax-markdown h2 { font-size: calc(var(--ui-font-size) * 18 / 14); }
.ax-shell .ax-markdown h3 { font-size: calc(var(--ui-font-size) * 16 / 14); }
.ax-report .ax-markdown { margin-top: 12px; }
.ax-markdown p, .ax-markdown ul, .ax-markdown ol, .ax-markdown blockquote, .ax-markdown .ax-pre, .ax-table-wrap { margin: 8px 0; }
.ax-markdown ul, .ax-markdown ol { padding-left: 22px; }
.ax-markdown code { padding: 1px 4px; border-radius: 4px; background: var(--ui-subtle); font-family: var(--ui-mono); font-size: .92em; }
.ax-markdown blockquote { margin-left: 0; padding-left: 12px; border-left: 3px solid var(--ui-border); color: var(--ui-muted); }
.ax-markdown hr { height: 1px; border: 0; background: var(--ui-hairline); }
.ax-table-wrap { overflow-x: auto; }
.ax-table { border-collapse: collapse; }
.ax-table th, .ax-table td { padding: 6px 12px 6px 0; border-bottom: 1px solid var(--ui-hairline); text-align: left; vertical-align: top; }
.ax-table th { color: var(--ui-muted); font-weight: 500; white-space: nowrap; }

.ax-backdrop { position: fixed; inset: 0; z-index: 19; background: rgba(0, 0, 0, .28); }
.ax-drawer { position: fixed; inset: 0 0 0 auto; z-index: 20; display: flex; flex-direction: column; width: min(600px, 100vw); background: var(--ui-surface); box-shadow: -8px 0 28px rgba(0, 0, 0, .18); outline: 0; animation: ax-slide var(--ui-motion-panel) var(--ui-ease); }
@keyframes ax-slide { from { transform: translateX(24px); opacity: 0; } }
.ax-drawer-head { display: flex; align-items: center; gap: 4px; padding: 8px 8px 8px 16px; border-bottom: 1px solid var(--ui-hairline); }
.ax-drawer-head h2 { flex: 1; overflow: hidden; font-size: calc(var(--ui-font-size) * 16 / 14); text-overflow: ellipsis; white-space: nowrap; }
.ax-drawer-head .ax-iconbtn:first-child { margin-left: -8px; }
.ax-drawer-body { flex: 1; min-height: 0; overflow: auto; padding: 16px 16px 28px; }
.ax-drawer-body > * + * { margin-top: 14px; }
.ax-drawer-body > .ax-section { margin-top: 20px; }
.ax-drawer-body > .ax-disclosure { margin-top: 18px; }
.ax-http-pair .ax-section:first-child { margin-top: 0; }

.ax-field { margin-bottom: 14px; }
.ax-field label { display: block; margin-bottom: 5px; font-weight: 500; }
.ax-field label .ax-muted { font-weight: 400; }
.ax-field-error, .ax-form-error { color: var(--ui-danger); font-size: var(--ui-font-sm); }
.ax-field-error:not(:empty) { margin-top: 4px; }
.ax-form-error:not(:empty) { margin-bottom: 12px; padding: 8px 12px; border-radius: var(--ui-radius); background: var(--ui-danger-soft); }
.ax-form-actions { display: flex; justify-content: flex-end; gap: 8px; }

.ax-empty { padding: 48px 20px; color: var(--ui-muted); text-align: center; }
.ax-empty-title { color: var(--ui-text); font-weight: 500; }
.ax-detail > .ax-empty { margin: auto; }
.ax-note { display: flex; flex-wrap: wrap; align-items: center; gap: 4px; padding: 8px 10px; color: var(--ui-muted); font-size: var(--ui-font-sm); }
.ax-error { display: grid; justify-items: center; gap: 6px; padding: 40px 20px; text-align: center; }
.ax-error-title { font-weight: 600; }
.ax-error-hint { color: var(--ui-muted); overflow-wrap: anywhere; }
.ax-error .ax-btn { margin-top: 8px; }
.ax-error-raw { max-width: 100%; margin-top: 8px; color: var(--ui-muted); font-size: var(--ui-font-sm); }
.ax-error-raw summary { cursor: pointer; }
.ax-error-raw code { display: block; max-width: 560px; margin-top: 6px; padding: 8px 10px; border-radius: var(--ui-radius); background: var(--ui-subtle); font-family: var(--ui-mono); overflow-wrap: anywhere; text-align: left; }
.ax-blocked { display: grid; align-content: center; }
.ax-skeleton { display: grid; gap: 10px; padding: 8px 4px; }
.ax-skeleton div { height: 14px; border-radius: 6px; background: var(--ui-subtle); animation: ax-pulse 1.4s ease-in-out infinite; }
.ax-skeleton div:nth-child(2) { width: 82%; }
.ax-skeleton div:nth-child(3) { width: 64%; }
@keyframes ax-pulse { 50% { opacity: .5; } }
.ax-toast { position: fixed; left: 50%; bottom: 20px; z-index: 30; max-width: min(90vw, 520px); padding: 8px 14px; border: 1px solid var(--ui-border); border-radius: var(--ui-radius-panel); background: var(--ui-surface); box-shadow: 0 6px 20px rgba(0, 0, 0, .16); overflow-wrap: anywhere; transform: translateX(-50%); }
.ax-toast.is-danger { border-color: var(--ui-danger); color: var(--ui-danger); }

.ax-settings { max-width: 760px; margin: 0 auto; padding: 24px; }
.ax-settings h1 { margin: 0 0 16px; font-size: calc(var(--ui-font-size) * 20 / 14); font-weight: 600; }
.ax-settings h2 { display: flex; align-items: center; gap: 8px; margin: 0 0 4px; font-size: var(--ui-font-size); font-weight: 600; }
.ax-card { margin-bottom: 16px; padding: 14px 16px 6px; border: 1px solid var(--ui-hairline); border-radius: var(--ui-radius-panel); }
.ax-pref { display: grid; grid-template-columns: minmax(150px, 1fr) minmax(0, 1.4fr); align-items: center; gap: 16px; padding: 10px 0; }
.ax-pref + .ax-pref { border-top: 1px solid var(--ui-hairline); }
.ax-pref .ax-muted { font-size: var(--ui-font-sm); }
.ax-pref .is-short { width: 96px; }
.ax-switch { -webkit-appearance: none; position: relative; width: 36px; height: 20px; margin: 0; border-radius: 10px; background: var(--ui-muted); appearance: none; cursor: pointer; transition: background var(--ui-motion); }
.ax-switch::after { content: ""; position: absolute; top: 2px; left: 2px; width: 16px; height: 16px; border-radius: 50%; background: #ffffff; transition: transform var(--ui-motion) var(--ui-ease); }
.ax-switch:checked { background: var(--ui-accent-fill); }
.ax-switch:checked::after { transform: translateX(16px); background: var(--ui-on-accent); }

@media (min-width: 900px) {
  .ax-split { grid-template-columns: 300px minmax(0, 1fr); }
  .ax-split .ax-side, .ax-split.has-task .ax-side { display: flex; border-right: 1px solid var(--ui-hairline); }
  .ax-split .ax-detail { display: flex; }
  .ax-only-narrow { display: none; }
}
@media (max-width: 520px) {
  .ax-conn-label { display: none; }
  .ax-step { flex-wrap: nowrap; }
  .ax-step .ax-btn { flex: 0 0 auto; }
  .ax-step-text { flex-direction: column; }
  .ax-toolbar-end { flex: 1 1 100%; }
  .ax-rows .ax-row-end { flex-direction: column; align-items: flex-end; gap: 4px; }
  .ax-toolbar .ax-search { flex: 1 1 100%; }
  .ax-toolbar .ax-spacer { display: none; }
  .ax-toolbar .ax-select { flex: 1; max-width: none; min-width: 0; }
  .ax-tabs { gap: 16px; }
  .ax-rows .ax-row-sev { flex-basis: auto; }
  .ax-pref { grid-template-columns: 1fr; gap: 6px; }
  .ax-pref .ax-switch { justify-self: start; }
}
`;

// frontend-src/index.js
export function activate(host) {
  const api = createHostAPI(host);
  let mounted = null;
  return {
    mount(root, context) {
      injectStyles();
      root.replaceChildren();
      mounted = context?.kind === "settings-page" ? mountSettingsView(root, api) : mountWorkspace(root, api, host);
    },
    dispose() {
      mounted?.dispose();
      mounted = null;
    }
  };
}
function injectStyles() {
  if (document.getElementById("xsec-artex-styles")) return;
  const tag = document.createElement("style");
  tag.id = "xsec-artex-styles";
  tag.textContent = styles;
  document.head.append(tag);
}
