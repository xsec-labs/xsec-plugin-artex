---
name: artex
description: 联动 xSec 与 ARTEX 自主渗透平台：由 xSec 向 ARTEX 下发授权测试任务、读取 ARTEX 全局与任务级 14 大模块及原始流量详情、向任务主 Agent 会话发消息或触发漏洞复测按钮，并在 ARTEX 完成后由 xSec 拉取全量证据链核验并生成正式 xSec 报告。
---

# xSec × ARTEX 协同渗透与报告编排指南

本技能用于指导 xSec 项目会话（Agent）通过 `com.xsec.artex:artex` MCP 服务与 ARTEX 平台协同工作。

## 严格安全与职责边界

1. **只针对客户明确授权范围下发任务**：调用 `artex_task_create` 前必须核对当前 xSec 项目的授权范围（目标域名、IP、账号及禁止项），并在 `description` 与 `intercept_rules` 中写明范围约束。
2. **默认本地环境护栏**：插件默认仅允许访问本机回环地址（`http://127.0.0.1:8787`），连接真实生产或内网 ARTEX 环境前须由用户在「设置 → 插件 → ARTEX 协同」显式开启远端连接开关。
3. **非侵入协同边界**：
   - **拦截审批严格只读**：只允许调用 `artex_intercept_list` / `artex_intercept_detail` 查看审计记录，绝不代批或试图干预 ARTEX 拦截审批。
   - **仅通过主会话沟通**：需要向 ARTEX 补充业务线索或测试提示时，仅使用 `artex_task_main_message_send`（任务主 Agent 会话）或 `artex_conversation_send`（全局对话），不干预 Worker 子意图。
   - **复测仅触发原生按钮**：需要复现或验证修复时，调用 `artex_finding_retest_trigger` 触发 ARTEX 原生复测按钮，并通过 `artex_retests_list` 读取 `retester` 结论。
4. **Fail-fast 原则**：ARTEX 未联通、401 鉴权失效或目标任务不存在时直接向用户报告原始错误并提示检查「设置 → 插件 → ARTEX 协同」，绝不编造发现或使用旧缓存替代。

## 上下级数据检索路径

- **全局层**：
  - 任务列表：`artex_tasks_list`（或当前项目绑定任务 `artex_project_tasks_list`）
  - ARTEX 的对话：`artex_conversations_list` → `artex_conversation_messages` / `artex_conversation_send`
  - ARTEX 的发现：`artex_findings_list`（`view`: `flat` / `groups` / `asset_tree` / `stats`）
  - 全局代理流量：`artex_traffic_list` → `artex_traffic_detail(source="proxy", exchange_id=...)`
- **任务下钻层（指定 `task_id`）**：
  1. 会话：`artex_task_sessions_list` → `artex_task_session_messages(session="main"|"plan"|"intent:<id>")`
  2. 总览：`artex_task_overview`
  3. 探索链路：`artex_task_exploration_graph`
  4. 播报板：`artex_task_broadcast_list`
  5. 发现：`artex_findings_list(task_id=...)` → `artex_finding_detail` → `artex_traffic_detail(source="finding_evidence", finding_id=..., binding_id=..., body_side="request"|"response")`
  6. 复测：`artex_retests_list(task_id=...)` / `artex_finding_retest_trigger`
  7. 测试资产：`artex_assets_list(task_id=..., include_intent_assets=true)`
  8. 资产覆盖图：`artex_task_coverage_graph(task_id=..., asset_id=...)`
  9. 拦截审批（只读）：`artex_intercept_list(task_id=...)` → `artex_intercept_detail`
  10. 报告与核验证据包：`artex_task_report_bundle(task_id=...)`

## 标准三段式协同流程

### 阶段一：xSec 给 ARTEX 发布任务

1. 调用 `artex_diagnostics` 确认 ARTEX 在线且凭据已配置。
2. 调用 `artex_task_create(name, description, goal, ...)` 下发任务；Sidecar 会自动把 `artex_task_id` 绑定到当前 xSec 项目。
3. 如用户已有既定 ARTEX 任务需要纳入当前项目，调用 `artex_project_tasks_bind(task_id, action="bind")`。

### 阶段二：运行中跟进（按需）

1. 使用 `artex_task_overview` 与 `artex_task_broadcast_list` 观察推进态势与覆盖度。
2. 需补充账号、路径提示或业务上下文时，调用 `artex_task_main_message_send(task_id, message)`。
3. 需确认某条高危发现是否稳定复现或已修复时，调用 `artex_finding_retest_trigger(finding_id, notes)`。

### 阶段三：ARTEX 完成后 xSec 核验并出正式报告

1. 先调用 `artex_task_report_bundle(task_id)` 获取任务状态、总览统计、覆盖度、ARTEX 原生报告草稿、全部漏洞证据摘要及只读拦截审计记录。
2. **逐条核验原始流量证据（严禁盲目照搬）**：
   - 对每条候选漏洞检查其 `traffic.bindings`，调用 `artex_traffic_detail(source="finding_evidence", finding_id=..., binding_id=..., body_side="request")` 与 `body_side="response"` 核实真实请求/响应回执；
   - 结合 `lineage`（探索血缘链）与 `retests`（复测结论：`reproduced` / `fixed` / `inconclusive`）判断漏洞真实性、利用前提与实际风险等级；
   - 剔除缺少有效原始回执或疑似误报的条目（在报告中明确标注“未核验/待复核”或排除原因）。
3. **沉淀到 xSec 项目成果并提交正式报告**：
   - 对每条核验通过的漏洞调用 xSec 内置 `xsec_outcome_record` 写入当前项目成果库（注明来源 `ARTEX task #<id> / finding #<fid>` 与原始 HTTP 证据摘录）；
   - 如需补充截图或二次深度复核，可使用 xSec 自身浏览器/流量工具在授权边界内复核；
   - 最终汇总资产覆盖率、已核验漏洞列表与利用链、复测状态、因安全拦截未执行的受限动作（来自 `intercept_summary`）以及可落地修复建议，调用 `xsec_report_submit` 生成正式 xSec 安全测试报告。
