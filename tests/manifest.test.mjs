import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const manifest = JSON.parse(readFileSync(join(root, "plugin.json"), "utf8"));
const ext = manifest.extensions["com.xsec.desktop"];

test("plugin.json declares 25 ARTEX MCP tools with zero intercept-decide intervention", () => {
  const tools = Object.values(ext.contributes.agentTools);
  assert.equal(tools.length, 25);
  for (const t of tools) {
    assert.equal(t.mcpServer, "artex");
    assert.equal(t.mcpTool.includes("decide"), false);
    assert.equal(t.mcpTool.includes("intent_control"), false);
  }
});

test("credentialSlots declare admin password and bearer token with secrets.own.read", () => {
  assert.ok(ext.permissions["secrets.own.read"]);
  assert.ok(ext.permissions["secrets.own.write"]);
  assert.equal(ext.credentialSlots["artex-admin-password"].inject.name, "XSEC_ARTEX_ADMIN_PASSWORD");
  assert.equal(ext.credentialSlots["artex-bearer-token"].inject.name, "XSEC_ARTEX_BEARER_TOKEN");
});
