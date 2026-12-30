const SETTINGS = "设置 → 插件 → ARTEX 协同";

// 把底层错误翻成“发生了什么、要做什么”。原文始终保留在 raw，界面收在“原始信息”里。
// connection：整个 ARTEX 都用不了，不是某一条数据的问题。
const RULES = [
  { test: /缺少凭据|未配置 ARTEX 凭据|account context/i, title: "还没有填写 ARTEX 凭据", hint: `到「${SETTINGS}」填写后再试` },
  { test: /explicit retry/i, title: "ARTEX 连接需要重新启动", hint: "到插件页对 ARTEX 协同点“重试”" },
  { test: /远端连接开关未开启/, title: "只允许连接本机的 ARTEX", hint: `要连接其他机器，先在「${SETTINGS}」里允许` },
  { test: /登录.*(HTTP 401|密码错误)|用户名或密码错误|HTTP 401/, title: "ARTEX 拒绝了登录", hint: `检查「${SETTINGS}」里的凭据`, connection: true },
  { test: /connection refused|no such host|actively refused|connect: /i, title: "连不上 ARTEX", hint: `确认 ARTEX 已经启动，或在「${SETTINGS}」里改地址`, connection: true },
  { test: /deadline exceeded|timeout|timed out|超时/i, title: "ARTEX 没有及时响应", hint: "稍后再试", connection: true },
  { test: /HTTP 404/, title: "ARTEX 里找不到这条记录", hint: "它可能已被删除或归档" },
];

export function explainError(err) {
  const raw = err instanceof Error ? err.message : String(err ?? "");
  const rule = RULES.find((item) => item.test.test(raw));
  if (rule) return { title: rule.title, hint: rule.hint, raw, connection: Boolean(rule.connection) };
  const http = raw.match(/HTTP (\d{3})(?::\s*(.*))?$/s);
  if (http) return { title: `ARTEX 返回了错误（${http[1]}）`, hint: (http[2] || "").slice(0, 200), raw };
  return { title: "操作没有完成", hint: raw.slice(0, 200), raw: raw.length > 200 ? raw : "" };
}

export function errorLine(err) {
  const { title, hint } = explainError(err);
  return hint ? `${title}。${hint}` : title;
}
