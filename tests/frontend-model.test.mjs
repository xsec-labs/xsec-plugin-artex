import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { groupSteps } from "../frontend-src/chat-panel.js";
import { explainError } from "../frontend-src/errors.js";
import { formatCount, parseTime, relativeTime } from "../frontend-src/labels.js";
import { listOf, nextStep, normalizeGroups, parseTaskList, retestOutcome, sortBySeverity } from "../frontend-src/model.js";
import { createPager } from "../frontend-src/region.js";
import { createHostAPI, unwrapMCPResult } from "../frontend-src/rpc.js";
import { isLoopback } from "../frontend-src/settings-view.js";

const read = (path) => readFileSync(new URL(path, import.meta.url), "utf8");
const [running, done] = parseTaskList({
  active_tasks: { tasks: [
    { id: 11, name: "复核", status: "done", findings: { high: 1, low: 2 } },
    { id: 12, name: "门户", status: "running", findings: { high: 2 } },
  ] },
  project_bindings: [{ artex_task_id: "12" }],
});

test("every host method the page calls is declared in plugin.json", () => {
  const declared = JSON.parse(read("../plugin.json")).extensions["com.xsec.desktop"].frontendApi.methods;
  const called = readdirSync(new URL("../frontend-src/", import.meta.url))
    .flatMap((name) => [...read(`../frontend-src/${name}`).matchAll(/call(?:MCP|Host)\("([^"]+)"/g)].map((m) => m[1]));
  assert.ok(called.length > 10);
  assert.deepEqual([...new Set(called)].filter((name) => !(name in declared)), []);
});

test("composer.insert carries the kind that Desktop requires", async () => {
  const sent = [];
  await createHostAPI({ request: async (method, params) => { sent.push([method, params]); } }).insertComposer("核验");
  assert.deepEqual(sent, [["host.workspace.composer.insert", { kind: "text", text: "核验" }]]);
});

test("an MCP error result is thrown with its text", () => {
  assert.throws(() => unwrapMCPResult({ isError: true, content: [{ type: "text", text: "HTTP 404" }] }, "x"), /HTTP 404/);
  assert.deepEqual(unwrapMCPResult({ content: [{ type: "text", text: '{"a":1}' }] }, "x"), { a: 1 });
});

test("tasks list running ones first and marks those bound to the project", () => {
  assert.deepEqual([running.id, running.bound, running.findingTotal], ["12", true, 2]);
  assert.deepEqual([done.id, done.bound, done.findingTotal], ["11", false, 3]);
});

test("the task page suggests one next step: approvals first, then verification once finished", () => {
  assert.equal(nextStep(running, 1).action, "approvals");
  assert.equal(nextStep(running, 0).action, "message");
  assert.equal(nextStep(done, 0).action, "verify");
});

test("a finished retest shows its verdict, a running one its status", () => {
  const finished = retestOutcome({ status: "done", verdict: "reproduced" });
  assert.equal(finished.label, "仍可复现");
  assert.notEqual(retestOutcome({ status: "running" }).label, finished.label);
});

test("findings sort by severity and unknown severities go last", () => {
  assert.deepEqual(sortBySeverity([{ severity: "low" }, { severity: "odd" }, { severity: "critical" }]).map((f) => f.severity), ["critical", "low", "odd"]);
});

test("lists are read from bare arrays and from nested wrappers", () => {
  assert.deepEqual(listOf([1], "items"), [1]);
  assert.deepEqual(listOf({ tasks: { tasks: [2] } }, "tasks"), [2]);
  assert.deepEqual(listOf(null, "tasks"), []);
  assert.equal(normalizeGroups({ items: [{ asset: "a.example", findings: [{ id: 1 }, { id: 2 }] }] })[0].count, 2);
});

test("known failures get a Chinese title and keep the original text", () => {
  const refused = 'dial tcp 127.0.0.1:8787: connect: connection refused';
  assert.equal(explainError(new Error(refused)).title, "连不上 ARTEX");
  assert.equal(explainError(new Error(refused)).raw, refused);
  assert.equal(explainError(new Error("插件 MCP 缺少凭据：artex-admin-password")).title, "还没有填写 ARTEX 凭据");
  assert.match(explainError(new Error("ARTEX HTTP 500: boom")).title, /500/);
});

test("times accept ISO strings, seconds and milliseconds", () => {
  const ms = Date.UTC(2026, 11, 30, 8, 0, 0);
  assert.equal(parseTime(ms / 1000).getTime(), ms);
  assert.equal(parseTime(String(ms)).getTime(), ms);
  assert.equal(relativeTime(new Date(ms).toISOString(), ms + 5 * 60_000), "5 分钟前");
  assert.equal(formatCount(1_939_600), "194 万");
});

test("consecutive tool steps are grouped, messages are not", () => {
  const groups = groupSteps([{ kind: "user" }, { kind: "tool_call" }, { kind: "tool_result" }, { kind: "text" }]);
  assert.deepEqual(groups.map((g) => [g.type, g.items.length]), [["user", 1], ["tool", 2], ["text", 1]]);
});

test("the pager reloads every opened page and stops at the total", async () => {
  const all = [1, 2, 3, 4, 5];
  const pager = createPager({ pageSize: 2, fetchPage: async (index, size) => ({ items: all.slice(index * size, (index + 1) * size), total: all.length }) });
  assert.equal((await pager.load()).hasMore, true);
  pager.more();
  pager.more();
  assert.deepEqual(await pager.load().then((r) => [r.items, r.hasMore]), [all, false]);
});

test("only loopback addresses count as this machine", () => {
  assert.deepEqual(["127.0.0.1", "[::1]", "localhost", "127.0.0.1.example.com", "10.0.0.2"].map(isLoopback), [true, true, true, false, false]);
});

// 发现的原始行只有 finding_id，其他列表是 id，两种都要认得。
for (const key of ["id", "finding_id"]) {
  test(`展开很多页后，刷新只取第一页和新的一页，不丢也不重复（${key}）`, async () => {
    const row = (value) => ({ [key]: value });
    let rows = Array.from({ length: 16 }, (_, i) => row(`r${i}`));
    let asked = [];
    const pager = createPager({
      pageSize: 2,
      fetchPage: async (index, size) => {
        asked.push(index);
        return { items: rows.slice(index * size, (index + 1) * size), total: rows.length };
      },
    });
    const refresh = async () => {
      asked = [];
      return pager.load();
    };
    await pager.load();
    for (let page = 2; page <= 7; page += 1) {
      pager.more();
      await refresh();
    }
    assert.deepEqual(asked, [0, 6]);
    assert.equal((await refresh()).items.length, 14);

    rows = [row("new"), ...rows];
    const { items, hasMore } = await refresh();
    assert.deepEqual(asked, [0]);
    assert.deepEqual(items, rows.slice(0, 15));
    assert.equal(hasMore, true);

    rows = [row("a"), row("b"), row("c"), ...rows];
    assert.deepEqual((await refresh()).items, rows.slice(0, 2), "新增超过一页时退回第一页，不留缺口");
    pager.more();
    assert.deepEqual((await refresh()).items, rows.slice(0, 4));
  });
}
