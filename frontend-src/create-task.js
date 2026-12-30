import { button, el, withBusy } from "./dom.js";
import { errorLine } from "./errors.js";

export function openCreateTask(ctx, onCreated) {
  const draft = ctx.state.draft;

  ctx.drawer.open("下发 ARTEX 任务", (host) => {
    const goal = field(draft, "goal", { label: "测试目标", rows: 2, placeholder: "例如：核查登录鉴权、越权访问和未授权接口" });
    const scope = field(draft, "description", { label: "授权范围", rows: 6, placeholder: "可以测试的域名、IP 和测试账号；禁止的操作和不能碰的系统" });
    const name = field(draft, "name", { label: "任务名称", optional: true, placeholder: "留空时使用测试目标" });
    const error = el("div", { class: "ax-form-error", role: "alert" });
    const submit = button("下发任务", () => withBusy(submit, send), { variant: "primary" });

    async function send() {
      const missing = [goal, scope].filter((f) => !f.validate());
      if (missing.length > 0) return missing[0].focus();
      error.textContent = "";
      try {
        const result = await ctx.api.callMCP("xsec.artex.tasks.create", {
          name: draft.name?.trim() || draft.goal.trim().slice(0, 60), goal: draft.goal.trim(), description: draft.description.trim(), coverage_enabled: true,
        });
        ctx.state.draft = {};
        ctx.persist();
        ctx.drawer.close();
        ctx.toast("任务已下发，并关联到本项目");
        await onCreated(result?.task?.id);
      } catch (err) {
        error.textContent = errorLine(err);
      }
    }

    host.append(goal.node, scope.node, name.node, error, el("div", { class: "ax-form-actions" }, [button("取消", ctx.drawer.close), submit]));
    // 填了一半关掉抽屉或切走页面，下次打开还在。
    host.addEventListener("input", ctx.persist);
  });
}

function field(draft, key, { label, rows = 0, placeholder, optional = false }) {
  const id = `ax-task-${key}`;
  const problem = el("div", { class: "ax-field-error", id: `${id}-error` });
  const input = el(rows ? "textarea" : "input", {
    id, class: rows ? "ax-textarea" : "ax-input", rows: rows || undefined, placeholder, value: draft[key] || "",
    "aria-required": optional ? undefined : "true", "aria-describedby": `${id}-error`,
    onInput: () => { draft[key] = input.value; if (input.value.trim()) setProblem(""); },
  });
  function setProblem(text) {
    problem.textContent = text;
    if (text) input.setAttribute("aria-invalid", "true");
    else input.removeAttribute("aria-invalid");
  }
  return {
    node: el("div", { class: "ax-field" }, [el("label", { for: id }, [label, optional && el("span", { class: "ax-muted", text: "（可选）" })]), input, problem]),
    focus: () => input.focus(),
    validate() {
      const ok = Boolean(draft[key]?.trim());
      setProblem(ok ? "" : `请填写${label}`);
      return ok;
    },
  };
}
