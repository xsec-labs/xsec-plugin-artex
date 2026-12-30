import { badge, button, el, showToast, withBusy } from "./dom.js";
import { errorLine } from "./errors.js";
import { errorState } from "./region.js";
import { CONFIG_KEYS, CREDENTIAL_SLOT } from "./rpc.js";

const DEFAULT_BASE_URL = "http://127.0.0.1:8787";
const DEFAULT_TIMEOUT = 30;
const TIMEOUT_RANGE = [5, 120];

export function mountSettingsView(root, api) {
  const page = el("div", { class: "ax-settings" });
  root.append(page);

  async function load() {
    page.replaceChildren(el("h1", { text: "ARTEX 协同" }), el("div", { class: "ax-skeleton", role: "status", "aria-label": "正在加载" }, [el("div"), el("div"), el("div")]));
    try {
      // 逐项用 host.config.get：现在的稳定版会拒绝页面调用带大写字母的方法名（如 host.config.getMany）。
      const keys = Object.values(CONFIG_KEYS);
      const [secrets, ...values] = await Promise.all([api.getSecretStatus([CREDENTIAL_SLOT]), ...keys.map((key) => api.getConfig(key))]);
      render(Object.fromEntries(keys.map((key, index) => [key, values[index]?.found ? values[index].value : undefined])), Boolean(secrets?.slots?.find((s) => s.slot === CREDENTIAL_SLOT)?.configured));
    } catch (err) {
      // 读不到已有设置时不给编辑，免得把默认值当成用户的设置存回去。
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
        row("ax-timeout", `请求超时（${TIMEOUT_RANGE.join("–")} 秒）`, timeout),
      ]),
      el("section", { class: "ax-card" }, [
        el("h2", {}, ["登录 ARTEX", secretState]),
        row("ax-secret", "凭据", secret, "存进系统密钥库，不会再显示出来"),
      ]),
      error,
      el("div", { class: "ax-form-actions" }, [configured ? remove : null, el("span", { class: "ax-spacer" }), save]),
    );
  }

  void load();
  return { dispose() {} };
}

function row(id, label, control, hint = "") {
  if (hint) control.setAttribute("aria-describedby", `${id}-hint`);
  return el("div", { class: "ax-pref" }, [
    el("div", {}, [el("label", { for: id, text: label }), hint && el("div", { class: "ax-muted", id: `${id}-hint`, text: hint })]),
    control,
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

export function isLoopback(hostname) {
  const host = hostname.toLowerCase().replace(/^\[|\]$/g, "");
  return host === "localhost" || host === "::1" || /^127(\.\d{1,3}){3}$/.test(host);
}
