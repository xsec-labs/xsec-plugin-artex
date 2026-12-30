import { codeBlock, disclosure, el } from "./dom.js";
import { formatTime } from "./labels.js";
import { listOf } from "./model.js";

const FIELD_LABELS = {
  name: "名称", title: "标题", url: "地址", host: "主机", domain: "域名", ip: "IP", port: "端口", method: "方法", status: "状态码",
  tool_name: "工具", tool: "工具", command: "命令", reason: "原因", note: "说明", notes: "说明", kind: "类型", type: "类型", pattern: "目标",
  created_at: "时间", ts: "时间", started_at: "开始", finished_at: "结束", summary: "说明", payload: "内容", asset: "位置", asset_value: "位置",
  service_name: "服务", app_name: "应用", root_domain: "主域名", model: "模型", worker: "执行者", id: "编号",
};
const TIME_KEYS = new Set(["created_at", "updated_at", "ts", "started_at", "finished_at", "decided_at"]);

const isPlain = (value) => ["string", "number", "boolean"].includes(typeof value) && value !== "";

export function pairs(rows) {
  const shown = rows.filter(([, value]) => value !== undefined && value !== null && value !== "");
  if (shown.length === 0) return null;
  return el("dl", { class: "ax-pairs" }, shown.flatMap(([label, value]) => [el("dt", { text: label }), el("dd", {}, [typeof value === "number" ? String(value) : value])]));
}

// 把一条记录里认识的字段排成键值；其余的（嵌套对象、没有中文名的字段）只留在“原始数据”里。
export function recordFields(record, { skip = [] } = {}) {
  return pairs(Object.entries(record ?? {})
    .filter(([key, value]) => FIELD_LABELS[key] && isPlain(value) && !skip.includes(key))
    .map(([key, value]) => [FIELD_LABELS[key], TIME_KEYS.has(key) ? formatTime(value) || String(value) : String(value)]));
}

export function rawData(value) {
  return disclosure("原始数据", [codeBlock(typeof value === "string" ? value : JSON.stringify(value, null, 2))]);
}

// 目标、约束、范围这类清单：每条取一句能读的话，认不出字段时退回紧凑的 JSON。
export function entryText(entry) {
  if (isPlain(entry)) return String(entry);
  const main = ["text", "content", "payload", "summary", "description", "name", "title", "pattern", "value", "target", "url", "domain"].map((k) => entry?.[k]).find(isPlain);
  const note = isPlain(entry?.note) ? entry.note : "";
  if (!main) return JSON.stringify(entry);
  return note ? `${main}（${note}）` : String(main);
}

export function entryList(value, ...keys) {
  const items = listOf(value, ...keys);
  if (items.length === 0) return null;
  return el("ul", { class: "ax-list" }, items.map((item) => el("li", { text: entryText(item) })));
}
