# xSec ARTEX 协同插件（`com.xsec.artex`）

将 [ARTEX](https://github.com/xsec-labs/xsec-plugin-artex) 自主渗透平台接入 XSEC Desktop，提供 25 个标准化 `stdio` MCP 工具、停靠在会话侧栏的协同面板与 xSec 证据核验出报告 Skill。

## 核心能力与安全边界

- **本地优先回环护栏**：默认地址 `http://127.0.0.1:8787`，默认关闭远端连接开关（拒绝访问非 `127.0.0.1` / `::1` / `localhost` 实例），防止联调阶段误连生产环境。
- **凭据安全隔离**：ARTEX 管理员密码或 Bearer JWT（二选一，同一个输入框自动识别）写入 XSEC 系统密钥库（`credentialSlots`），仅以环境变量注入 `artex-mcp` Sidecar，前端永不回显。
- **严格读写边界**：仅暴露 4 项写操作（下发任务、任务主 Agent 会话发消息、全局对话发消息、触发漏洞复测，复测前需确认）；拦截审批与 Worker 子意图 100% 只读。
- **协同面板**：顶部是任务、发现、对话、流量；任务内分进展（动态、探索链路、审批记录）、发现、会话、资产、报告 5 个页签，页头只提示当前该做的一步。发现、流量、资产和复测都在右侧抽屉里打开。面板每 10 秒静默刷新，ARTEX 断开后会自动恢复。
- **xSec 核验出报告闭环**：ARTEX 完成后，xSec 会话通过 `artex_task_report_bundle` 与 `artex_traffic_detail` 逐条核实原始请求/响应回执，沉淀到 `xsec_outcome_record` 并由 `xsec_report_submit` 生成正式报告。

## 本地开发与校验

```bash
# 构建三平台 Go MCP Sidecar
cd sidecar
CGO_ENABLED=0 go vet ./...
CGO_ENABLED=0 go test ./...
CGO_ENABLED=0 go build -o ../bin/artex-mcp ./cmd/artex-mcp

# 构建前端并执行清单与主题契约校验
cd ..
pnpm install
pnpm run check

# 用假宿主在无头 Chrome 里跑一遍操作流程（CHROME_BIN 可指定浏览器路径）
node tests/frontend-ui/run.mjs
# 只看界面：起本地服务，按打印的地址打开；地址后可加 &mode=dark、&scenario=offline、&kind=settings-page
node tests/frontend-ui/run.mjs --serve
```

界面源码在 `frontend-src/`，构建产物 `com.xsec.desktop/frontend/index.js` 随源码一起提交。
