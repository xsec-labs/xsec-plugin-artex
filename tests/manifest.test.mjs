import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { CREDENTIAL_SLOT } from "../frontend-src/rpc.js";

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

// Desktop starts an MCP server only when every slot it declares is filled. The password and the token are
// alternatives, so two slots would keep the server from ever starting for someone who has only one of them.
test("one credential slot holds the password or the token", () => {
  assert.ok(ext.permissions["secrets.own.read"]);
  assert.ok(ext.permissions["secrets.own.write"]);
  assert.deepEqual(Object.keys(ext.credentialSlots), [CREDENTIAL_SLOT]);
});
