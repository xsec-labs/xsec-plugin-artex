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
`;

// frontend-src/styles.js
var styles = `${themeStyles}
.ax-shell { display: flex; flex-direction: column; height: 100vh; min-height: 0; background: var(--ui-canvas); }
.ax-topbar { display: flex; align-items: center; justify-content: space-between; gap: 10px; padding: 10px 14px; background: var(--ui-surface); border-bottom: 1px solid var(--ui-hairline); flex-wrap: wrap; }
.ax-brand { display: flex; align-items: center; gap: 8px; font-weight: 600; min-width: 0; }
.ax-dot { width: 8px; height: 8px; border-radius: 50%; background: var(--ui-muted); flex: 0 0 auto; }
.ax-dot.is-ok { background: var(--ui-success); }
.ax-dot.is-err { background: var(--ui-danger); }
.ax-meta { font-size: var(--ui-font-sm); color: var(--ui-muted); font-family: var(--ui-mono); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.ax-actions { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; }
.ax-segbar { display: flex; gap: 4px; padding: 8px 14px; background: var(--ui-surface); border-bottom: 1px solid var(--ui-hairline); overflow-x: auto; }
.ax-seg { height: 30px; padding: 0 12px; border: 0; border-radius: var(--ui-radius); background: transparent; color: var(--ui-muted); cursor: pointer; font-weight: 500; white-space: nowrap; }
.ax-seg:hover { background: var(--ui-hover); color: var(--ui-text); }
.ax-seg.is-active { background: var(--ui-accent-soft); color: var(--ui-accent); }
.ax-body { flex: 1; min-height: 0; overflow: hidden; display: flex; }
.ax-split { display: grid; grid-template-columns: minmax(220px, 280px) minmax(0, 1fr); width: 100%; height: 100%; min-height: 0; }
.ax-pane-left { display: flex; flex-direction: column; min-height: 0; border-right: 1px solid var(--ui-hairline); background: var(--ui-surface); }
.ax-pane-right { display: flex; flex-direction: column; min-height: 0; overflow: hidden; background: var(--ui-canvas); }
.ax-scroll { flex: 1; min-height: 0; overflow: auto; padding: 12px; }
.ax-toolbar { display: flex; align-items: center; gap: 8px; padding: 8px 12px; border-bottom: 1px solid var(--ui-hairline); flex-wrap: wrap; background: var(--ui-surface); }
.ax-tabs { display: flex; gap: 2px; padding: 6px 12px 0; background: var(--ui-surface); border-bottom: 1px solid var(--ui-hairline); overflow-x: auto; }
.ax-tab { height: 30px; padding: 0 10px; border: 0; border-bottom: 2px solid transparent; background: transparent; color: var(--ui-muted); cursor: pointer; white-space: nowrap; font-size: var(--ui-font-sm); }
.ax-tab:hover { color: var(--ui-text); }
.ax-tab.is-active { color: var(--ui-accent); border-bottom-color: var(--ui-accent); font-weight: 600; }
.ax-btn { display: inline-flex; align-items: center; justify-content: center; gap: 6px; height: 30px; padding: 0 10px; border: 1px solid var(--ui-border); border-radius: var(--ui-radius); background: var(--ui-surface); color: var(--ui-text); cursor: pointer; font-size: var(--ui-font-sm); font-weight: 500; white-space: nowrap; }
.ax-btn:hover:not(:disabled) { background: var(--ui-hover); }
.ax-btn:disabled { opacity: .45; cursor: not-allowed; }
.ax-btn.is-primary { background: var(--ui-accent-fill); border-color: transparent; color: var(--ui-on-accent); }
.ax-btn.is-primary:hover:not(:disabled) { background: var(--ui-accent-hover); }
.ax-btn.is-ghost { border-color: transparent; background: transparent; color: var(--ui-muted); }
.ax-btn.is-ghost:hover:not(:disabled) { background: var(--ui-hover); color: var(--ui-text); }
.ax-input, .ax-select, .ax-textarea { width: 100%; padding: 6px 10px; border: 1px solid var(--ui-border); border-radius: var(--ui-radius); background: var(--ui-surface); color: var(--ui-text); font-size: var(--ui-font-sm); }
.ax-textarea { min-height: 76px; resize: vertical; }
.ax-card { background: var(--ui-surface); border: 1px solid var(--ui-hairline); border-radius: var(--ui-radius-panel); padding: 12px; margin-bottom: 10px; }
.ax-card-title { font-weight: 600; margin: 0 0 8px; display: flex; align-items: center; justify-content: space-between; gap: 8px; }
.ax-row { padding: 9px 10px; border-radius: var(--ui-radius); cursor: pointer; border: 1px solid transparent; margin-bottom: 4px; }
.ax-row:hover { background: var(--ui-subtle); }
.ax-row.is-selected { background: var(--ui-accent-soft); border-color: var(--ui-accent); }
.ax-row-title { font-weight: 500; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.ax-row-sub { font-size: var(--ui-font-xs); color: var(--ui-muted); display: flex; gap: 6px; margin-top: 3px; flex-wrap: wrap; }
.ax-badge { display: inline-flex; align-items: center; padding: 1px 7px; border-radius: 999px; font-size: var(--ui-font-xs); font-weight: 500; background: var(--ui-subtle); color: var(--ui-muted); }
.ax-badge.is-ok { background: var(--ui-success-soft); color: var(--ui-success); }
.ax-badge.is-warn { background: var(--ui-warning-soft); color: var(--ui-warning); }
.ax-badge.is-err { background: var(--ui-danger-soft); color: var(--ui-danger); }
.ax-badge.is-accent { background: var(--ui-accent-soft); color: var(--ui-accent); }
.ax-grid-stats { display: grid; grid-template-columns: repeat(auto-fit, minmax(130px, 1fr)); gap: 8px; margin-bottom: 12px; }
.ax-stat { background: var(--ui-surface); border: 1px solid var(--ui-hairline); border-radius: var(--ui-radius); padding: 10px; }
.ax-stat-label { font-size: var(--ui-font-xs); color: var(--ui-muted); }
.ax-stat-val { font-size: 18px; font-weight: 600; font-family: var(--ui-mono); margin-top: 2px; }
.ax-table { width: 100%; border-collapse: collapse; font-size: var(--ui-font-sm); background: var(--ui-surface); border: 1px solid var(--ui-hairline); border-radius: var(--ui-radius); overflow: hidden; }
.ax-table th, .ax-table td { text-align: left; padding: 8px 10px; border-bottom: 1px solid var(--ui-hairline); vertical-align: top; }
.ax-table th { background: var(--ui-subtle); color: var(--ui-muted); font-weight: 600; }
.ax-table tr:hover td { background: var(--ui-subtle); }
.ax-pre { margin: 0; padding: 10px; border-radius: var(--ui-radius); background: var(--ui-subtle); font-family: var(--ui-mono); font-size: var(--ui-font-code); white-space: pre-wrap; word-break: break-word; overflow: auto; max-height: 360px; }
.ax-traffic-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; }
.ax-svg-box { width: 100%; min-height: 360px; background: var(--ui-surface); border: 1px solid var(--ui-hairline); border-radius: var(--ui-radius-panel); overflow: auto; }
.ax-drawer { position: fixed; inset: 0 0 0 auto; width: min(720px, 92vw); z-index: 20; background: var(--ui-surface); border-left: 1px solid var(--ui-border); display: flex; flex-direction: column; box-shadow: -8px 0 28px rgba(0, 0, 0, .18); }
.ax-backdrop { position: fixed; inset: 0; z-index: 19; background: rgba(0, 0, 0, .28); }
.ax-composer { display: flex; gap: 8px; padding: 10px 12px; border-top: 1px solid var(--ui-hairline); background: var(--ui-surface); }
.ax-empty { padding: 36px 20px; text-align: center; color: var(--ui-muted); }
.ax-error { margin: 10px 12px; padding: 10px 12px; border-radius: var(--ui-radius); background: var(--ui-danger-soft); color: var(--ui-danger); display: flex; justify-content: space-between; align-items: center; gap: 8px; }
.ax-settings { max-width: 720px; margin: 0 auto; padding: 20px 16px; }
.ax-field { margin-bottom: 12px; }
.ax-field label { display: block; font-weight: 500; margin-bottom: 4px; font-size: var(--ui-font-sm); }
.ax-help { font-size: var(--ui-font-xs); color: var(--ui-muted); margin-top: 4px; }
.ax-toast { position: fixed; left: 50%; bottom: 16px; transform: translateX(-50%); z-index: 30; padding: 7px 14px; border-radius: 999px; background: var(--ui-surface); border: 1px solid var(--ui-border); font-size: var(--ui-font-sm); }
@media (max-width: 720px) {
  .ax-split { grid-template-columns: 1fr; }
  .ax-pane-left { max-height: 220px; border-right: 0; border-bottom: 1px solid var(--ui-hairline); }
  .ax-traffic-grid { grid-template-columns: 1fr; }
}
`;

// frontend-src/rpc.js
var CONFIG_KEYS = {
  baseUrl: "artex.base_url",
  allowRemote: "artex.allow_remote_endpoint",
  timeoutSeconds: "artex.request_timeout_seconds",
  authMode: "artex.auth_mode"
};
var CREDENTIAL_SLOT = "artex-credential";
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
    insertComposer: (text) => callHost("host.workspace.composer.insert", { text }),
    setMaximized: (maximized) => callHost("host.workspace.panel.maximize", { maximized }),
    getConfigMany: (keys) => callHost("host.config.getMany", { keys }),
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

// frontend-src/dom.js
function el(tag, attrs = {}, children = []) {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v === void 0 || v === null || v === false) continue;
    if (k === "class") node.className = v;
    else if (k === "text") node.textContent = String(v);
    else if (k.startsWith("on") && typeof v === "function") node.addEventListener(k.slice(2).toLowerCase(), v);
    else if (k === "checked" || k === "disabled" || k === "value") node[k] = v;
    else node.setAttribute(k, String(v));
  }
  for (const child of Array.isArray(children) ? children : [children]) {
    if (child === null || child === void 0 || child === false) continue;
    node.append(typeof child === "string" ? document.createTextNode(child) : child);
  }
  return node;
}
function clear(node) {
  while (node.firstChild) node.removeChild(node.firstChild);
}
function asList(val) {
  return Array.isArray(val) ? val : [];
}
function badge(text, tone = "") {
  return el("span", { class: tone ? `ax-badge is-${tone}` : "ax-badge", text });
}
function statusBadge(status) {
  const s = String(status || "unknown").toLowerCase();
  if (["done", "completed", "fixed", "allowed", "ok", "closed"].includes(s)) return badge(status, "ok");
  if (["running", "exploring", "active", "open", "pending", "ask"].includes(s)) return badge(status, "accent");
  if (["paused", "queued", "inconclusive", "timeout"].includes(s)) return badge(status, "warn");
  if (["failed", "denied", "error", "blocked", "reproduced"].includes(s)) return badge(status, "err");
  return badge(status || "—");
}
function severityBadge(sev) {
  const s = String(sev || "").toLowerCase();
  if (["critical", "high", "严重", "高"].includes(s)) return badge(sev, "err");
  if (["medium", "中"].includes(s)) return badge(sev, "warn");
  if (["low", "低"].includes(s)) return badge(sev, "accent");
  return badge(sev || "info");
}
function showToast(root, message) {
  const existing = root.querySelector(".ax-toast");
  if (existing) existing.remove();
  const node = el("div", { class: "ax-toast", text: message });
  root.append(node);
  setTimeout(() => node.remove(), 2600);
}
function renderErrorBox(message, onRetry) {
  return el("div", { class: "ax-error" }, [
    el("span", { text: message }),
    onRetry ? el("button", { class: "ax-btn", text: "重试", onClick: onRetry }) : null
  ]);
}
function renderEmpty(text) {
  return el("div", { class: "ax-empty", text });
}
function safeJsonText(value) {
  if (typeof value === "string") return value;
  try {
    return JSON.stringify(value ?? {}, null, 2);
  } catch {
    return String(value);
  }
}
function openDrawer(root, title, contentNode) {
  const close = () => {
    backdrop.remove();
    drawer.remove();
  };
  const backdrop = el("div", { class: "ax-backdrop", onClick: close });
  const drawer = el("div", { class: "ax-drawer" }, [
    el("div", { class: "ax-toolbar" }, [
      el("strong", { text: title, style: "flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;" }),
      el("button", { class: "ax-btn is-ghost", text: "关闭", onClick: close })
    ]),
    el("div", { class: "ax-scroll" }, [contentNode])
  ]);
  root.append(backdrop, drawer);
  return close;
}

// frontend-src/settings-view.js
var DEFAULT_BASE_URL = "http://127.0.0.1:8787";
var DEFAULT_TIMEOUT = 30;
var AUTH_MODES = {
  password: { label: "管理员密码（自动登录并续期）", placeholder: "输入 ARTEX 管理员密码" },
  bearer: { label: "Bearer Token（已签发的 JWT）", placeholder: "粘贴已签发的 JWT" }
};
function mountSettingsView(root, api) {
  const state = {
    loaded: false,
    saving: false,
    error: "",
    baseUrl: DEFAULT_BASE_URL,
    allowRemote: false,
    timeoutSeconds: DEFAULT_TIMEOUT,
    authMode: "password",
    credentialConfigured: false
  };
  async function load() {
    state.error = "";
    render();
    try {
      const [cfgRes, secRes] = await Promise.all([
        api.getConfigMany([CONFIG_KEYS.baseUrl, CONFIG_KEYS.allowRemote, CONFIG_KEYS.timeoutSeconds, CONFIG_KEYS.authMode]),
        api.getSecretStatus([CREDENTIAL_SLOT])
      ]);
      const vals = cfgRes?.values || {};
      if (typeof vals[CONFIG_KEYS.baseUrl] === "string" && vals[CONFIG_KEYS.baseUrl]) {
        state.baseUrl = vals[CONFIG_KEYS.baseUrl];
      }
      if (typeof vals[CONFIG_KEYS.allowRemote] === "boolean") {
        state.allowRemote = vals[CONFIG_KEYS.allowRemote];
      }
      if (typeof vals[CONFIG_KEYS.timeoutSeconds] === "number") {
        state.timeoutSeconds = vals[CONFIG_KEYS.timeoutSeconds];
      }
      if (AUTH_MODES[vals[CONFIG_KEYS.authMode]]) {
        state.authMode = vals[CONFIG_KEYS.authMode];
      }
      state.credentialConfigured = Boolean(secRes?.slots?.find((s) => s.slot === CREDENTIAL_SLOT)?.configured);
      state.loaded = true;
    } catch (err) {
      state.error = err instanceof Error ? err.message : String(err);
    }
    render();
  }
  async function saveConfig() {
    let notice = "";
    state.saving = true;
    state.error = "";
    render();
    try {
      await api.setConfig(CONFIG_KEYS.baseUrl, state.baseUrl.trim() || DEFAULT_BASE_URL);
      await api.setConfig(CONFIG_KEYS.allowRemote, Boolean(state.allowRemote));
      await api.setConfig(CONFIG_KEYS.timeoutSeconds, Number(state.timeoutSeconds) || DEFAULT_TIMEOUT);
      notice = "ARTEX 连接配置已保存（对下一次请求立即生效）";
    } catch (err) {
      state.error = err instanceof Error ? err.message : String(err);
    } finally {
      state.saving = false;
      render();
      if (notice) showToast(root, notice);
    }
  }
  async function submitCredential(inputEl) {
    const val = inputEl.value.trim();
    if (!val) return;
    let notice = "";
    state.saving = true;
    state.error = "";
    render();
    try {
      await api.setConfig(CONFIG_KEYS.authMode, state.authMode);
      await api.setSecret(CREDENTIAL_SLOT, val);
      state.credentialConfigured = true;
      notice = "凭据已写入系统密钥库";
    } catch (err) {
      state.error = err instanceof Error ? err.message : String(err);
    } finally {
      state.saving = false;
      render();
      if (notice) showToast(root, notice);
    }
  }
  async function clearCredential() {
    let notice = "";
    state.saving = true;
    state.error = "";
    render();
    try {
      await api.deleteSecret(CREDENTIAL_SLOT);
      state.credentialConfigured = false;
      notice = "已清除 ARTEX 凭据";
    } catch (err) {
      state.error = err instanceof Error ? err.message : String(err);
    } finally {
      state.saving = false;
      render();
      if (notice) showToast(root, notice);
    }
  }
  function renderCredentialFields() {
    const busy = !state.loaded || state.saving;
    const input = el("input", { class: "ax-input", type: "password", placeholder: AUTH_MODES[state.authMode].placeholder, disabled: busy });
    const mode = el("select", {
      class: "ax-input",
      disabled: busy,
      onChange: (e) => {
        state.authMode = e.target.value;
        render();
      }
    }, Object.entries(AUTH_MODES).map(([value, { label }]) => el("option", { value, text: label })));
    mode.value = state.authMode;
    const configured = state.credentialConfigured;
    return [
      el("div", { class: "ax-field" }, [el("label", { text: "鉴权方式" }), mode]),
      el("div", { class: "ax-field" }, [
        el("label", {}, ["凭据 ", badge(configured ? "已配置" : "未配置", configured ? "ok" : "warn")]),
        el("div", { style: "display:flex;gap:8px;align-items:center;" }, [
          input,
          el("button", { class: "ax-btn is-primary", text: "写入密钥库", disabled: busy, onClick: () => submitCredential(input) }),
          el("button", { class: "ax-btn", text: "清除", disabled: busy || !configured, onClick: clearCredential })
        ])
      ])
    ];
  }
  function render() {
    clear(root);
    const wrap = el("div", { class: "ax-settings" }, [
      el("h2", { text: "ARTEX 协同设置", style: "margin:0 0 14px;font-size:18px;" }),
      state.error ? renderErrorBox(state.error, load) : null,
      el("div", { class: "ax-card" }, [
        el("div", { class: "ax-card-title", text: "ARTEX 服务连接" }),
        el("div", { class: "ax-field" }, [
          el("label", { text: "服务地址（Base URL）" }),
          el("input", {
            class: "ax-input",
            value: state.baseUrl,
            disabled: !state.loaded || state.saving,
            placeholder: DEFAULT_BASE_URL,
            onInput: (e) => {
              state.baseUrl = e.target.value;
            }
          }),
          el("div", { class: "ax-help", text: "本地部署默认 http://127.0.0.1:8787；保存后对下一次请求立即生效。" })
        ]),
        el("div", { class: "ax-field" }, [
          el("label", { text: "单次请求超时（秒，5–120）" }),
          el("input", {
            class: "ax-input",
            type: "number",
            min: 5,
            max: 120,
            value: String(state.timeoutSeconds),
            disabled: !state.loaded || state.saving,
            onInput: (e) => {
              state.timeoutSeconds = Number(e.target.value);
            }
          })
        ]),
        el("div", { class: "ax-field" }, [
          el("label", { style: "display:flex;align-items:center;gap:8px;cursor:pointer;" }, [
            el("input", {
              type: "checkbox",
              checked: state.allowRemote,
              disabled: !state.loaded || state.saving,
              onChange: (e) => {
                state.allowRemote = e.target.checked;
              }
            }),
            "允许连接非本机 ARTEX 实例（关闭时强制仅允许 127.0.0.1 / localhost）"
          ])
        ]),
        el("button", { class: "ax-btn is-primary", text: state.saving ? "保存中..." : "保存连接配置", disabled: !state.loaded || state.saving, onClick: saveConfig })
      ]),
      el("div", { class: "ax-card" }, [
        el("div", { class: "ax-card-title", text: "ARTEX 鉴权凭据（系统密钥库）" }),
        ...renderCredentialFields(),
        el("div", { class: "ax-help", text: "凭据只存进本机系统密钥库，界面不回显。改过凭据后如果提示需要重试，请在「插件」页对 ARTEX 协同点一次重试。" })
      ])
    ]);
    root.append(wrap);
  }
  void load();
}

// frontend-src/graph-views.js
var SVG_NS = "http://www.w3.org/2000/svg";
var NODE_W = 168;
var NODE_H = 42;
var COL_GAP = 210;
var ROW_GAP = 64;
function svgEl(tag, attrs = {}) {
  const n = document.createElementNS(SVG_NS, tag);
  for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, String(v));
  return n;
}
function renderExplorationGraph(graphData, onSelectNode) {
  const nodes = asList(graphData?.nodes);
  const edges = asList(graphData?.edges);
  if (nodes.length === 0) return renderEmpty("当前任务暂无探索链路节点");
  const lanes = groupByKind(nodes);
  const positions = /* @__PURE__ */ new Map();
  let maxRows = 1;
  lanes.forEach((lane, colIdx) => {
    if (lane.items.length > maxRows) maxRows = lane.items.length;
    lane.items.forEach((node, rowIdx) => {
      positions.set(String(node.id), { x: 24 + colIdx * COL_GAP, y: 24 + rowIdx * ROW_GAP, node });
    });
  });
  const width = Math.max(680, lanes.length * COL_GAP + 60);
  const height = Math.max(360, maxRows * ROW_GAP + 60);
  const svg = svgEl("svg", { width, height, viewBox: `0 0 ${width} ${height}` });
  for (const edge of edges) {
    const src = positions.get(String(edge.src ?? edge.from ?? edge.source ?? ""));
    const dst = positions.get(String(edge.dst ?? edge.to ?? edge.target ?? ""));
    if (!src || !dst) continue;
    svg.append(svgEl("line", {
      x1: src.x + NODE_W,
      y1: src.y + NODE_H / 2,
      x2: dst.x,
      y2: dst.y + NODE_H / 2,
      stroke: "var(--ui-border)",
      "stroke-width": "1.5"
    }));
  }
  for (const pos of positions.values()) {
    svg.append(buildGraphNodeGroup(pos, onSelectNode));
  }
  return el("div", { class: "ax-svg-box" }, [svg]);
}
function groupByKind(nodes) {
  const order = ["task", "begin", "goal", "intent", "fact", "finding", "hint", "digest"];
  const map = /* @__PURE__ */ new Map();
  for (const n of nodes) {
    const k = String(n.type || n.kind || "other").toLowerCase();
    if (!map.has(k)) map.set(k, []);
    map.get(k).push(n);
  }
  const keys = [...order.filter((k) => map.has(k)), ...[...map.keys()].filter((k) => !order.includes(k))];
  return keys.map((k) => ({ kind: k, items: map.get(k) }));
}
function buildGraphNodeGroup(pos, onSelectNode) {
  const { x, y, node } = pos;
  const kind = node.type || node.kind || "node";
  const g = svgEl("g", { style: "cursor:pointer;" });
  g.addEventListener("click", () => onSelectNode(node));
  const stroke = nodeStroke(kind);
  g.append(svgEl("rect", {
    x,
    y,
    width: NODE_W,
    height: NODE_H,
    rx: 8,
    fill: "var(--ui-surface)",
    stroke,
    "stroke-width": "1.6"
  }));
  const title = svgEl("text", { x: x + 10, y: y + 17, fill: "var(--ui-text)", "font-size": "12", "font-weight": "600" });
  title.textContent = truncateText(nodeLabel(node), 20);
  const sub = svgEl("text", { x: x + 10, y: y + 33, fill: "var(--ui-muted)", "font-size": "10" });
  sub.textContent = `${kind} · ${node.state || "—"}`;
  g.append(title, sub);
  return g;
}
function renderCoverageGraph(graphData, onSelectAsset) {
  const nodes = asList(graphData?.nodes);
  const edges = asList(graphData?.edges);
  if (nodes.length === 0) return renderEmpty("当前任务暂无资产覆盖图数据");
  const size = Math.max(520, Math.min(920, nodes.length * 36));
  const cx = size / 2;
  const cy = size / 2;
  const radius = size * 0.38;
  const coords = /* @__PURE__ */ new Map();
  nodes.forEach((n, idx) => {
    const angle = 2 * Math.PI * idx / nodes.length;
    const r = idx === 0 && nodes.length > 4 ? 0 : radius * (n.tested ? 0.72 : 1);
    coords.set(String(n.key || n.id), { x: cx + r * Math.cos(angle), y: cy + r * Math.sin(angle), node: n });
  });
  const svg = svgEl("svg", { width: size, height: size, viewBox: `0 0 ${size} ${size}` });
  for (const edge of edges) {
    const a = coords.get(String(edge.src || edge.source || edge.from || ""));
    const b = coords.get(String(edge.dst || edge.target || edge.to || ""));
    if (!a || !b) continue;
    svg.append(svgEl("line", { x1: a.x, y1: a.y, x2: b.x, y2: b.y, stroke: "var(--ui-hairline)", "stroke-width": "1.2" }));
  }
  for (const pt of coords.values()) {
    svg.append(buildCoverageCircle(pt, onSelectAsset));
  }
  return el("div", { class: "ax-svg-box" }, [svg]);
}
function buildCoverageCircle(pt, onSelectAsset) {
  const { x, y, node } = pt;
  const g = svgEl("g", { style: "cursor:pointer;" });
  g.addEventListener("click", () => onSelectAsset(node));
  const fill = node.tested ? "var(--ui-success)" : node.in_scope ? "var(--ui-accent)" : "var(--ui-muted)";
  g.append(svgEl("circle", { cx: x, cy: y, r: node.tested ? 11 : 8, fill, opacity: "0.88" }));
  const lbl = svgEl("text", { x: x + 13, y: y + 4, fill: "var(--ui-text)", "font-size": "11" });
  lbl.textContent = truncateText(node.label || node.value || node.key || safeJsonText(node), 24);
  g.append(lbl);
  return g;
}
function nodeStroke(kind) {
  const k = String(kind || "").toLowerCase();
  if (k === "finding") return "var(--ui-danger)";
  if (k === "goal") return "var(--ui-accent)";
  if (k === "fact") return "var(--ui-success)";
  return "var(--ui-border)";
}
function nodeLabel(node) {
  return node.payload || node.summary || node.title || node.text || `#${node.id}`;
}
function truncateText(text, max) {
  const s = String(text || "");
  return s.length > max ? `${s.slice(0, max - 1)}…` : s;
}

// frontend-src/traffic-drawer.js
function openTrafficDrawer(ctx, spec) {
  const container = el("div");
  const title = spec.source === "proxy" ? `代理流量详情 #${spec.exchangeId}` : `漏洞证据流量 #${spec.findingId} / ${spec.bindingId}`;
  openDrawer(ctx.root, title, container);
  const state = {
    loading: true,
    error: "",
    data: null,
    reqBody: "",
    respBody: "",
    reqOffset: 0,
    respOffset: 0
  };
  async function load(bodySide = "", offset = 0) {
    state.loading = true;
    state.error = "";
    render();
    try {
      const params = spec.source === "proxy" ? { source: "proxy", exchange_id: String(spec.exchangeId) } : {
        source: "finding_evidence",
        finding_id: String(spec.findingId),
        binding_id: String(spec.bindingId),
        context_task_id: spec.contextTaskId ? String(spec.contextTaskId) : void 0,
        body_side: bodySide || void 0,
        body_offset: offset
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
        spec.source === "finding_evidence" ? el("button", { class: "ax-btn", text: reqMore ? "继续加载请求正文" : "重新拉取请求正文", onClick: () => load("request", reqMore ? state.reqOffset : 0) }) : null,
        spec.source === "finding_evidence" ? el("button", { class: "ax-btn", text: respMore ? "继续加载响应正文" : "重新拉取响应正文", onClick: () => load("response", respMore ? state.respOffset : 0) }) : null
      ]),
      el("div", { class: "ax-traffic-grid" }, [
        el("div", { class: "ax-card" }, [
          el("div", { class: "ax-card-title", text: "HTTP Request" }),
          el("pre", { class: "ax-pre", text: pair.request })
        ]),
        el("div", { class: "ax-card" }, [
          el("div", { class: "ax-card-title", text: "HTTP Response" }),
          el("pre", { class: "ax-pre", text: pair.response })
        ])
      ])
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
  const header = spec.source === "proxy" ? `[ARTEX 代理流量 #${spec.exchangeId}]` : `[ARTEX 漏洞 #${spec.findingId} 证据流量 #${spec.bindingId}]`;
  return `${header}
Request:
${pair.request.slice(0, 1200)}

Response:
${pair.response.slice(0, 1200)}`;
}

// frontend-src/task-tabs-core.js
async function renderSessionsTab(ctx, hostEl, taskId) {
  const data = await ctx.api.callMCP("xsec.artex.tasks.sessions.list", { task_id: taskId });
  const intents = asList(data?.intents?.items || data?.intents);
  const sessions = [
    { key: "main", label: "主 Agent 编排会话", writable: true, status: data?.chat_status?.running ? "running" : "idle" },
    { key: "plan", label: "Planner 规划会话", writable: false, status: "readonly" },
    ...intents.map((it) => ({
      key: `intent:${it.id}`,
      label: `Worker #${it.id} ${it.payload || it.summary || ""}`.trim(),
      writable: false,
      status: it.state || "open"
    }))
  ];
  let active = sessions[0];
  const left = el("div", { class: "ax-pane-left" });
  const right = el("div", { class: "ax-pane-right" });
  const split = el("div", { class: "ax-split" }, [left, right]);
  clear(hostEl);
  hostEl.append(split);
  async function loadMessages() {
    clear(right);
    right.append(el("div", { class: "ax-empty", text: "加载会话记录中..." }));
    try {
      const res = await ctx.api.callMCP("xsec.artex.tasks.sessions.messages", { task_id: taskId, session: active.key, limit: 80 });
      const items = asList(res?.history?.items || res?.items);
      renderSessionStream(ctx, right, { taskId, active, items, onSent: loadMessages });
    } catch (err) {
      clear(right);
      right.append(renderErrorBox(err instanceof Error ? err.message : String(err), loadMessages));
    }
  }
  function renderLeft() {
    clear(left);
    const list = el("div", { class: "ax-scroll" }, sessions.map(
      (s) => el("div", {
        class: s.key === active.key ? "ax-row is-selected" : "ax-row",
        onClick: () => {
          active = s;
          renderLeft();
          void loadMessages();
        }
      }, [
        el("div", { class: "ax-row-title", text: s.label }),
        el("div", { class: "ax-row-sub" }, [statusBadge(s.status), s.writable ? badge("可发消息", "accent") : badge("只读")])
      ])
    ));
    left.append(list);
  }
  renderLeft();
  await loadMessages();
}
function renderSessionStream(ctx, container, opts) {
  clear(container);
  const scroll = el("div", { class: "ax-scroll" });
  if (opts.items.length === 0) {
    scroll.append(renderEmpty("该会话暂无步骤记录"));
  } else {
    for (const item of opts.items) {
      scroll.append(el("div", { class: "ax-card" }, [
        el("div", { class: "ax-card-title" }, [
          el("span", { text: `#${item.seq ?? item.id ?? ""} ${item.worker || ""} · ${item.kind || "step"}` }),
          el("button", { class: "ax-btn is-ghost", text: "查看详情", onClick: () => openStepDetail(ctx, opts.taskId, item.seq || item.id) })
        ]),
        el("div", { text: item.summary || item.text || safeJsonText(item) })
      ]));
    }
  }
  container.append(scroll);
  if (opts.active.writable) {
    const input = el("input", { class: "ax-input", placeholder: "向该 ARTEX 任务的主 Agent 会话发送消息..." });
    const sendBtn = el("button", {
      class: "ax-btn is-primary",
      text: "发送",
      onClick: async () => {
        const msg = input.value.trim();
        if (!msg) return;
        sendBtn.disabled = true;
        try {
          await ctx.api.callMCP("xsec.artex.tasks.main-message.send", { task_id: opts.taskId, message: msg });
          input.value = "";
          showToast(ctx.root, "已向 ARTEX 任务主 Agent 会话发送消息");
          await opts.onSent();
        } catch (err) {
          showToast(ctx.root, err instanceof Error ? err.message : String(err));
        } finally {
          sendBtn.disabled = false;
        }
      }
    });
    container.append(el("div", { class: "ax-composer" }, [input, sendBtn]));
  }
}
async function openStepDetail(ctx, taskId, seq) {
  if (!seq) return;
  const res = await ctx.api.callMCP("xsec.artex.tasks.sessions.messages", { task_id: taskId, seq: Number(seq) });
  openDrawer(ctx.root, `步骤详情 #${seq}`, el("pre", { class: "ax-pre", text: safeJsonText(res?.detail ?? res) }));
}
async function renderOverviewTab(ctx, hostEl, taskId) {
  const data = await ctx.api.callMCP("xsec.artex.tasks.overview", { task_id: taskId });
  const task = data?.task || {};
  const stats = data?.stats || {};
  const totalTok = formatTokenTotal(data?.tokens?.total || task.tokens);
  const confirmedCount = stats.findings_confirmed ?? sumFindingCounts(task.findings);
  clear(hostEl);
  hostEl.append(el("div", { class: "ax-scroll" }, [
    el("div", { class: "ax-grid-stats" }, [
      statCard("任务状态", task.status || stats.engine_mode || "—"),
      statCard("确认发现", confirmedCount),
      statCard("关联资产", stats.assets ?? "—"),
      statCard("总 Token", totalTok)
    ]),
    sectionCard("目标（Goals）", asList(data?.goals?.goals || data?.goals)),
    sectionCard("操作约束（Constraints）", asList(data?.constraints?.constraints || data?.constraints)),
    sectionCard("测试范围（Scope）", asList(data?.scope?.scope || data?.scope)),
    sectionCard("任务级资产规则（只读）", asList(data?.intercept_rules?.rules || data?.intercept_rules)),
    sectionCard("按模型 Token 统计", asList(data?.tokens_by_model?.models || data?.tokens_by_model))
  ]));
}
function sumFindingCounts(counts) {
  if (typeof counts === "number") return counts;
  if (!counts || typeof counts !== "object") return 0;
  return (counts.critical || 0) + (counts.high || 0) + (counts.medium || 0) + (counts.low || 0);
}
function formatTokenTotal(tok) {
  if (!tok || typeof tok !== "object") return "—";
  const sum = Number(tok.input_tokens || 0) + Number(tok.output_tokens || 0);
  return sum > 0 ? sum.toLocaleString() : "0";
}
async function renderGraphTab(ctx, hostEl, taskId) {
  const data = await ctx.api.callMCP("xsec.artex.tasks.exploration-graph", { task_id: taskId });
  clear(hostEl);
  const svgWrap = renderExplorationGraph(data?.graph, (node) => {
    openDrawer(ctx.root, `探索节点 #${node.id}`, el("pre", { class: "ax-pre", text: safeJsonText(node) }));
  });
  hostEl.append(el("div", { class: "ax-scroll" }, [
    svgWrap,
    sectionCard(`待探索前沿（Frontier · ${asList(data?.frontier).length}）`, asList(data?.frontier))
  ]));
}
async function renderBroadcastTab(ctx, hostEl, taskId) {
  const state = { page: 1, query: "", kind: "" };
  clear(hostEl);
  const bar = el("div", { class: "ax-toolbar" });
  const body = el("div", { class: "ax-scroll" });
  hostEl.append(bar, body);
  async function load() {
    clear(body);
    const res = await ctx.api.callMCP("xsec.artex.tasks.broadcast.list", {
      task_id: taskId,
      page: state.page,
      size: 20,
      kinds: state.kind ? [state.kind] : void 0,
      query: state.query || void 0,
      order: "desc"
    });
    const items = asList(res?.items);
    if (items.length === 0) {
      body.append(renderEmpty("播报板暂无匹配节点"));
      return;
    }
    for (const item of items) {
      const nodeType = item.type || item.kind || "node";
      body.append(el("div", { class: "ax-card" }, [
        el("div", { class: "ax-card-title" }, [
          el("span", { text: `#${item.id} ${item.payload || item.summary || nodeType}` }),
          el("span", {}, [badge(nodeType, "accent"), " ", statusBadge(item.state)])
        ]),
        el("div", { class: "ax-row-sub", text: item.ts || item.created_at || "" })
      ]));
    }
  }
  const search = el("input", { class: "ax-input", style: "max-width:240px;", placeholder: "筛选播报关键词..." });
  const kindSel = el("select", { class: "ax-select", style: "max-width:140px;" }, [
    el("option", { value: "", text: "全部类型" }),
    ...["goal", "intent", "fact", "finding", "hint"].map((k) => el("option", { value: k, text: k }))
  ]);
  bar.append(
    search,
    kindSel,
    el("button", { class: "ax-btn is-primary", text: "筛选", onClick: () => {
      state.query = search.value;
      state.kind = kindSel.value;
      state.page = 1;
      void load();
    } }),
    el("button", { class: "ax-btn", text: "上一页", onClick: () => {
      if (state.page > 1) {
        state.page--;
        void load();
      }
    } }),
    el("button", { class: "ax-btn", text: "下一页", onClick: () => {
      state.page++;
      void load();
    } })
  );
  await load();
}
async function renderTaskFindingsTab(ctx, hostEl, taskId) {
  const res = await ctx.api.callMCP("xsec.artex.findings.list", { task_id: taskId, view: "flat", page: 1, limit: 50 });
  const items = asList(res?.items || res);
  clear(hostEl);
  hostEl.append(el("div", { class: "ax-scroll" }, [renderFindingsTable(ctx, items, taskId)]));
}
function renderFindingsTable(ctx, items, contextTaskId = "") {
  if (items.length === 0) return renderEmpty("暂无漏洞发现");
  const rows = items.map((f) => {
    const fid = String(f.finding_id ?? f.id ?? "");
    return el("tr", {}, [
      el("td", { text: `#${fid}` }),
      el("td", { text: f.name || f.vulnclass || "未命名发现" }),
      el("td", {}, [severityBadge(f.severity)]),
      el("td", {}, [statusBadge(f.status)]),
      el("td", { text: f.vulnclass || "—" }),
      el("td", {}, [
        el("div", { class: "ax-actions" }, [
          el("button", { class: "ax-btn", text: "详情/流量", onClick: () => openFindingDetailDrawer(ctx, fid, contextTaskId) }),
          el("button", { class: "ax-btn is-primary", text: "触发复测", onClick: () => triggerRetestAction(ctx, fid) })
        ])
      ])
    ]);
  });
  return el("table", { class: "ax-table" }, [
    el("thead", {}, [el("tr", {}, ["ID", "漏洞名称", "严重度", "状态", "类别", "操作"].map((h) => el("th", { text: h })))]),
    el("tbody", {}, rows)
  ]);
}
async function openFindingDetailDrawer(ctx, findingId, contextTaskId = "") {
  const data = await ctx.api.callMCP("xsec.artex.findings.detail", {
    finding_id: String(findingId),
    context_task_id: contextTaskId ? String(contextTaskId) : void 0
  });
  const f = data?.finding || {};
  const bindings = asList(data?.traffic?.bindings);
  const retests = asList(data?.retests?.retests || data?.retests);
  const body = el("div", {}, [
    el("div", { class: "ax-actions", style: "margin-bottom:10px;" }, [
      severityBadge(f.severity),
      statusBadge(f.status),
      el("button", { class: "ax-btn is-primary", text: "触发复测按钮", onClick: () => triggerRetestAction(ctx, findingId) }),
      el("button", {
        class: "ax-btn",
        text: "引用到 xSec 会话核验",
        onClick: async () => {
          await ctx.api.insertComposer(`请核验 ARTEX 漏洞 #${findingId}（${f.name || ""}，严重度 ${f.severity || ""}），检查其绑定流量证据并评估是否写入项目成果。`);
          showToast(ctx.root, "已插入 xSec 会话输入框");
        }
      })
    ]),
    el("div", { class: "ax-card" }, [
      el("div", { class: "ax-card-title", text: `绑定证据流量（${bindings.length}）` }),
      bindings.length === 0 ? renderEmpty("该发现未绑定原始流量快照") : el("div", {}, bindings.map(
        (b) => el("div", { class: "ax-row", onClick: () => openTrafficDrawer(ctx, { source: "finding_evidence", findingId, bindingId: b.id, contextTaskId }) }, [
          el("div", { class: "ax-row-title", text: `#${b.id} [${b.role || "evidence"}] ${b.snapshot?.method || ""} ${b.snapshot?.url || b.note || ""}`.trim() }),
          el("div", { class: "ax-row-sub", text: b.snapshot?.status ? `HTTP ${b.snapshot.status} · ${b.note || ""}`.trim() : b.note || "" })
        ])
      ))
    ]),
    sectionCard(`复测记录（${retests.length}）`, retests),
    el("div", { class: "ax-card" }, [
      el("div", { class: "ax-card-title", text: "漏洞详情与血缘链" }),
      el("pre", { class: "ax-pre", text: safeJsonText({ finding: f, lineage: data?.lineage }) })
    ])
  ]);
  openDrawer(ctx.root, `发现 #${findingId} · ${f.name || ""}`, body);
}
async function triggerRetestAction(ctx, findingId) {
  try {
    await ctx.api.callMCP("xsec.artex.retests.trigger", { finding_id: String(findingId), notes: "" });
    showToast(ctx.root, `已触发 ARTEX 漏洞 #${findingId} 原生复测任务`);
  } catch (err) {
    showToast(ctx.root, err instanceof Error ? err.message : String(err));
  }
}
function statCard(label, val) {
  return el("div", { class: "ax-stat" }, [
    el("div", { class: "ax-stat-label", text: label }),
    el("div", { class: "ax-stat-val", text: String(val) })
  ]);
}
function sectionCard(title, items) {
  return el("div", { class: "ax-card" }, [
    el("div", { class: "ax-card-title", text: title }),
    items.length === 0 ? el("div", { class: "ax-help", text: "暂无数据" }) : el("pre", { class: "ax-pre", text: safeJsonText(items) })
  ]);
}

// frontend-src/task-tabs-extra.js
async function renderRetestsTab(ctx, hostEl, taskId) {
  const data = await ctx.api.callMCP("xsec.artex.retests.list", { task_id: taskId });
  const active = asList(data?.active?.retests || data?.active);
  const items = asList(data?.items);
  clear(hostEl);
  const scroll = el("div", { class: "ax-scroll" });
  if (active.length > 0) {
    scroll.append(el("div", { class: "ax-card" }, [
      el("div", { class: "ax-card-title", text: `全局正在运行的复测（${active.length}）` }),
      el("pre", { class: "ax-pre", text: safeJsonText(active) })
    ]));
  }
  if (items.length === 0) {
    scroll.append(renderEmpty("当前任务暂无可复测的发现"));
  } else {
    for (const row of items) {
      const retests = asList(row?.retests?.retests || row?.retests);
      scroll.append(el("div", { class: "ax-card" }, [
        el("div", { class: "ax-card-title" }, [
          el("span", { text: `发现 #${row.finding_id} · ${row.finding?.name || ""}` }),
          el("button", { class: "ax-btn is-primary", text: "触发复测", onClick: () => triggerRetestAction(ctx, row.finding_id) })
        ]),
        retests.length === 0 ? el("div", { class: "ax-help", text: "尚未发起过复测" }) : el("pre", { class: "ax-pre", text: safeJsonText(retests) })
      ]));
    }
  }
  hostEl.append(scroll);
}
async function renderAssetsTab(ctx, hostEl, taskId) {
  const state = { dsl: "", type: "", offset: 0 };
  clear(hostEl);
  const bar = el("div", { class: "ax-toolbar" });
  const body = el("div", { class: "ax-scroll" });
  hostEl.append(bar, body);
  async function load() {
    clear(body);
    const res = await ctx.api.callMCP("xsec.artex.assets.list", {
      task_id: taskId,
      dsl: state.dsl || void 0,
      type: state.type || void 0,
      limit: 50,
      offset: state.offset,
      include_intent_assets: true
    });
    const list = asList(res?.assets?.assets || res?.assets);
    const counts = res?.counts || {};
    body.append(
      el("div", { class: "ax-actions", style: "margin-bottom:10px;" }, Object.entries(counts).map(([k, v]) => badge(`${k}: ${v}`, "accent"))),
      list.length === 0 ? renderEmpty("暂无匹配资产") : buildAssetsTable(list)
    );
  }
  const dslInput = el("input", { class: "ax-input", style: "max-width:260px;", placeholder: "输入 ARTEX 资产 DSL 检索..." });
  bar.append(
    dslInput,
    el("button", { class: "ax-btn is-primary", text: "检索", onClick: () => {
      state.dsl = dslInput.value;
      state.offset = 0;
      void load();
    } }),
    el("button", { class: "ax-btn", text: "上一页", onClick: () => {
      state.offset = Math.max(0, state.offset - 50);
      void load();
    } }),
    el("button", { class: "ax-btn", text: "下一页", onClick: () => {
      state.offset += 50;
      void load();
    } })
  );
  await load();
}
function formatAssetValue(a) {
  if (a.url) return a.method ? `${a.method} ${a.url}` : a.url;
  if (a.domain) return a.port ? `${a.domain}:${a.port}` : a.domain;
  if (a.ip) return a.port ? `${a.ip}:${a.port}` : a.ip;
  return a.app_name || a.service_name || a.root_domain || safeJsonText(a);
}
function buildAssetsTable(items) {
  const rows = items.map((a) => el("tr", {}, [
    el("td", { text: String(a.id ?? "—") }),
    el("td", {}, [badge(a.type || "asset")]),
    el("td", { text: formatAssetValue(a) }),
    el("td", { text: a.task_source_summary || a.task_source || "—" })
  ]));
  return el("table", { class: "ax-table" }, [
    el("thead", {}, [el("tr", {}, ["ID", "类型", "资产值", "来源"].map((h) => el("th", { text: h })))]),
    el("tbody", {}, rows)
  ]);
}
async function renderCoverageTab(ctx, hostEl, taskId) {
  const data = await ctx.api.callMCP("xsec.artex.tasks.coverage-graph", { task_id: taskId });
  const cov = data?.coverage || {};
  clear(hostEl);
  const svgBox = renderCoverageGraph(data?.graph, async (node) => {
    const assetId = extractNumericAssetId(node);
    if (!assetId) {
      openDrawer(ctx.root, `覆盖图节点 · ${node.label || node.key}`, el("pre", { class: "ax-pre", text: safeJsonText(node) }));
      return;
    }
    const detail = await ctx.api.callMCP("xsec.artex.tasks.coverage-graph", { task_id: taskId, asset_id: assetId });
    openDrawer(ctx.root, `资产 #${assetId} 覆盖反查`, el("pre", { class: "ax-pre", text: safeJsonText(detail?.asset_refs ?? node) }));
  });
  hostEl.append(el("div", { class: "ax-scroll" }, [
    el("div", { class: "ax-grid-stats" }, [
      el("div", { class: "ax-stat" }, [el("div", { class: "ax-stat-label", text: "覆盖率" }), el("div", { class: "ax-stat-val", text: cov.pct == null ? "—" : `${cov.pct}%` })]),
      el("div", { class: "ax-stat" }, [el("div", { class: "ax-stat-label", text: "已测 / 总数" }), el("div", { class: "ax-stat-val", text: `${cov.tested ?? 0} / ${cov.denominator ?? 0}` })])
    ]),
    svgBox
  ]));
}
function extractNumericAssetId(node) {
  if (typeof node?.asset_id === "number" && node.asset_id > 0) return node.asset_id;
  const match = String(node?.key || "").match(/^a:(\d+)$/);
  return match ? Number(match[1]) : 0;
}
async function renderInterceptTab(ctx, hostEl, taskId) {
  const data = await ctx.api.callMCP("xsec.artex.intercept.list", { task_id: taskId, page: 1, size: 30, include_pending: true });
  const rows = asList(data?.records?.items || data?.records);
  clear(hostEl);
  const scroll = el("div", { class: "ax-scroll" });
  if (rows.length === 0) {
    scroll.append(renderEmpty("该任务暂无拦截审批记录（只读视图）"));
  } else {
    const trs = rows.map((r) => el("tr", {}, [
      el("td", { text: `#${r.id}` }),
      el("td", { text: r.tool_name || "—" }),
      el("td", {}, [statusBadge(r.status)]),
      el("td", {}, [badge(r.decision_source || "rule")]),
      el("td", { text: r.reason || "—" }),
      el("td", {}, [
        el("button", { class: "ax-btn", text: "查看审计详情", onClick: () => openInterceptDetail(ctx, r.id, r.conversation_id) })
      ])
    ]));
    scroll.append(el("table", { class: "ax-table" }, [
      el("thead", {}, [el("tr", {}, ["ID", "工具", "裁决状态", "来源", "摘要", "操作（只读）"].map((h) => el("th", { text: h })))]),
      el("tbody", {}, trs)
    ]));
  }
  hostEl.append(scroll);
}
async function openInterceptDetail(ctx, recordId, conversationId) {
  const data = await ctx.api.callMCP("xsec.artex.intercept.detail", {
    record_id: Number(recordId),
    conversation_id: conversationId ? Number(conversationId) : void 0
  });
  openDrawer(ctx.root, `拦截审批审计详情 #${recordId}（只读）`, el("pre", { class: "ax-pre", text: safeJsonText(data) }));
}
async function renderReportTab(ctx, hostEl, taskId) {
  const data = await ctx.api.callMCP("xsec.artex.tasks.report-bundle", { task_id: taskId });
  clear(hostEl);
  hostEl.append(el("div", { class: "ax-scroll" }, [
    el("div", { class: "ax-card" }, [
      el("div", { class: "ax-card-title" }, [
        el("span", { text: `ARTEX 任务 #${taskId} 原生报告与核验证据` }),
        el("button", {
          class: "ax-btn is-primary",
          text: "交由 xSec 会话核验并出正式报告",
          onClick: async () => {
            await ctx.api.insertComposer(
              `ARTEX 任务 #${taskId} 已完成，请调用 artex_task_report_bundle(task_id="${taskId}") 与 artex_traffic_detail 逐条核验全部漏洞的原始流量证据和复测结论，将核验通过的发现写入 xsec_outcome_record，并调用 xsec_report_submit 生成正式 xSec 安全报告。`
            );
            showToast(ctx.root, "已将核验出报告指令插入 xSec 会话输入框");
          }
        })
      ]),
      el("pre", { class: "ax-pre", text: data?.artex_report_md || "暂无原生报告内容" })
    ])
  ]));
}

// frontend-src/global-views.js
var TASK_TABS = [
  { id: "sessions", label: "会话", render: renderSessionsTab },
  { id: "overview", label: "总览", render: renderOverviewTab },
  { id: "graph", label: "探索链路", render: renderGraphTab },
  { id: "broadcast", label: "播报板", render: renderBroadcastTab },
  { id: "findings", label: "发现", render: renderTaskFindingsTab },
  { id: "retests", label: "复测", render: renderRetestsTab },
  { id: "assets", label: "测试资产", render: renderAssetsTab },
  { id: "coverage", label: "资产覆盖图", render: renderCoverageTab },
  { id: "intercept", label: "拦截审批", render: renderInterceptTab },
  { id: "report", label: "报告", render: renderReportTab }
];
async function renderTasksWorkspace(ctx, hostEl) {
  const state = { onlyBound: false, tasks: [], boundSet: /* @__PURE__ */ new Set(), selectedId: "", activeTab: "overview" };
  clear(hostEl);
  const left = el("div", { class: "ax-pane-left" });
  const right = el("div", { class: "ax-pane-right" });
  hostEl.append(el("div", { class: "ax-split" }, [left, right]));
  async function refreshTasks() {
    const res = await ctx.api.callMCP("xsec.artex.tasks.list", { include_archives: false, include_meta: false });
    state.tasks = asList(res?.active_tasks?.tasks || res?.tasks);
    state.boundSet = new Set(asList(res?.project_bindings).map((b) => String(b.artex_task_id)));
    if (!state.selectedId && state.tasks.length > 0) state.selectedId = String(state.tasks[0].id);
    renderLeft();
    await renderRight();
  }
  function renderLeft() {
    clear(left);
    const visible = state.onlyBound ? state.tasks.filter((t) => state.boundSet.has(String(t.id))) : state.tasks;
    const bar = el("div", { class: "ax-toolbar" }, [
      el("button", { class: "ax-btn is-primary", text: "+ 下发任务", onClick: () => openCreateTaskDrawer(ctx, refreshTasks) }),
      el("button", {
        class: state.onlyBound ? "ax-btn is-primary" : "ax-btn",
        text: "本项目",
        onClick: () => {
          state.onlyBound = !state.onlyBound;
          renderLeft();
        }
      })
    ]);
    const list = el("div", { class: "ax-scroll" }, visible.length === 0 ? [renderEmpty("暂无 ARTEX 任务")] : visible.map((t) => {
      const tid = String(t.id);
      const isBound = state.boundSet.has(tid);
      return el("div", {
        class: tid === state.selectedId ? "ax-row is-selected" : "ax-row",
        onClick: () => {
          state.selectedId = tid;
          renderLeft();
          void renderRight();
        }
      }, [
        el("div", { class: "ax-row-title", text: `#${tid} ${t.name || t.description || "未命名任务"}` }),
        el("div", { class: "ax-row-sub" }, [statusBadge(t.status), isBound ? badge("本项目", "accent") : null])
      ]);
    }));
    left.append(bar, list);
  }
  async function renderRight() {
    clear(right);
    if (!state.selectedId) {
      right.append(renderEmpty("请在左侧选择或下发一个 ARTEX 任务"));
      return;
    }
    const isBound = state.boundSet.has(state.selectedId);
    const header = el("div", { class: "ax-toolbar" }, [
      el("strong", { text: `任务 #${state.selectedId}`, style: "flex:1;" }),
      el("button", {
        class: "ax-btn",
        text: isBound ? "解除项目绑定" : "绑定到当前项目",
        onClick: async () => {
          await ctx.api.callMCP("xsec.artex.project-tasks.bind", { task_id: state.selectedId, action: isBound ? "unbind" : "bind" });
          await refreshTasks();
        }
      })
    ]);
    const tabBar = el("div", { class: "ax-tabs" }, TASK_TABS.map(
      (tab) => el("button", {
        class: tab.id === state.activeTab ? "ax-tab is-active" : "ax-tab",
        text: tab.label,
        onClick: () => {
          state.activeTab = tab.id;
          void renderRight();
        }
      })
    ));
    const tabBody = el("div", { style: "flex:1;min-height:0;display:flex;flex-direction:column;overflow:hidden;" });
    right.append(header, tabBar, tabBody);
    const current = TASK_TABS.find((t) => t.id === state.activeTab) || TASK_TABS[0];
    try {
      await current.render(ctx, tabBody, state.selectedId);
    } catch (err) {
      clear(tabBody);
      tabBody.append(renderErrorBox(err instanceof Error ? err.message : String(err), renderRight));
    }
  }
  await refreshTasks();
}
function openCreateTaskDrawer(ctx, onCreated) {
  const nameIn = el("input", { class: "ax-input", placeholder: "例如：内网门户授权渗透评估" });
  const goalIn = el("input", { class: "ax-input", placeholder: "例如：核查登录鉴权、IDOR 与未授权 API" });
  const descIn = el("textarea", { class: "ax-textarea", placeholder: "写明客户授权目标地址、测试账号与操作边界..." });
  let closeDrawer = () => {
  };
  const submitBtn = el("button", {
    class: "ax-btn is-primary",
    text: "确认下发给 ARTEX",
    onClick: async () => {
      submitBtn.disabled = true;
      try {
        await ctx.api.callMCP("xsec.artex.tasks.create", {
          name: nameIn.value.trim(),
          goal: goalIn.value.trim(),
          description: descIn.value.trim(),
          coverage_enabled: true
        });
        showToast(ctx.root, "已向 ARTEX 下发任务并自动绑定到当前项目");
        closeDrawer();
        await onCreated();
      } catch (err) {
        showToast(ctx.root, err instanceof Error ? err.message : String(err));
      } finally {
        submitBtn.disabled = false;
      }
    }
  });
  closeDrawer = openDrawer(ctx.root, "下发 ARTEX 测试任务", el("div", {}, [
    el("div", { class: "ax-field" }, [el("label", { text: "任务名称" }), nameIn]),
    el("div", { class: "ax-field" }, [el("label", { text: "测试目标（Goal）" }), goalIn]),
    el("div", { class: "ax-field" }, [el("label", { text: "授权范围与背景说明（Description）" }), descIn]),
    submitBtn
  ]));
}
async function renderGlobalConversations(ctx, hostEl) {
  const data = await ctx.api.callMCP("xsec.artex.conversations.list", { include_agents: true });
  const convs = asList(data?.conversations?.conversations || data?.conversations);
  const agents = asList(data?.agents?.agents || data?.agents);
  const defaultAgent = agents.find((a) => a.key === "auto")?.key || agents[0]?.key || "auto";
  let activeId = convs[0]?.id || 0;
  let selectedAgent = defaultAgent;
  clear(hostEl);
  const left = el("div", { class: "ax-pane-left" });
  const right = el("div", { class: "ax-pane-right" });
  hostEl.append(el("div", { class: "ax-split" }, [left, right]));
  function renderLeft() {
    clear(left);
    const bar = el("div", { class: "ax-toolbar" }, [
      el("button", { class: "ax-btn is-primary", text: "+ 新建对话", onClick: () => {
        activeId = 0;
        renderLeft();
        void loadMsgs();
      } })
    ]);
    const list = el("div", { class: "ax-scroll" }, convs.length === 0 ? [renderEmpty("暂无全局对话")] : convs.map(
      (c) => el("div", {
        class: c.id === activeId ? "ax-row is-selected" : "ax-row",
        onClick: () => {
          activeId = c.id;
          renderLeft();
          void loadMsgs();
        }
      }, [el("div", { class: "ax-row-title", text: c.title || `对话 #${c.id}` }), el("div", { class: "ax-row-sub", text: c.agent_key || "" })])
    ));
    left.append(bar, list);
  }
  async function loadMsgs() {
    clear(right);
    const scroll = el("div", { class: "ax-scroll" });
    if (activeId > 0) {
      const res = await ctx.api.callMCP("xsec.artex.conversations.messages", { conversation_id: activeId, limit: 80 });
      const items = asList(res?.items);
      if (items.length === 0) scroll.append(renderEmpty("该对话暂无消息"));
      for (const m of items) {
        scroll.append(el("div", { class: "ax-card" }, [
          el("div", { class: "ax-card-title", text: `#${m.seq ?? ""} ${m.kind || ""}` }),
          el("div", { text: m.summary || safeJsonText(m) })
        ]));
      }
    } else {
      scroll.append(renderEmpty(`选择 Agent（当前：${selectedAgent}）并输入首条消息新建 ARTEX 对话`));
    }
    const agentSel = activeId === 0 && agents.length > 0 ? el("select", {
      class: "ax-select",
      style: "max-width:140px;",
      onChange: (e) => {
        selectedAgent = e.target.value;
      }
    }, agents.map((a) => el("option", { value: a.key, text: a.name || a.key, selected: a.key === selectedAgent }))) : null;
    const input = el("input", { class: "ax-input", placeholder: "输入消息（支持 @task 引用关联任务）..." });
    const sendBtn = el("button", {
      class: "ax-btn is-primary",
      text: "发送",
      onClick: async () => {
        const msg = input.value.trim();
        if (!msg) return;
        const sent = await ctx.api.callMCP("xsec.artex.conversations.send", {
          conversation_id: activeId || void 0,
          agent_key: activeId ? void 0 : selectedAgent,
          message: msg
        });
        input.value = "";
        if (sent?.conversation_id) activeId = Number(sent.conversation_id);
        await loadMsgs();
      }
    });
    right.append(scroll, el("div", { class: "ax-composer" }, [agentSel, input, sendBtn]));
  }
  renderLeft();
  await loadMsgs();
}
async function renderGlobalFindings(ctx, hostEl) {
  const state = { view: "flat", query: "", severity: "" };
  clear(hostEl);
  const bar = el("div", { class: "ax-toolbar" });
  const body = el("div", { class: "ax-scroll" });
  hostEl.append(bar, body);
  async function load() {
    clear(body);
    const res = await ctx.api.callMCP("xsec.artex.findings.list", {
      view: state.view,
      query: state.query || void 0,
      severity: state.severity || void 0,
      page: 1,
      limit: 50
    });
    if (state.view === "flat") {
      body.append(renderFindingsTable(ctx, asList(res?.items || res), ""));
    } else {
      body.append(el("pre", { class: "ax-pre", text: safeJsonText(res) }));
    }
  }
  const viewSel = el("select", { class: "ax-select", style: "max-width:140px;" }, [
    el("option", { value: "flat", text: "平铺列表" }),
    el("option", { value: "groups", text: "按漏洞分组" }),
    el("option", { value: "asset_tree", text: "按资产树" }),
    el("option", { value: "stats", text: "全局统计" })
  ]);
  const qIn = el("input", { class: "ax-input", style: "max-width:220px;", placeholder: "搜索漏洞关键词..." });
  bar.append(
    viewSel,
    qIn,
    el("button", { class: "ax-btn is-primary", text: "查询", onClick: () => {
      state.view = viewSel.value;
      state.query = qIn.value;
      void load();
    } })
  );
  await load();
}
async function renderGlobalTraffic(ctx, hostEl) {
  const state = { host: "", method: "", query: "", page: 0 };
  clear(hostEl);
  const bar = el("div", { class: "ax-toolbar" });
  const body = el("div", { class: "ax-scroll" });
  hostEl.append(bar, body);
  async function load() {
    clear(body);
    const res = await ctx.api.callMCP("xsec.artex.traffic.list", {
      page: state.page,
      size: 50,
      host: state.host || void 0,
      method: state.method || void 0,
      query: state.query || void 0,
      include_hosts: true
    });
    const items = asList(res?.traffic?.items || res?.traffic?.exchanges || res?.traffic);
    if (items.length === 0) {
      body.append(renderEmpty("暂无匹配流量记录"));
      return;
    }
    const rows = items.map((t) => el("tr", { style: "cursor:pointer;", onClick: () => openTrafficDrawer(ctx, { source: "proxy", exchangeId: t.id }) }, [
      el("td", { text: String(t.id ?? "—") }),
      el("td", {}, [badge(t.method || "GET", "accent")]),
      el("td", { text: String(t.status ?? "—") }),
      el("td", { text: t.host || "—" }),
      el("td", { text: t.path || t.url || "—" })
    ]));
    body.append(el("table", { class: "ax-table" }, [
      el("thead", {}, [el("tr", {}, ["ID", "方法", "状态", "Host", "路径"].map((h) => el("th", { text: h })))]),
      el("tbody", {}, rows)
    ]));
  }
  const hostIn = el("input", { class: "ax-input", style: "max-width:180px;", placeholder: "Host 过滤..." });
  const qIn = el("input", { class: "ax-input", style: "max-width:200px;", placeholder: "路径/关键词..." });
  bar.append(
    hostIn,
    qIn,
    el("button", { class: "ax-btn is-primary", text: "检索流量", onClick: () => {
      state.host = hostIn.value;
      state.query = qIn.value;
      state.page = 0;
      void load();
    } })
  );
  await load();
}

// frontend-src/index.js
var PRIMARY_VIEWS = [
  { id: "tasks", label: "任务中心", render: renderTasksWorkspace },
  { id: "conversations", label: "全局对话", render: renderGlobalConversations },
  { id: "findings", label: "全局发现", render: renderGlobalFindings },
  { id: "traffic", label: "流量检索", render: renderGlobalTraffic }
];
export function activate(host) {
  console.info("artex.frontend.activate", { apiVersion: host?.apiVersion });
  const api = createHostAPI(host);
  return {
    async mount(root, context) {
      injectStyles();
      clear(root);
      console.info("artex.frontend.mount", { kind: context?.kind || "workspace-tool" });
      if (context?.kind === "settings-page") {
        mountSettingsView(root, api);
        return;
      }
      mountWorkspaceApp(root, api);
    },
    dispose() {
      console.debug("artex.frontend.dispose");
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
function mountWorkspaceApp(root, api) {
  const ctx = { root, api };
  const state = { primary: "tasks", maximized: false, diag: null, diagError: "" };
  const shell = el("div", { class: "ax-shell" });
  const topbar = el("div", { class: "ax-topbar" });
  const segbar = el("div", { class: "ax-segbar" });
  const body = el("div", { class: "ax-body" });
  shell.append(topbar, segbar, body);
  root.append(shell);
  async function loadDiag() {
    state.diagError = "";
    try {
      state.diag = await api.callMCP("xsec.artex.diagnostics", {});
    } catch (err) {
      state.diag = null;
      state.diagError = err instanceof Error ? err.message : String(err);
    }
    renderTopbar();
  }
  async function loadView() {
    renderSegbar();
    clear(body);
    if (state.diagError) {
      body.append(renderErrorBox(state.diagError, () => {
        void reloadAll();
      }));
      return;
    }
    const view = PRIMARY_VIEWS.find((v) => v.id === state.primary) || PRIMARY_VIEWS[0];
    try {
      await view.render(ctx, body);
    } catch (err) {
      clear(body);
      body.append(renderErrorBox(err instanceof Error ? err.message : String(err), loadView));
    }
  }
  async function reloadAll() {
    await loadDiag();
    await loadView();
  }
  function renderTopbar() {
    clear(topbar);
    const ok = Boolean(state.diag?.health?.ok);
    const dotClass = ok ? "ax-dot is-ok" : state.diagError ? "ax-dot is-err" : "ax-dot";
    const metaText = ok ? `${state.diag.base_url} · v${state.diag.health?.version || "dev"}${state.diag.allow_remote_endpoint ? " · 远端已解锁" : " · 仅本机回环"}` : state.diagError || "未连接";
    topbar.append(
      el("div", { class: "ax-brand" }, [el("span", { class: dotClass }), el("span", { text: "ARTEX 协同" }), el("span", { class: "ax-meta", text: metaText })]),
      el("div", { class: "ax-actions" }, [
        el("button", { class: "ax-btn", text: "刷新", onClick: () => {
          void reloadAll();
        } }),
        el("button", {
          class: "ax-btn",
          text: state.maximized ? "退出全屏" : "专注全屏",
          onClick: async () => {
            state.maximized = !state.maximized;
            await api.setMaximized(state.maximized);
            renderTopbar();
          }
        })
      ])
    );
  }
  function renderSegbar() {
    clear(segbar);
    for (const v of PRIMARY_VIEWS) {
      segbar.append(el("button", {
        class: v.id === state.primary ? "ax-seg is-active" : "ax-seg",
        text: v.label,
        onClick: () => {
          state.primary = v.id;
          void loadView();
        }
      }));
    }
  }
  void reloadAll();
}
