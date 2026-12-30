import { button, el, emptyState } from "./dom.js";
import { errorLine } from "./errors.js";
import { findingList } from "./finding-detail.js";
import { latestRetest, listOf, normalizeFinding, retestOutcome } from "./model.js";
import { RETEST_STATUS } from "./labels.js";
import { createPager, createRegion, moreButton } from "./region.js";

export function mountTaskFindings(ctx, host) {
  const taskId = ctx.task().id;
  let retests = new Map();
  let retestError = null;
  let latest = null;

  const body = el("div", { class: "ax-scroll" });
  host.append(body);
  const viewCtx = { ...ctx, onRetestStarted: () => void loadRetests() };

  const pager = createPager({
    pageSize: 50,
    async fetchPage(index, limit) {
      const result = await ctx.api.callMCP("xsec.artex.findings.list", { task_id: taskId, view: "flat", page: index + 1, limit });
      return { items: listOf(result, "items"), total: Number(result?.total ?? NaN) };
    },
  });
  const region = createRegion(body, { load: () => pager.load(), render: (data) => { latest = data; paint(); }, onStale: ctx.onStale });

  function paint() {
    if (!latest) return;
    const findings = latest.items.map(normalizeFinding);
    if (findings.length === 0) {
      body.replaceChildren(emptyState(ctx.task().phase === "running" ? "还没有发现" : "没有发现问题"));
      return;
    }
    const top = body.scrollTop;
    body.replaceChildren(
      findingList(viewCtx, findings, { retests, contextTaskId: taskId }),
      latest.hasMore ? moreButton(() => { pager.more(); void region.refresh(); }) : "",
      retestError ? el("div", { class: "ax-note" }, [`没有取到复测状态。${errorLine(retestError)}`, button("重试", () => void loadRetests(), { variant: "ghost" })]) : "",
    );
    body.scrollTop = top;
  }

  // 复测状态要逐个发现去查，比列表慢，所以列表先显示，状态随后补上。
  async function loadRetests() {
    try {
      const result = await ctx.api.callMCP("xsec.artex.retests.list", { task_id: taskId });
      retests = new Map(listOf(result, "items").map((item) => [String(item.finding_id), listOf(item.retests, "retests")]));
      retestError = null;
    } catch (err) {
      retestError = err;
    }
    paint();
  }

  const retesting = () => [...retests.values()].some((items) => {
    const outcome = items.length > 0 && retestOutcome(latestRetest(items));
    return outcome === RETEST_STATUS.running || outcome === RETEST_STATUS.queued;
  });

  void region.reload();
  void loadRetests();
  return {
    refresh({ full } = {}) {
      void region.refresh();
      if (full || retesting()) void loadRetests();
    },
    dispose: region.dispose,
  };
}
