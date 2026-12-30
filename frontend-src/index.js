import { mountWorkspace } from "./app.js";
import { createHostAPI } from "./rpc.js";
import { mountSettingsView } from "./settings-view.js";
import { styles } from "./styles.js";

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
