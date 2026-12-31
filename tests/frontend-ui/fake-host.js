// 界面检查用的假宿主：按 plugin.json 声明的方法名返回固定数据，并记录每一次调用。
// 字段取自前端现有的读取方式（与 HZG/ARTEX v0.1.1 对齐过的那一版），不代表 ARTEX 的完整返回。
const MINUTE = 60_000;
const at = (minutesAgo) => new Date(Date.now() - minutesAgo * MINUTE).toISOString();

export const HOST_TOKENS = {
  light: {
    "color-mode": "light", "window-background": "#f7f7f8", "content-surface": "#ffffff", "bg-subtle": "#f0f0f2",
    "bg-hover": "#eaeaed", "text-primary": "#18181b", "text-secondary": "#62626b", "text-accent": "#0169cc",
    accent: "#0169cc", "border-default": "#dcdce1", "border-subtle": "#e4e4e8", "on-accent": "#ffffff", focus: "#0169cc",
    "status-error": "#b42318", "status-success": "#187344", "status-warning": "#8a5700", "radius-md": "8px",
    "radius-lg": "12px", "font-size-base": "14px", "font-scale": "1.000",
  },
  dark: {
    "color-mode": "dark", "window-background": "#111113", "content-surface": "#19191c", "bg-subtle": "#232327",
    "bg-hover": "#2d2d33", "text-primary": "#f4f4f5", "text-secondary": "#a1a1aa", "text-accent": "#2b84d8",
    accent: "#4aa3ff", "border-default": "#35353c", "border-subtle": "#2a2a30", "on-accent": "#ffffff", focus: "#4aa3ff",
    "status-error": "#ff938a", "status-success": "#7ad6a0", "status-warning": "#e9bd70", "radius-md": "8px",
    "radius-lg": "12px", "font-size-base": "14px", "font-scale": "1.000",
  },
};

const TASKS = [
  { id: "12", name: "客户门户授权测试", description: "portal.example.com 及其 /api。测试账号 qa01、qa02。不得修改生产订单。", goal: "核查登录鉴权、越权访问和未授权接口", status: "running", findings: { critical: 0, high: 2, medium: 1, low: 0 }, created_at: at(134) },
  { id: "11", name: "订单接口复核", description: "只测 order.example.com", goal: "确认上一轮的越权问题是否修复", status: "done", findings: { critical: 0, high: 1, medium: 0, low: 2 }, created_at: at(60 * 26) },
  { id: "9", name: "办公系统资产梳理", description: "10.20.0.0/16", goal: "梳理暴露面", status: "paused", findings: { critical: 0, high: 0, medium: 0, low: 0 }, created_at: at(60 * 50) },
  { id: "7", name: "供应商后台测试", description: "vendor.example.com", goal: "检查弱口令与上传点", status: "failed", findings: { critical: 1, high: 0, medium: 0, low: 0 }, created_at: at(60 * 80) },
];

const FINDINGS = {
  12: [
    { finding_id: "101", task_id: "12", name: "订单详情接口可越权读取他人订单", severity: "high", status: "confirmed", vulnclass: "IDOR", summary: "使用 qa01 的会话请求 qa02 的订单号，返回完整收货信息。", asset: "https://portal.example.com/api/order/{id}", ts: at(48) },
    { finding_id: "103", task_id: "12", name: "密码重置令牌可被重复使用", severity: "high", status: "pending", vulnclass: "认证缺陷", summary: "重置成功后旧令牌在 30 分钟内仍然有效。", asset: "https://portal.example.com/api/reset", ts: at(21) },
    { finding_id: "104", task_id: "12", name: "接口报错返回数据库语句", severity: "medium", status: "confirmed", vulnclass: "信息泄露", summary: "", asset: "https://portal.example.com/api/search", ts: at(9) },
  ],
  11: [
    { finding_id: "96", task_id: "11", name: "批量导出接口未校验租户", severity: "high", status: "confirmed", vulnclass: "IDOR", ts: at(60 * 25) },
    { finding_id: "97", task_id: "11", name: "响应头缺少内容类型保护", severity: "low", status: "confirmed", vulnclass: "配置", ts: at(60 * 25) },
    { finding_id: "98", task_id: "11", name: "会话 Cookie 未设置 SameSite", severity: "low", status: "closed", vulnclass: "配置", ts: at(60 * 25) },
  ],
};

const RETESTS = {
  101: [{ id: 7, finding_id: "101", status: "done", verdict: "reproduced", summary: "换用新的订单号仍然返回他人数据。", started_at: at(30), finished_at: at(27) }],
  103: [{ id: 8, finding_id: "103", status: "running", started_at: at(2) }],
};

const INTENTS = [
  { id: 41, type: "intent", payload: JSON.stringify({ summary: "用两个测试账号交叉访问订单、地址和发票接口", vulnclass: "idor" }), state: "done" },
  { id: 42, type: "intent", payload: JSON.stringify({ summary: "检查密码重置令牌的有效期和复用", vulnclass: "auth" }), state: "running" },
  { id: 43, type: "intent", payload: "枚举 /api/admin 下未授权可达的接口", state: "open" },
];

const NODES = [
  { id: 1, type: "goal", payload: "核查登录鉴权、越权访问和未授权接口", state: "open", ts: at(133) },
  { id: 40, type: "fact", payload: "登录接口签发 JWT，有效期 12 小时，未绑定设备", state: "confirmed", ts: at(96) },
  { id: 41, type: "intent", payload: "用两个测试账号交叉访问订单、地址和发票接口", state: "done", ts: at(80) },
  { id: 101, type: "finding", payload: "订单详情接口可越权读取他人订单", state: "confirmed", ts: at(48) },
  { id: 42, type: "intent", payload: "检查密码重置令牌的有效期和复用", state: "running", ts: at(33) },
  { id: 103, type: "finding", payload: "密码重置令牌可被重复使用", state: "pending", ts: at(21) },
  { id: 44, type: "hint", payload: "qa02 已绑定手机号，可用于验证短信通道", state: "open", ts: at(15) },
  { id: 43, type: "intent", payload: "枚举 /api/admin 下未授权可达的接口", state: "open", ts: at(12) },
  { id: 104, type: "finding", payload: "接口报错返回数据库语句", state: "confirmed", ts: at(9) },
];

const EDGES = [[1, 40], [1, 41], [40, 42], [41, 101], [42, 103], [1, 43], [43, 104], [44, 42]].map(([src, dst]) => ({ src, dst }));

const STEPS = [
  { seq: 301, worker: "main", kind: "user", summary: "重点看订单和发票接口，注意不要改动真实订单。", ts: at(60) },
  { seq: 302, worker: "main", kind: "text", summary: "收到。我会用 qa01 和 qa02 交叉验证读取类接口，不调用写接口。已安排两个方向：订单越权、密码重置令牌复用。", ts: at(59) },
  { seq: 303, worker: "main", kind: "tool_call", summary: "http_request GET https://portal.example.com/api/order/88213", ts: at(50) },
  { seq: 304, worker: "main", kind: "tool_result", summary: "200 OK · 返回 qa02 的收货地址和手机号", ts: at(50) },
  { seq: 305, worker: "main", kind: "text", summary: "确认订单详情接口没有校验订单归属，已记录为发现 #101。", ts: at(48) },
];

const ASSETS = [
  { id: 501, type: "subdomain", domain: "portal.example.com", task_source_summary: "任务范围", tested: true },
  { id: 502, type: "endpoint", method: "GET", url: "https://portal.example.com/api/order/{id}", task_source_summary: "流量录制", tested: true },
  { id: 503, type: "endpoint", method: "POST", url: "https://portal.example.com/api/reset", task_source_summary: "流量录制", tested: true },
  { id: 504, type: "endpoint", method: "GET", url: "https://portal.example.com/api/admin/users", task_source_summary: "目录枚举", tested: false },
  { id: 505, type: "service", ip: "203.0.113.20", port: 443, task_source_summary: "端口扫描", tested: false },
];

const REPORT_MD = `# 订单接口复核 测试报告

## 结论

共确认 **3** 个问题，其中高危 1 个。上一轮的订单越权问题已修复，但批量导出接口仍可跨租户读取。

## 问题清单

| 编号 | 名称 | 严重度 |
| --- | --- | --- |
| 96 | 批量导出接口未校验租户 | 高 |
| 97 | 响应头缺少内容类型保护 | 低 |
| 98 | 会话 Cookie 未设置 SameSite | 低 |

## 批量导出接口未校验租户

1. 使用租户 A 的账号登录。
2. 请求 \`GET /api/export?tenant=B\`。
3. 返回租户 B 的订单数据。

\`\`\`http
GET /api/export?tenant=B HTTP/1.1
Host: order.example.com
\`\`\`

> 建议在服务端按会话中的租户过滤，不要信任请求参数。
`;

const REQ_HEAD = "GET /api/order/88213 HTTP/1.1\nHost: portal.example.com\nAccept: application/json\nCookie: sid=qa01-session";
const RESP_HEAD = "HTTP/1.1 200 OK\nContent-Type: application/json; charset=utf-8\nX-Request-Id: 7f1c";
const RESP_BODY = '{"id":88213,"owner":"qa02","receiver":"李四","phone":"138****2210","address":"上海市浦东新区"}';

// scenario：normal；empty 没有任务；offline 连不上；nocreds 没配凭据；unbound 项目没有关联任务。
export function createFakeHost({ scenario = "normal", state, tasks, report = REPORT_MD } = {}) {
  const calls = [];
  const failures = new Map();
  const delays = new Map();
  const taskList = tasks ?? (scenario === "empty" ? [] : structuredClone(TASKS));
  const bindings = scenario === "empty" || scenario === "unbound" ? [] : [{ artex_task_id: "12" }, { artex_task_id: "11" }];
  let viewState = state;
  const config = {};
  const secrets = {};

  const handlers = {
    "xsec.artex.diagnostics": () => ({
      base_url: "http://127.0.0.1:8787", allow_remote_endpoint: false, credentials_configured: true,
      health: { ok: true, service: "artex", version: "0.3.16" }, auth_status: { initialized: true },
    }),
    "xsec.artex.tasks.list": () => ({ active_tasks: { tasks: taskList, active: "12" }, project_bindings: bindings }),
    "xsec.artex.tasks.create": (p) => {
      const task = { id: "13", name: p.name || p.goal, goal: p.goal, description: p.description, status: "running", created_at: at(0) };
      taskList.unshift(task);
      bindings.push({ artex_task_id: "13" });
      return { task, binding: { artex_task_id: "13" } };
    },
    "xsec.artex.project-tasks.bind": (p) => {
      const index = bindings.findIndex((b) => b.artex_task_id === p.task_id);
      if (p.action === "unbind" && index >= 0) bindings.splice(index, 1);
      if (p.action === "bind" && index < 0) bindings.push({ artex_task_id: p.task_id });
      return { task_id: p.task_id };
    },
    "xsec.artex.tasks.overview": (p) => {
      const task = taskList.find((t) => t.id === p.task_id) ?? {};
      return {
        task, stats: { findings_confirmed: 3, assets: 27, intents: 14, engine_mode: task.status },
        goals: { goals: [{ id: 1, text: task.goal, state: "open" }] },
        constraints: { constraints: [{ id: 1, text: "只使用 qa01、qa02 两个测试账号" }, { id: 2, text: "不得修改或删除生产订单" }] },
        scope: { scope: [{ pattern: "portal.example.com", kind: "domain" }, { pattern: "portal.example.com/api/*", kind: "url" }] },
        intercept_rules: { rules: [{ kind: "deny", pattern: "pay.example.com", note: "支付系统不在范围内", enabled: true }] },
        tokens: { total: { input_tokens: 1843200, output_tokens: 96400 } },
        tokens_by_model: { models: [{ model: "deep-reasoner", input_tokens: 1620000, output_tokens: 81000 }, { model: "fast-worker", input_tokens: 223200, output_tokens: 15400 }] },
      };
    },
    "xsec.artex.tasks.sessions.list": () => ({ chat_status: { running: true }, intents: { items: INTENTS } }),
    "xsec.artex.tasks.sessions.messages": (p) => (p.seq
      ? { detail: { seq: p.seq, tool: "http_request", input: { method: "GET", url: "https://portal.example.com/api/order/88213" }, output: "200 OK" } }
      : { history: { items: p.session === "main" ? STEPS : STEPS.slice(2, 4) } }),
    "xsec.artex.tasks.main-message.send": () => ({ status: "accepted" }),
    "xsec.artex.tasks.exploration-graph": () => ({ graph: { nodes: NODES, edges: EDGES }, frontier: [NODES[7]] }),
    "xsec.artex.tasks.broadcast.list": (p) => {
      const items = NODES.filter((n) => !p.kinds || p.kinds.includes(n.type)).filter((n) => !p.query || n.payload.includes(p.query)).toReversed();
      return { items, total: items.length };
    },
    "xsec.artex.findings.list": (p) => {
      const pool = p.task_id ? FINDINGS[p.task_id] ?? [] : Object.values(FINDINGS).flat();
      if (p.view === "stats") return { total: pool.length, critical: 0, high: 3, medium: 1, low: 2 };
      const scoped = p.asset_scope === "a:501" ? (FINDINGS[12] ?? []) : pool;
      const items = scoped
        .filter((f) => !p.severity || f.severity === p.severity)
        .filter((f) => !p.query || f.name.includes(p.query));
      if (p.view === "groups") {
        return {
          items: [
            { task_id: 12, task_name: "", task_description: "客户门户授权测试", task_status: "running", count: 3, critical: 0, high: 2, medium: 1, low: 0, last_found_at: at(9) },
            { task_id: 11, task_name: "订单接口复核", task_description: "只测 order.example.com", task_status: "done", count: 3, critical: 0, high: 1, medium: 0, low: 2, last_found_at: at(60 * 25) },
          ],
          total: 2,
        };
      }
      if (p.view === "asset_tree") {
        return {
          nodes: [
            { key: "c:1", kind: "company", label: "示例客户", total: 6, critical: 0, high: 3, medium: 1, low: 2, last_found_at: at(9) },
            { key: "a:501", parent: "c:1", kind: "subdomain", label: "portal.example.com", total: 3, critical: 0, high: 2, medium: 1, low: 0, last_found_at: at(9) },
          ],
        };
      }
      return { items, total: items.length };
    },
    "xsec.artex.findings.detail": (p) => {
      const finding = Object.values(FINDINGS).flat().find((f) => f.finding_id === p.finding_id) ?? {};
      return {
        finding: { ...finding, description: "服务端只校验了登录状态，没有校验订单是否属于当前用户。", remediation: "按会话用户过滤订单，订单不属于当前用户时返回 404。" },
        lineage: { nodes: [NODES[0], NODES[2], NODES[3]], edges: EDGES.slice(0, 3) },
        traffic: { bindings: [
          { id: "b1", role: "proof", note: "qa01 读取 qa02 的订单", snapshot: { method: "GET", url: "https://portal.example.com/api/order/88213", status: 200 } },
          { id: "b2", role: "control", note: "未登录访问的对照", snapshot: { method: "GET", url: "https://portal.example.com/api/order/88213", status: 401 } },
        ] },
        retests: { retests: RETESTS[p.finding_id] ?? [] },
      };
    },
    "xsec.artex.retests.list": (p) => ({
      active: { retests: RETESTS[103] },
      items: (FINDINGS[p.task_id] ?? []).map((f) => ({ finding_id: f.finding_id, finding: f, retests: { retests: RETESTS[f.finding_id] ?? [] } })),
    }),
    "xsec.artex.retests.trigger": () => ({ retest: { id: 9, status: "running" }, created: true }),
    "xsec.artex.assets.list": (p) => ({ assets: { assets: ASSETS.filter((a) => !p.type || a.type === p.type), total: 5 }, counts: { subdomain: 1, endpoint: 3, service: 1 } }),
    "xsec.artex.tasks.coverage-graph": (p) => ({
      coverage: { enabled: true, pct: 0.6, tested: 3, denominator: 5 },
      graph: {
        nodes: ASSETS.map((a) => ({ key: `a:${a.id}`, asset_id: a.id, type: a.type, label: a.url ?? a.domain ?? a.ip, tested: a.tested, in_scope: true })),
        edges: ASSETS.slice(1).map((a) => ({ src: "a:501", dst: `a:${a.id}` })),
      },
      ...(p.asset_id ? { asset_refs: { intents: [INTENTS[0]], findings: [FINDINGS[12][0]] } } : {}),
    }),
    "xsec.artex.intercept.list": () => ({
      records: { items: [
        { id: 61, tool_name: "http_request", status: "allowed", decision_source: "rule", reason: "目标在任务范围内", created_at: at(50) },
        { id: 62, tool_name: "shell_exec", status: "denied", decision_source: "judge", reason: "命令会删除远端文件", created_at: at(31) },
      ], total: 2 },
      pending: { pending: [{ id: 63, task_id: "12", tool_name: "http_request", status: "pending", reason: "POST 请求可能修改订单", created_at: at(3) }] },
    }),
    "xsec.artex.intercept.detail": (p) => ({
      detail: { id: p.record_id, tool_name: "shell_exec", status: "denied", decision_source: "judge", reason: "命令会删除远端文件", tool_input: { command: "rm -rf /tmp/export" } },
      execution: { steps: [{ seq: 288, kind: "tool_call", summary: "shell_exec rm -rf /tmp/export" }] },
    }),
    "xsec.artex.conversations.list": () => ({
      conversations: { conversations: [
        { id: 70, title: "工具触发 · report_finding · task#12", agent_key: "reporter", updated_at: at(1) },
        { id: 69, title: "Tool trigger · report_finding · task#11", agent_key: "reporter", updated_at: at(2) },
        { id: 55, title: "对比两次订单接口测试的差异", agent_key: "auto", updated_at: at(10) },
        { id: 54, title: "整理弱口令检查清单", agent_key: "pentest", updated_at: at(30) },
      ] },
      agents: { agents: [
        { key: "planner", name: "规划", role: "planner", enabled: true },
        { key: "auto", name: "自动选择", role: "assistant", enabled: true },
        { key: "pentest", name: "渗透测试", role: "assistant", enabled: true },
        { key: "reporter", name: "报告", role: "assistant", enabled: true },
      ] },
    }),
    "xsec.artex.conversations.messages": () => ({ items: [
      { seq: 1, kind: "user", summary: "对比任务 11 和 12 在订单接口上的结论。" },
      { seq: 2, kind: "text", summary: "两次都命中了归属校验缺失。任务 11 出现在批量导出，任务 12 出现在订单详情，根因相同。" },
    ] }),
    "xsec.artex.conversations.send": (p) => ({ conversation_id: p.conversation_id || 56, result: { status: "accepted" } }),
    "xsec.artex.traffic.list": () => ({
      traffic: { items: [
        { id: "ex-9", method: "GET", status: 200, host: "portal.example.com", path: "/api/order/88213", ts: at(50) },
        { id: "ex-8", method: "POST", status: 403, host: "portal.example.com", path: "/api/admin/users", ts: at(44) },
        { id: "ex-7", method: "POST", status: 500, host: "portal.example.com", path: "/api/search?q=%27", ts: at(10) },
      ], total: 3 },
      hosts: { hosts: ["portal.example.com", "order.example.com"] },
    }),
    "xsec.artex.traffic.detail": (p) => (p.source === "proxy"
      ? { exchange: { id: p.exchange_id, req: REQ_HEAD, resp: `${RESP_HEAD}\n\n${RESP_BODY}` } }
      : { detail: { binding: { id: p.binding_id, snapshot: { req_head: REQ_HEAD, resp_head: RESP_HEAD } }, request: { content: "", truncated: false }, response: { content: RESP_BODY, truncated: false } } }),
    "xsec.artex.tasks.report-bundle": (p) => ({ task_id: p.task_id, artex_report_md: p.task_id === "11" ? report : "" }),
    "host.config.get": (p) => ({ found: p.key in config, value: config[p.key] }),
    "host.config.set": (p) => { config[p.key] = p.value; return { ok: true }; },
    "host.secrets.status": (p) => ({ slots: p.slots.map((slot) => ({ slot, configured: Boolean(secrets[slot]) })) }),
    "host.secrets.set": (p) => { secrets[p.slot] = true; return { ok: true }; },
    "host.secrets.delete": (p) => { delete secrets[p.slot]; return { ok: true }; },
    "host.workspace.composer.insert": (p) => {
      if (!p.kind) throw new Error("kind is required");
      return { ok: true };
    },
  };

  function blockedReason(method) {
    if (!method.startsWith("xsec.artex.")) return "";
    if (scenario === "offline") return 'ARTEX GET /api/health 请求失败: Get "http://127.0.0.1:8787/api/health": dial tcp 127.0.0.1:8787: connect: connection refused';
    if (scenario === "nocreds") return "插件 MCP 缺少凭据：artex-admin-password";
    return "";
  }

  return {
    apiVersion: 2,
    calls,
    config,
    taskList,
    // method 传 "*" 时所有请求都失败，用来模拟 ARTEX 停掉。
    fail: (method, message) => failures.set(method, message),
    recover: (method) => failures.delete(method),
    delay: (method, ms) => delays.set(method, ms),
    getState: () => viewState,
    setState: (value) => { viewState = structuredClone(value); },
    async request(method, params = {}) {
      calls.push({ method, params });
      if (delays.has(method)) await new Promise((done) => setTimeout(done, delays.get(method)));
      const reason = blockedReason(method) || failures.get(method) || failures.get("*");
      if (reason) throw new Error(reason);
      const handler = handlers[method];
      if (!handler) throw new Error(`未预期的宿主方法：${method}`);
      const payload = structuredClone(handler(params));
      if (method.startsWith("host.")) return payload;
      return { content: [{ type: "text", text: JSON.stringify(payload) }] };
    },
  };
}
