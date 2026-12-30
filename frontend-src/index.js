import { styles } from "./styles.js";
import { createHostAPI } from "./rpc.js";
import { clear, el, renderErrorBox } from "./dom.js";
import { mountSettingsView } from "./settings-view.js";
import { renderGlobalConversations, renderGlobalFindings, renderGlobalTraffic, renderTasksWorkspace } from "./global-views.js";

const PRIMARY_VIEWS = [
  { id: "tasks", label: "任务中心", render: renderTasksWorkspace },
  { id: "conversations", label: "全局对话", render: renderGlobalConversations },
  { id: "findings", label: "全局发现", render: renderGlobalFindings },
  { id: "traffic", label: "流量检索", render: renderGlobalTraffic },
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
    },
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
      body.append(renderErrorBox(state.diagError, () => { void reloadAll(); }));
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
    const dotClass = ok ? "ax-dot is-ok" : (state.diagError ? "ax-dot is-err" : "ax-dot");
    const metaText = ok
      ? `${state.diag.base_url} · v${state.diag.health?.version || "dev"}${state.diag.allow_remote_endpoint ? " · 远端已解锁" : " · 仅本机回环"}`
      : (state.diagError || "未连接");
    topbar.append(
      el("div", { class: "ax-brand" }, [el("span", { class: dotClass }), el("span", { text: "ARTEX 协同" }), el("span", { class: "ax-meta", text: metaText })]),
      el("div", { class: "ax-actions" }, [
        el("button", { class: "ax-btn", text: "刷新", onClick: () => { void reloadAll(); } }),
        el("button", {
          class: "ax-btn", text: state.maximized ? "退出全屏" : "专注全屏",
          onClick: async () => {
            state.maximized = !state.maximized;
            await api.setMaximized(state.maximized);
            renderTopbar();
          },
        }),
      ]),
    );
  }

  function renderSegbar() {
    clear(segbar);
    for (const v of PRIMARY_VIEWS) {
      segbar.append(el("button", {
        class: v.id === state.primary ? "ax-seg is-active" : "ax-seg", text: v.label,
        onClick: () => { state.primary = v.id; void loadView(); },
      }));
    }
  }

  void reloadAll();
}
