import { CONFIG_KEYS, CREDENTIAL_SLOT } from "./rpc.js";
import { badge, clear, el, renderErrorBox, showToast } from "./dom.js";

const DEFAULT_BASE_URL = "http://127.0.0.1:8787";
const DEFAULT_TIMEOUT = 30;
const AUTH_MODES = {
  password: { label: "管理员密码（自动登录并续期）", placeholder: "输入 ARTEX 管理员密码" },
  bearer: { label: "Bearer Token（已签发的 JWT）", placeholder: "粘贴已签发的 JWT" },
};

export function mountSettingsView(root, api) {
  const state = {
    loaded: false,
    saving: false,
    error: "",
    baseUrl: DEFAULT_BASE_URL,
    allowRemote: false,
    timeoutSeconds: DEFAULT_TIMEOUT,
    authMode: "password",
    credentialConfigured: false,
  };

  async function load() {
    state.error = "";
    render();
    try {
      const [cfgRes, secRes] = await Promise.all([
        api.getConfigMany([CONFIG_KEYS.baseUrl, CONFIG_KEYS.allowRemote, CONFIG_KEYS.timeoutSeconds, CONFIG_KEYS.authMode]),
        api.getSecretStatus([CREDENTIAL_SLOT]),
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
      class: "ax-input", disabled: busy,
      onChange: (e) => { state.authMode = e.target.value; render(); },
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
          el("button", { class: "ax-btn", text: "清除", disabled: busy || !configured, onClick: clearCredential }),
        ]),
      ]),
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
            class: "ax-input", value: state.baseUrl, disabled: !state.loaded || state.saving,
            placeholder: DEFAULT_BASE_URL, onInput: (e) => { state.baseUrl = e.target.value; },
          }),
          el("div", { class: "ax-help", text: "本地部署默认 http://127.0.0.1:8787；保存后对下一次请求立即生效。" }),
        ]),
        el("div", { class: "ax-field" }, [
          el("label", { text: "单次请求超时（秒，5–120）" }),
          el("input", {
            class: "ax-input", type: "number", min: 5, max: 120, value: String(state.timeoutSeconds),
            disabled: !state.loaded || state.saving, onInput: (e) => { state.timeoutSeconds = Number(e.target.value); },
          }),
        ]),
        el("div", { class: "ax-field" }, [
          el("label", { style: "display:flex;align-items:center;gap:8px;cursor:pointer;" }, [
            el("input", {
              type: "checkbox", checked: state.allowRemote, disabled: !state.loaded || state.saving,
              onChange: (e) => { state.allowRemote = e.target.checked; },
            }),
            "允许连接非本机 ARTEX 实例（关闭时强制仅允许 127.0.0.1 / localhost）",
          ]),
        ]),
        el("button", { class: "ax-btn is-primary", text: state.saving ? "保存中..." : "保存连接配置", disabled: !state.loaded || state.saving, onClick: saveConfig }),
      ]),
      el("div", { class: "ax-card" }, [
        el("div", { class: "ax-card-title", text: "ARTEX 鉴权凭据（系统密钥库）" }),
        ...renderCredentialFields(),
        el("div", { class: "ax-help", text: "凭据只存进本机系统密钥库，界面不回显。改过凭据后如果提示需要重试，请在「插件」页对 ARTEX 协同点一次重试。" }),
      ]),
    ]);
    root.append(wrap);
  }

  void load();
}
