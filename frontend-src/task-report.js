import { badge, el, emptyState } from "./dom.js";
import { renderMarkdown } from "./markdown.js";
import { createRegion } from "./region.js";

export function mountReport(ctx, host) {
  const body = el("div", { class: "ax-scroll" });
  host.append(body);
  const region = createRegion(body, {
    load: async () => (await ctx.api.callMCP("xsec.artex.tasks.report-bundle", { task_id: ctx.task().id, include_evidence: false }))?.artex_report_md ?? "",
    render(report, target) {
      if (!report.trim()) {
        target.append(emptyState("还没有报告", { detail: ctx.task().phase === "running" ? "测试结束后，ARTEX 写的报告会显示在这里" : "" }));
        return;
      }
      // 这是 ARTEX 自己写的报告；正式报告由会话里的 Agent 核验后另外生成，两者不能混淆。
      target.append(el("article", { class: "ax-report" }, [el("div", { class: "ax-inline" }, [badge("ARTEX 原始报告"), badge("未经核验", "warn")]), renderMarkdown(report)]));
    },
    onStale: ctx.onStale,
  });
  void region.reload();
  return { refresh: ({ full } = {}) => full && region.refresh(), dispose: region.dispose };
}
