export const CONFIG_KEYS = {
  baseUrl: "artex.base_url",
  allowRemote: "artex.allow_remote_endpoint",
  timeoutSeconds: "artex.request_timeout_seconds",
  authMode: "artex.auth_mode",
};

// Desktop starts the MCP server only when every declared slot is filled, so the password and the token share one.
export const CREDENTIAL_SLOT = "artex-credential";

export function createHostAPI(host) {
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
    deleteSecret: (slot) => callHost("host.secrets.delete", { slot }),
  };
}

export function unwrapMCPResult(raw, method) {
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
  return content
    .filter((item) => item && typeof item.text === "string")
    .map((item) => item.text)
    .join("\n")
    .trim();
}
