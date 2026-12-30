const SVG_NAMESPACE = "http://www.w3.org/2000/svg";

const PATHS = {
  back: ["M19 12H5", "M11 6l-6 6 6 6"],
  check: ["M5 12.5l4.5 4.5L19 7.5"],
  chevron: ["M9 6l6 6-6 6"],
  close: ["M6 6l12 12", "M18 6L6 18"],
  alert: ["M12 4l9 16H3z", "M12 10v4", "M12 17v.01"],
  flag: ["M5 21V4", "M5 4h12l-2.5 4L17 12H5"],
  compass: ["M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18Z", "M15.5 8.5l-2 5-5 2 2-5z"],
  bulb: ["M9 18h6", "M10 21h4", "M8.5 14.5A6 6 0 1 1 15.5 14.5c-.6.6-1 1.300-1 2.500h-5c0-1.200-.4-1.900-1-2.500Z"],
  note: ["M6 3h9l4 4v14H6z", "M9 12h7", "M9 16h5"],
  plus: ["M12 5v14", "M5 12h14"],
  refresh: ["M20 11a8 8 0 0 0-14.300-4.300L4 8.500", "M4 4v4.500h4.500", "M4 13a8 8 0 0 0 14.300 4.300l1.700-1.800", "M20 20v-4.500h-4.500"],
  search: ["M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14Z", "M16.500 16.500L21 21"],
  send: ["M12 19V5", "M6 11l6-6 6 6"],
};

export function svgNode(tag, attrs = {}) {
  const node = document.createElementNS(SVG_NAMESPACE, tag);
  for (const [name, value] of Object.entries(attrs)) node.setAttribute(name, String(value));
  return node;
}

export function icon(name, size = 16) {
  const svg = svgNode("svg", {
    "aria-hidden": "true", class: "ax-icon", viewBox: "0 0 24 24", width: size, height: size,
    fill: "none", stroke: "currentColor", "stroke-width": 1.75, "stroke-linecap": "round", "stroke-linejoin": "round",
  });
  for (const d of PATHS[name] ?? []) svg.append(svgNode("path", { d }));
  return svg;
}
