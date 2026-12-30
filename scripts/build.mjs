import { build } from "esbuild";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname } from "node:path";
import { fileURLToPath } from "node:url";

const pluginRoot = new URL("../", import.meta.url);
const frontendOutput = fileURLToPath(new URL("com.xsec.desktop/frontend/index.js", pluginRoot));
const ACTIVATION = "function activate(host) {";
const EXPORT_LIST = /\nexport \{\n  activate\n\};\n?$/;

await mkdir(dirname(frontendOutput), { recursive: true });

await build({
  absWorkingDir: fileURLToPath(pluginRoot),
  bundle: true,
  charset: "utf8",
  entryPoints: [fileURLToPath(new URL("frontend-src/index.js", pluginRoot))],
  format: "esm",
  legalComments: "none",
  outfile: frontendOutput,
  target: "es2022",
});

const bundle = await readFile(frontendOutput, "utf8");
if (!EXPORT_LIST.test(bundle) || bundle.split(ACTIVATION).length !== 2) {
  throw new Error("Expected one generated activate(host) function and trailing export list");
}
const frontend = bundle.replace(EXPORT_LIST, "\n").replace(ACTIVATION, `export ${ACTIVATION}`);
await writeFile(frontendOutput, `${frontend.trimEnd()}\n`, "utf8");
console.log(`Built ${frontendOutput} (${Buffer.byteLength(frontend, "utf8")} bytes)`);
