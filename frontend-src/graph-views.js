import { el } from "./dom.js";
import { svgNode } from "./icons.js";
import { NODE_STATE, lookup, nodeType } from "./labels.js";

const NODE_W = 190;
const NODE_H = 48;
const COL_GAP = 56;
const ROW_GAP = 14;
const PAD = 12;
const HEAD = 26;
const TYPE_ORDER = ["task", "begin", "goal", "hint", "fact", "intent", "finding", "digest"];

const shorten = (text, max) => { const chars = [...String(text)]; return chars.length > max ? `${chars.slice(0, max - 1).join("")}…` : chars.join(""); };

function clickable(group, label, onSelect) {
  group.setAttribute("tabindex", "0");
  group.setAttribute("role", "button");
  group.setAttribute("aria-label", label);
  group.addEventListener("click", onSelect);
  group.addEventListener("keydown", (event) => {
    if (event.key !== "Enter" && event.key !== " ") return;
    event.preventDefault();
    onSelect();
  });
  const title = svgNode("title");
  title.textContent = label;
  group.append(title);
  return group;
}

// 按节点类型分列：目标 → 事实 → 测试方向 → 发现，连线从左到右看就是一条线索怎么走到结论。
export function renderExplorationGraph({ nodes, edges, frontier }, onSelect) {
  const columns = groupByType(nodes);
  const position = new Map();
  columns.forEach((column, x) => column.nodes.forEach((node, y) => {
    position.set(String(node.id), { x: PAD + x * (NODE_W + COL_GAP), y: PAD + HEAD + y * (NODE_H + ROW_GAP), node, column: x });
  }));
  const width = PAD * 2 + columns.length * NODE_W + (columns.length - 1) * COL_GAP;
  const height = PAD * 2 + HEAD + Math.max(...columns.map((c) => c.nodes.length)) * (NODE_H + ROW_GAP);
  const svg = svgNode("svg", { width, height, viewBox: `0 0 ${width} ${height}`, role: "group", "aria-label": "探索链路" });

  columns.forEach((column, x) => {
    const label = svgNode("text", { x: PAD + x * (NODE_W + COL_GAP), y: PAD + 12, class: "ax-graph-col" });
    label.textContent = `${column.label} ${column.nodes.length}`;
    svg.append(label);
  });
  for (const edge of edges) {
    const from = position.get(String(edge.src ?? edge.from ?? edge.source ?? ""));
    const to = position.get(String(edge.dst ?? edge.to ?? edge.target ?? ""));
    if (from && to) svg.append(svgNode("path", { d: edgePath(from, to), class: "ax-graph-edge" }));
  }
  for (const item of position.values()) svg.append(graphNode(item, frontier.has(String(item.node.id)), onSelect));
  return el("div", { class: "ax-graph" }, [svg]);
}

function groupByType(nodes) {
  const groups = new Map();
  for (const node of nodes) {
    const type = nodeType(node);
    if (!groups.has(type.key)) groups.set(type.key, { key: type.key, label: type.label, nodes: [] });
    groups.get(type.key).nodes.push(node);
  }
  const rank = (key) => { const i = TYPE_ORDER.indexOf(key); return i < 0 ? TYPE_ORDER.length : i; };
  return [...groups.values()].sort((a, b) => rank(a.key) - rank(b.key));
}

function edgePath(a, b) {
  const [y1, y2] = [a.y + NODE_H / 2, b.y + NODE_H / 2];
  // 同一列或往回走的连线从右侧绕出去，否则会压在节点上。
  if (b.column <= a.column) {
    const x = Math.max(a.x, b.x) + NODE_W;
    return `M${a.x + NODE_W} ${y1}C${x + COL_GAP / 2} ${y1} ${x + COL_GAP / 2} ${y2} ${b.x + NODE_W} ${y2}`;
  }
  const middle = (a.x + NODE_W + b.x) / 2;
  return `M${a.x + NODE_W} ${y1}C${middle} ${y1} ${middle} ${y2} ${b.x} ${y2}`;
}

function graphNode({ x, y, node }, isFrontier, onSelect) {
  const type = nodeType(node);
  const text = String(node.payload || node.summary || node.title || node.text || `#${node.id}`);
  const group = svgNode("g", { class: `ax-graph-node is-${type.key}${isFrontier ? " is-frontier" : ""}`, transform: `translate(${x} ${y})` });
  group.append(svgNode("rect", { width: NODE_W, height: NODE_H, rx: 8 }));
  const title = svgNode("text", { x: 10, y: 20, class: "ax-graph-title" });
  title.textContent = shorten(text, 13);
  const sub = svgNode("text", { x: 10, y: 37, class: "ax-graph-sub" });
  sub.textContent = [`#${node.id}`, node.state && lookup(NODE_STATE, node.state).label].filter(Boolean).join(" · ");
  group.append(title, sub);
  return clickable(group, `${type.label}：${text}`, () => onSelect(node));
}

// 覆盖图：实心是测过的资产，空心是还没测的。
export function renderCoverageGraph({ nodes, edges }, labelOf, onSelect) {
  const size = Math.max(440, Math.min(900, nodes.length * 34));
  const center = size / 2;
  const degree = new Map();
  for (const edge of edges) for (const end of [edge.src ?? edge.source ?? edge.from, edge.dst ?? edge.target ?? edge.to]) degree.set(String(end), (degree.get(String(end)) ?? 0) + 1);
  const keyOf = (node) => String(node.key ?? node.id);
  const hub = nodes.reduce((best, node) => ((degree.get(keyOf(node)) ?? 0) > (degree.get(keyOf(best)) ?? 0) ? node : best), nodes[0]);
  const ring = nodes.filter((node) => node !== hub);
  const points = new Map([[keyOf(hub), { x: center, y: center, node: hub }]]);
  ring.forEach((node, index) => {
    const angle = (2 * Math.PI * index) / ring.length - Math.PI / 2;
    points.set(keyOf(node), { x: center + center * 0.62 * Math.cos(angle), y: center + center * 0.72 * Math.sin(angle), node });
  });
  const svg = svgNode("svg", { width: size, height: size, viewBox: `0 0 ${size} ${size}`, role: "group", "aria-label": "资产覆盖图" });
  for (const edge of edges) {
    const a = points.get(String(edge.src ?? edge.source ?? edge.from ?? ""));
    const b = points.get(String(edge.dst ?? edge.target ?? edge.to ?? ""));
    if (a && b) svg.append(svgNode("line", { x1: a.x, y1: a.y, x2: b.x, y2: b.y, class: "ax-graph-edge" }));
  }
  for (const { x, y, node } of points.values()) {
    const text = labelOf(node);
    const group = svgNode("g", { class: node.tested ? "ax-cover-node is-tested" : "ax-cover-node" });
    group.append(svgNode("circle", { cx: x, cy: y, r: node === hub ? 9 : 7 }));
    const label = svgNode("text", { x, y: y + 22, "text-anchor": "middle", class: "ax-graph-sub" });
    label.textContent = shorten(text.replace(/^https?:\/\/[^/]+(?=\/.)/, ""), 26);
    group.append(label);
    svg.append(clickable(group, `${text}，${node.tested ? "已测" : "未测"}`, () => onSelect(node)));
  }
  // 节点少时整张图缩进窄面板里；节点多时缩小会看不清，改为滚动。
  return el("div", { class: `ax-graph is-centered${nodes.length <= 13 ? " is-fit" : ""}` }, [svg]);
}
