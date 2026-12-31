// 操作流程检查，在浏览器页面里运行：每个用例挂载一份插件前端和一个假宿主，像用户一样点击和输入。
import { createFakeHost, HOST_TOKENS } from "/fake-host.js";
import { activate } from "/frontend.js";

const text = (node) => node?.textContent ?? "";
const buttonIn = (root, label) => [...root.querySelectorAll("button")].find((b) => text(b).trim().startsWith(label));

async function waitFor(what, probe) {
  for (let i = 0; i < 200; i += 1) {
    const value = probe();
    if (value) return value;
    await new Promise((done) => setTimeout(done, 20));
  }
  throw new Error(`没有等到：${what}`);
}

function expect(condition, message) {
  if (!condition) throw new Error(message);
}

function page(host, root) {
  const calls = (method) => host.calls.filter((c) => c.method === method).map((c) => c.params);
  const drawer = () => root.querySelector(".ax-drawer");
  return {
    host, root, calls, drawer,
    until: waitFor,
    click: async (label, scope = () => root) => (await waitFor(`按钮“${label}”`, () => scope() && buttonIn(scope(), label))).click(),
    tab: async (label) => (await waitFor(`页签“${label}”`, () => [...root.querySelectorAll("[role=tab]")].findLast((t) => text(t).startsWith(label)))).click(),
    row: async (index, scope = ".ax-row") => (await waitFor(`第 ${index + 1} 行`, () => root.querySelectorAll(scope)[index])).click(),
    fill: async (selector, value) => {
      const input = await waitFor(selector, () => root.querySelector(selector));
      input.value = value;
      input.dispatchEvent(new Event("input", { bubbles: true }));
    },
    toast: (part) => waitFor(`提示“${part}”`, () => text(root.querySelector(".ax-toast")).includes(part)),
  };
}

const CASES = [
  { name: "下发任务：缺项不提交，关掉再开草稿还在，失败不丢内容，成功后进入新任务", async run(p) {
    await p.click("下发任务");
    await p.click("下发任务", p.drawer);
    expect(p.calls("xsec.artex.tasks.create").length === 0, "空表单不该提交");
    expect(document.activeElement.id === "ax-task-goal", "焦点应该在第一个缺项上");
    await p.fill("#ax-task-goal", "检查越权");
    document.activeElement.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
    await p.until("抽屉关闭", () => !p.drawer());
    await p.click("下发任务");
    expect((await p.until("目标输入框", () => p.root.querySelector("#ax-task-goal"))).value === "检查越权", "草稿应该还在");
    await p.fill("#ax-task-description", "a.example.com");
    p.host.fail("xsec.artex.tasks.create", "ARTEX HTTP 500: boom");
    await p.click("下发任务", p.drawer);
    await p.until("抽屉里的错误", () => text(p.root.querySelector(".ax-form-error")).includes("500"));
    p.host.recover("xsec.artex.tasks.create");
    await p.click("下发任务", p.drawer);
    await p.until("新任务页", () => text(p.root.querySelector(".ax-task-title h2")) === "检查越权");
  } },
  { name: "任务结束后把核验请求写进会话，写不进时说明原因", async run(p) {
    await p.row(1);
    await p.click("让 Agent 核验并出报告");
    await p.toast("已写入");
    const [sent] = p.calls("host.workspace.composer.insert");
    expect(sent.kind === "text" && sent.text.includes("#11"), "写入的内容应该指向任务 11");
    p.host.fail("host.workspace.composer.insert", "no composer");
    await p.click("让 Agent 核验并出报告");
    await p.toast("没能写入");
  } },
  { name: "切到别的页签再回来，等人审批的提示还在", async run(p) {
    await p.row(0);
    await p.until("审批提示", () => text(p.root.querySelector(".ax-step")).includes("等人审批"));
    await p.tab("报告");
    await p.tab("流量");
    await p.until("离开任务页", () => !p.root.querySelector(".ax-step"));
    await p.tab("任务");
    await p.until("审批提示还在", () => text(p.root.querySelector(".ax-step")).includes("等人审批"));
  } },
  { name: "复测要先确认，确认后只触发一次并回到详情", async run(p) {
    await p.tab("发现");
    await p.row(0);
    await p.click("复测", p.drawer);
    await p.until("确认页", () => buttonIn(p.drawer(), "开始复测"));
    expect(p.calls("xsec.artex.retests.trigger").length === 0, "确认之前不该触发");
    await p.click("开始复测", p.drawer);
    await p.until("回到详情", () => text(p.drawer()).includes("证据流量"));
    expect(p.calls("xsec.artex.retests.trigger").length === 1, "应该只触发一次");
  } },
  { name: "给主 Agent 发消息：切走再回来草稿还在，子任务只能看", async run(p) {
    await p.row(0);
    await p.tab("会话");
    await p.fill(".ax-composer textarea", "只测读接口");
    await p.tab("资产");
    await p.until("资产列表", () => p.root.querySelector(".ax-meter"));
    await p.tab("会话");
    const input = await p.until("输入框", () => p.root.querySelector(".ax-composer textarea"));
    expect(input.value === "只测读接口", "没发出的内容应该还在");
    p.root.querySelector(".ax-composer button").click();
    await p.until("消息发出", () => p.calls("xsec.artex.tasks.main-message.send")[0]?.message === "只测读接口");
    await p.click("子任务");
    await p.until("子任务抽屉显示解析后的摘要", () => text(p.drawer()).includes("交叉访问订单"));
    await p.fill('.ax-drawer input[type="search"]', "交叉访问");
    await p.until("过滤出单条子任务", () => p.drawer().querySelectorAll(".ax-row").length === 1);
    p.drawer().querySelector(".ax-row").click();
    await p.until("只读提示", () => text(p.root.querySelector(".ax-composer")).includes("只能查看"));
  } },
  { name: "发现按任务和按资产正常展示并下钻，搜索框不被污染，覆盖率按 0-1 比例换算", async run(p) {
    await p.row(0);
    await p.tab("资产");
    await p.until("覆盖率显示 60%", () => text(p.root.querySelector(".ax-meter-row")).includes("已覆盖 60%"));
    (await p.until("顶部发现页签", () => [...p.root.querySelectorAll(".ax-nav [role=tab]")].find((t) => text(t) === "发现"))).click();
    await p.tab("按任务");
    await p.until("按任务展示真实任务名", () => text(p.root).includes("客户门户授权测试") && !text(p.root).includes("未分类"));
    await p.row(0);
    await p.until("按任务下钻带出筛选标签", () => text(p.root.querySelector(".ax-chips")).includes("任务：#12"));
    expect(p.root.querySelector('.ax-toolbar input[type="search"]').value === "", "搜索框不应该被下钻条件污染");
    expect(p.calls("xsec.artex.findings.list").at(-1)?.task_id === "12", "应按 task_id 过滤列表");
    await p.tab("按资产");
    await p.until("按资产展示树节点", () => text(p.root).includes("示例客户") && text(p.root).includes("portal.example.com"));
    p.root.querySelector('.ax-row[data-id="a:501"]').click();
    await p.until("按资产下钻带出筛选标签", () => text(p.root.querySelector(".ax-chips")).includes("资产：portal.example.com"));
    expect(p.calls("xsec.artex.findings.list").at(-1)?.asset_scope === "a:501", "应按 asset_scope 过滤列表");
  } },
  { name: "对话默认展示我的对话并支持搜索和切换工具触发", async run(p) {
    await p.tab("对话");
    await p.until("默认打开用户自己的对话", () => text(p.root.querySelector(".ax-chat-head h2")).includes("对比两次订单接口测试的差异"));
    expect(!text(p.root.querySelector(".ax-side")).includes("report_finding"), "我的对话里不该混入工具触发记录");
    await p.fill('.ax-side input[type="search"]', "弱口令");
    await p.until("搜索命中用户对话", () => p.root.querySelectorAll(".ax-side .ax-row").length === 1);
    await p.tab("工具触发");
    await p.fill('.ax-side input[type="search"]', "");
    await p.until("工具触发分组可见", () => text(p.root.querySelector(".ax-side")).includes("report_finding"));
  } },
  { name: "一块内容加载失败时说明原因，重试后恢复", async run(p) {
    p.host.fail("xsec.artex.traffic.list", "connect: connection refused");
    await p.tab("流量");
    await p.until("错误说明", () => text(p.root.querySelector(".ax-error")).includes("连不上"));
    p.host.recover("xsec.artex.traffic.list");
    await p.click("重试");
    await p.until("流量列表", () => p.root.querySelectorAll(".ax-row").length === 3);
  } },
  { name: "出错后 ARTEX 停掉：顶部状态跟着变，展开的原始信息不收起，恢复后两处都恢复", async run(p) {
    const status = () => text(p.root.querySelector(".ax-conn"));
    const refresh = () => p.root.querySelector(".ax-topbar .ax-iconbtn").click();
    p.host.fail("xsec.artex.traffic.list", "ARTEX HTTP 500: boom");
    await p.tab("流量");
    const details = await p.until("错误说明", () => p.root.querySelector(".ax-error details"));
    expect(status() === "已连接", "只有这块内容出错时连接状态不该变");
    details.open = true;
    const seen = p.calls("xsec.artex.traffic.list").length;
    refresh();
    await p.until("后台重试", () => p.calls("xsec.artex.traffic.list").length > seen);
    await new Promise((done) => setTimeout(done, 50));
    expect(details.isConnected && details.open, "同一个错误不该重画");
    p.host.recover("xsec.artex.traffic.list");
    p.host.fail("*", "connect: connection refused");
    refresh();
    await p.until("顶部连不上", () => status() === "连不上 ARTEX");
    await p.until("正文连不上", () => text(p.root.querySelector(".ax-error")).includes("连不上"));
    p.host.recover("*");
    refresh();
    await p.until("流量列表", () => p.root.querySelectorAll(".ax-row").length === 3);
    expect(status() === "已连接", "恢复后顶部应该是已连接");
  } },
  { name: "响应比刷新间隔还慢时，内容照样显示出来", async run(p) {
    await p.until("任务列表", () => p.root.querySelector(".ax-row"));
    p.host.delay("xsec.artex.traffic.list", 150);
    await p.tab("流量");
    const timer = setInterval(() => p.root.querySelector(".ax-topbar .ax-iconbtn").click(), 40);
    try {
      await p.until("流量列表", () => p.root.querySelectorAll(".ax-row code.ax-method").length === 3);
    } finally {
      clearInterval(timer);
    }
  } },
  { name: "报告里的 HTML、链接和图片只当文字显示", opts: { report: "| 项 | 值 |\n| --- | --- |\n| a\\|b | **重** |\n\n<img src=x onerror=alert(1)> [点我](https://evil.example)\n\n2*3*4" }, async run(p) {
    await p.row(1);
    await p.tab("报告");
    const report = await p.until("报告", () => p.root.querySelector(".ax-markdown"));
    expect([...report.querySelectorAll("td")].map(text).join() === "a|b,重", "表格里转义的竖线应该保留");
    expect(!report.querySelector("img, a, em"), "不该生成图片、链接或误判的斜体");
    expect(text(report).includes("<img src=x onerror=alert(1)>"), "HTML 应该原样显示成文字");
  } },
  { name: "没填凭据时整页说明去哪里填", opts: { scenario: "nocreds" }, async run(p) {
    await p.until("说明", () => text(p.root.querySelector(".ax-error")).includes("还没有填写 ARTEX 凭据"));
  } },
  { name: "设置：远端地址要先打开开关，凭据只写一次且不回显", kind: "settings-page", async run(p) {
    await p.fill("#ax-url", "http://10.0.0.5:8787");
    await p.fill("#ax-secret", "pw");
    await p.click("保存");
    await p.until("拦下远端地址", () => text(p.root.querySelector(".ax-form-error")).includes("不在本机"));
    p.root.querySelector("#ax-remote").click();
    await p.click("保存");
    await p.toast("已保存");
    expect(p.calls("host.secrets.set").length === 1, "凭据应该只写一次");
    expect(p.root.querySelector("#ax-secret").value === "", "凭据不该回显");
  } },
];

export async function runAll() {
  for (const [name, value] of Object.entries(HOST_TOKENS.light)) document.documentElement.style.setProperty(`--xsec-${name}`, value);
  const results = [];
  for (const item of CASES) {
    const root = document.createElement("main");
    root.setAttribute("data-xsec-plugin-root", "");
    document.body.replaceChildren(root);
    const host = createFakeHost(item.opts);
    const plugin = await activate(host);
    await plugin.mount(root, { kind: item.kind ?? "workspace-tool" });
    try {
      await item.run(page(host, root));
      results.push({ name: item.name, ok: true });
    } catch (err) {
      results.push({ name: item.name, ok: false, error: err.message });
    }
    await plugin.dispose();
  }
  return results;
}
