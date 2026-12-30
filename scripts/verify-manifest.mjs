import { readFileSync, existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const manifest = JSON.parse(readFileSync(join(root, "plugin.json"), "utf8"));
const codexManifest = JSON.parse(readFileSync(join(root, ".codex-plugin/plugin.json"), "utf8"));
const mcp = JSON.parse(readFileSync(join(root, "mcp.json"), "utf8"));
const ext = manifest.extensions?.["com.xsec.desktop"];

function assert(cond, msg) {
  if (!cond) {
    throw new Error(`manifest verify failed: ${msg}`);
  }
}

assert(manifest.name === "com.xsec.artex", "plugin name must be com.xsec.artex");
assert(codexManifest.name === manifest.name, ".codex-plugin name must match plugin.json");
assert(codexManifest.version === manifest.version, ".codex-plugin version must match plugin.json");
assert(ext?.schemaVersion === 3, "desktop extension schemaVersion must be 3");
assert(Boolean(mcp.mcpServers?.artex), "mcp.json must declare artex server");

const frontendPath = join(root, ext.entrypoints.frontend);
assert(existsSync(frontendPath), "built frontend entrypoint is missing");
const frontendSrc = readFileSync(frontendPath, "utf8");
assert(frontendSrc.includes("export function activate(host) {"), "frontend must export function activate(host)");
assert(existsSync(join(root, "skills/artex/SKILL.md")), "skills/artex/SKILL.md is required");

const perms = new Set(Object.keys(ext.permissions || {}));
for (const [method, decl] of Object.entries(ext.frontendApi?.methods || {})) {
  assert(perms.has(decl.capability), `frontendApi.${method} capability ${decl.capability} not in permissions`);
}
for (const [id, tool] of Object.entries(ext.contributes?.agentTools || {})) {
  assert(perms.has(tool.permission), `agentTools.${id} permission ${tool.permission} not in permissions`);
  assert(!tool.mcpTool.includes("decide"), `forbidden intercept decide tool declared: ${tool.mcpTool}`);
}
console.log(`Verified com.xsec.artex v${manifest.version} (${Object.keys(ext.contributes.agentTools).length} agent tools)`);
