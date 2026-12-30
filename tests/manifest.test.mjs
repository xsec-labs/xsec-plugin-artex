import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const manifest = JSON.parse(readFileSync(join(root, "plugin.json"), "utf8"));
const ext = manifest.extensions["com.xsec.desktop"];

test("plugin.json declares ARTEX MCP tools with zero intercept-decide intervention", () => {
  const tools = Object.values(ext.contributes.agentTools);
  for (const t of tools) {
    assert.equal(t.mcpServer, "artex");
    assert.equal(t.mcpTool.includes("decide"), false);
    assert.equal(t.mcpTool.includes("intent_control"), false);
  }
});

test("frontendApi methods are strictly lowercase for Desktop webbridge compatibility", () => {
  const methods = Object.keys(ext.frontendApi.methods);
  assert.ok(methods.length > 0);
  for (const name of methods) {
    assert.match(name, /^[a-z][a-z0-9._-]{0,127}$/, `method ${name} must be lowercase`);
  }
});

// Desktop starts an MCP server only when every slot it declares is filled, so a second, optional slot would keep it
// from ever starting.
test("credentialSlots declare a single required credential slot with secrets.own.read", () => {
  assert.ok(ext.permissions["secrets.own.read"]);
  assert.ok(ext.permissions["secrets.own.write"]);
  assert.deepEqual(Object.keys(ext.credentialSlots), ["artex-admin-password"]);
  assert.equal(ext.credentialSlots["artex-admin-password"].inject.name, "XSEC_ARTEX_ADMIN_PASSWORD");
});
