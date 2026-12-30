// 用无头 Chrome 跑 cases.js 里的操作流程，有用例失败就以 1 退出。
// 需要 Chrome 或 Chromium，CHROME_BIN 可指定路径；先 pnpm run build。
//
//   node tests/frontend-ui/run.mjs            跑全部用例
//   node tests/frontend-ui/run.mjs --serve    只起本地服务，在自己的浏览器里看界面
import { spawn } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync } from "node:fs";
import { rm } from "node:fs/promises";
import { createServer } from "node:http";
import { tmpdir } from "node:os";
import { extname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = fileURLToPath(new URL(".", import.meta.url));
const FILES = {
  "/page.html": join(here, "page.html"),
  "/cases.js": join(here, "cases.js"),
  "/fake-host.js": join(here, "fake-host.js"),
  "/frontend.js": join(here, "../../com.xsec.desktop/frontend/index.js"),
};
const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8" };
const CHROME = [
  process.env.CHROME_BIN, "/usr/bin/google-chrome", "/usr/bin/google-chrome-stable", "/usr/bin/chromium", "/usr/bin/chromium-browser",
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
].find((path) => path && existsSync(path));

let report;
const reported = new Promise((resolve) => { report = resolve; });
const server = createServer(async (request, response) => {
  const { pathname } = new URL(request.url, "http://127.0.0.1");
  if (pathname === "/result" && request.method === "POST") {
    let body = "";
    for await (const chunk of request) body += chunk;
    response.end();
    report(JSON.parse(body));
    return;
  }
  const file = FILES[pathname];
  if (!file) return response.writeHead(404).end();
  response.writeHead(200, { "content-type": TYPES[extname(file)], "cache-control": "no-store" }).end(readFileSync(file));
});
await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
const base = `http://127.0.0.1:${server.address().port}/page.html`;

if (process.argv.includes("--serve")) {
  console.log(`${base}?preview`);
} else {
  if (!CHROME) throw new Error("没有找到 Chrome 或 Chromium，用 CHROME_BIN 指定路径");
  const profile = mkdtempSync(join(tmpdir(), "artex-ui-"));
  const chrome = spawn(CHROME, ["--headless=new", "--no-sandbox", "--disable-gpu", "--no-first-run", "--window-size=780,860", `--user-data-dir=${profile}`, `${base}?run`], { stdio: "ignore" });
  const exited = new Promise((resolve) => chrome.once("exit", resolve));
  const results = await Promise.race([reported, exited.then(() => null), new Promise((resolve) => setTimeout(resolve, 60_000, null).unref())]);
  chrome.kill();
  await exited;
  server.close();
  if (!results) throw new Error("浏览器没有交回结果");
  for (const item of results) console.log(item.ok ? `ok   ${item.name}` : `FAIL ${item.name}\n     ${item.error}`);
  process.exitCode = results.every((item) => item.ok) ? 0 : 1;
  // Chrome 的子进程可能还在写配置目录，稍等重试；最终删不掉也只是一个临时目录。
  await rm(profile, { recursive: true, force: true, maxRetries: 10, retryDelay: 200 }).catch((err) => console.warn(`临时目录没有删掉：${err.message}`));
}
