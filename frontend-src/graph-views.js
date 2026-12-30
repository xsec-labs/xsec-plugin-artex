import { asList, el, renderEmpty, safeJsonText } from "./dom.js";

const SVG_NS = "http://www.w3.org/2000/svg";
const NODE_W = 168;
const NODE_H = 42;
const COL_GAP = 210;
const ROW_GAP = 64;

function svgEl(tag, attrs = {}) {
  const n = document.createElementNS(SVG_NS, tag);
  for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, String(v));
  return n;
}

export function renderExplorationGraph(graphData, onSelectNode) {
  const nodes = asList(graphData?.nodes);
  const edges = asList(graphData?.edges);
  if (nodes.length === 0) return renderEmpty("当前任务暂无探索链路节点");

  const lanes = groupByKind(nodes);
  const positions = new Map();
  let maxRows = 1;
  lanes.forEach((lane, colIdx) => {
    if (lane.items.length > maxRows) maxRows = lane.items.length;
    lane.items.forEach((node, rowIdx) => {
      positions.set(String(node.id), { x: 24 + colIdx * COL_GAP, y: 24 + rowIdx * ROW_GAP, node });
    });
  });

  const width = Math.max(680, lanes.length * COL_GAP + 60);
  const height = Math.max(360, maxRows * ROW_GAP + 60);
  const svg = svgEl("svg", { width, height, viewBox: `0 0 ${width} ${height}` });

  for (const edge of edges) {
    const src = positions.get(String(edge.src ?? edge.from ?? edge.source ?? ""));
    const dst = positions.get(String(edge.dst ?? edge.to ?? edge.target ?? ""));
    if (!src || !dst) continue;
    svg.append(svgEl("line", {
      x1: src.x + NODE_W, y1: src.y + NODE_H / 2, x2: dst.x, y2: dst.y + NODE_H / 2,
      stroke: "var(--ui-border)", "stroke-width": "1.5",
    }));
  }

  for (const pos of positions.values()) {
    svg.append(buildGraphNodeGroup(pos, onSelectNode));
  }
  return el("div", { class: "ax-svg-box" }, [svg]);
}

function groupByKind(nodes) {
  const order = ["task", "begin", "goal", "intent", "fact", "finding", "hint", "digest"];
  const map = new Map();
  for (const n of nodes) {
    const k = String(n.type || n.kind || "other").toLowerCase();
    if (!map.has(k)) map.set(k, []);
    map.get(k).push(n);
  }
  const keys = [...order.filter((k) => map.has(k)), ...[...map.keys()].filter((k) => !order.includes(k))];
  return keys.map((k) => ({ kind: k, items: map.get(k) }));
}

function buildGraphNodeGroup(pos, onSelectNode) {
  const { x, y, node } = pos;
  const kind = node.type || node.kind || "node";
  const g = svgEl("g", { style: "cursor:pointer;" });
  g.addEventListener("click", () => onSelectNode(node));
  const stroke = nodeStroke(kind);
  g.append(svgEl("rect", {
    x, y, width: NODE_W, height: NODE_H, rx: 8,
    fill: "var(--ui-surface)", stroke, "stroke-width": "1.6",
  }));
  const title = svgEl("text", { x: x + 10, y: y + 17, fill: "var(--ui-text)", "font-size": "12", "font-weight": "600" });
  title.textContent = truncateText(nodeLabel(node), 20);
  const sub = svgEl("text", { x: x + 10, y: y + 33, fill: "var(--ui-muted)", "font-size": "10" });
  sub.textContent = `${kind} · ${node.state || "—"}`;
  g.append(title, sub);
  return g;
}

export function renderCoverageGraph(graphData, onSelectAsset) {
  const nodes = asList(graphData?.nodes);
  const edges = asList(graphData?.edges);
  if (nodes.length === 0) return renderEmpty("当前任务暂无资产覆盖图数据");

  const size = Math.max(520, Math.min(920, nodes.length * 36));
  const cx = size / 2;
  const cy = size / 2;
  const radius = size * 0.38;
  const coords = new Map();
  nodes.forEach((n, idx) => {
    const angle = (2 * Math.PI * idx) / nodes.length;
    const r = idx === 0 && nodes.length > 4 ? 0 : radius * (n.tested ? 0.72 : 1);
    coords.set(String(n.key || n.id), { x: cx + r * Math.cos(angle), y: cy + r * Math.sin(angle), node: n });
  });

  const svg = svgEl("svg", { width: size, height: size, viewBox: `0 0 ${size} ${size}` });
  for (const edge of edges) {
    const a = coords.get(String(edge.src || edge.source || edge.from || ""));
    const b = coords.get(String(edge.dst || edge.target || edge.to || ""));
    if (!a || !b) continue;
    svg.append(svgEl("line", { x1: a.x, y1: a.y, x2: b.x, y2: b.y, stroke: "var(--ui-hairline)", "stroke-width": "1.2" }));
  }
  for (const pt of coords.values()) {
    svg.append(buildCoverageCircle(pt, onSelectAsset));
  }
  return el("div", { class: "ax-svg-box" }, [svg]);
}

function buildCoverageCircle(pt, onSelectAsset) {
  const { x, y, node } = pt;
  const g = svgEl("g", { style: "cursor:pointer;" });
  g.addEventListener("click", () => onSelectAsset(node));
  const fill = node.tested ? "var(--ui-success)" : (node.in_scope ? "var(--ui-accent)" : "var(--ui-muted)");
  g.append(svgEl("circle", { cx: x, cy: y, r: node.tested ? 11 : 8, fill, opacity: "0.88" }));
  const lbl = svgEl("text", { x: x + 13, y: y + 4, fill: "var(--ui-text)", "font-size": "11" });
  lbl.textContent = truncateText(node.label || node.value || node.key || safeJsonText(node), 24);
  g.append(lbl);
  return g;
}

function nodeStroke(kind) {
  const k = String(kind || "").toLowerCase();
  if (k === "finding") return "var(--ui-danger)";
  if (k === "goal") return "var(--ui-accent)";
  if (k === "fact") return "var(--ui-success)";
  return "var(--ui-border)";
}

function nodeLabel(node) {
  return node.payload || node.summary || node.title || node.text || `#${node.id}`;
}

function truncateText(text, max) {
  const s = String(text || "");
  return s.length > max ? `${s.slice(0, max - 1)}…` : s;
}
