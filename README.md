# xSec ARTEX 协同插件（`com.xsec.artex`）

将 [ARTEX](https://github.com/xsec-labs/xsec-plugin-artex) 自主渗透平台接入 XSEC Desktop，提供 25 个标准化 `stdio` MCP 工具、全景可视化工作台（停靠侧栏 + 一键专注全屏）与 xSec 证据核验出报告 Skill。

## 核心能力与安全边界

- **本地优先回环护栏**：默认地址 `http://127.0.0.1:8787`，默认关闭远端连接开关（拒绝访问非 `127.0.0.1` / `::1` / `localhost` 实例），防止联调阶段误连生产环境。
- **凭据安全隔离**：ARTEX 管理员密码或 Bearer Token（二选一，由设置里的“鉴权方式”决定）写入 XSEC 系统密钥库（`credentialSlots`），仅以环境变量注入 `artex-mcp` Sidecar，前端永不回显。
- **严格读写边界**：仅暴露 4 项写操作（下发任务、任务主 Agent 会话发消息、全局对话发消息、触发漏洞复测按钮）；拦截审批与 Worker 子意图 100% 只读。
- **全景视图覆盖**：全局层（任务中心、全局对话、全局发现、流量检索）+ 任务下钻 10 页签（会话、总览、探索链路、播报板、发现、复测、测试资产、资产覆盖图、拦截审批、报告）+ 双通道原始 HTTP 流量查看器。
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
```
