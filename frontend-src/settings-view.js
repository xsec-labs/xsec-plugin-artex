import { CONFIG_KEYS, SECRET_SLOTS } from "./rpc.js";
import { badge, clear, el, renderErrorBox, showToast } from "./dom.js";

const DEFAULT_BASE_URL = "http://127.0.0.1:8787";
const DEFAULT_TIMEOUT = 30;

export function mountSettingsView(root, api) {
  const state = {
    loaded: false,
    saving: false,
    error: "",
    baseUrl: DEFAULT_BASE_URL,
    allowRemote: false,
    timeoutSeconds: DEFAULT_TIMEOUT,
    slots: { [SECRET_SLOTS.adminPassword]: false, [SECRET_SLOTS.bearerToken]: false },
  };

  async function load() {
    state.error = "";
    render();
    try {
      const [cfgRes, secRes] = await Promise.all([
        api.getConfigMany([CONFIG_KEYS.baseUrl, CONFIG_KEYS.allowRemote, CONFIG_KEYS.timeoutSeconds]),
        api.getSecretStatus([SECRET_SLOTS.adminPassword, SECRET_SLOTS.bearerToken]),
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
      for (const s of secRes?.slots || []) {
        state.slots[s.slot] = Boolean(s.configured);
      }
      state.loaded = true;
    } catch (err) {
      state.error = err instanceof Error ? err.message : String(err);
    }
    render();
  }

  async function saveConfig() {
    state.saving = true;
    state.error = "";
    render();
    try {
      await api.setConfig(CONFIG_KEYS.baseUrl, state.baseUrl.trim() || DEFAULT_BASE_URL);
      await api.setConfig(CONFIG_KEYS.allowRemote, Boolean(state.allowRemote));
      await api.setConfig(CONFIG_KEYS.timeoutSeconds, Number(state.timeoutSeconds) || DEFAULT_TIMEOUT);
      showToast(root, "ARTEX 连接配置已保存（对下一次请求立即生效）");
    } catch (err) {
      state.error = err instanceof Error ? err.message : String(err);
    } finally {
      state.saving = false;
      render();
    }
  }

  async function submitSecret(slot, inputEl) {
    const val = inputEl.value.trim();
    if (!val) return;
    state.saving = true;
    state.error = "";
    render();
    try {
      await api.setSecret(slot, val);
      inputEl.value = "";
      state.slots[slot] = true;
      showToast(root, "凭据已写入系统密钥库（重启或下一次 Sidecar 启动生效）");
    } catch (err) {
      state.error = err instanceof Error ? err.message : String(err);
    } finally {
      state.saving = false;
      render();
    }
  }

  async function clearSecret(slot) {
    state.saving = true;
    state.error = "";
    render();
    try {
      await api.deleteSecret(slot);
      state.slots[slot] = false;
      showToast(root, "已清除该凭据槽");
    } catch (err) {
      state.error = err instanceof Error ? err.message : String(err);
    } finally {
      state.saving = false;
      render();
    }
  }

  function renderSecretRow(label, slot, placeholder) {
    const input = el("input", { class: "ax-input", type: "password", placeholder, disabled: !state.loaded || state.saving });
    const configured = Boolean(state.slots[slot]);
    return el("div", { class: "ax-field" }, [
      el("label", {}, [label, " ", badge(configured ? "已配置" : "未配置", configured ? "ok" : "warn")]),
      el("div", { style: "display:flex;gap:8px;align-items:center;" }, [
        input,
        el("button", { class: "ax-btn is-primary", text: "写入密钥库", disabled: !state.loaded || state.saving, onClick: () => submitSecret(slot, input) }),
        el("button", { class: "ax-btn", text: "清除", disabled: !state.loaded || state.saving || !configured, onClick: () => clearSecret(slot) }),
      ]),
    ]);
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
        renderSecretRow("管理员密码（自动调用 /api/auth/login 换取 JWT）", SECRET_SLOTS.adminPassword, "输入 ARTEX 管理员密码"),
        renderSecretRow("Bearer Token（可选，优先于管理员密码）", SECRET_SLOTS.bearerToken, "粘贴已签发的 JWT Token"),
        el("div", { class: "ax-help", text: "凭据仅写入本机系统密钥库并以环境变量注入 Sidecar，界面不回显明文；变更后对下次 Sidecar 启动生效。" }),
      ]),
    ]);
    root.append(wrap);
  }

  void load();
}
