import { append, codeBlock, el } from "./dom.js";

// 报告正文的 Markdown：标题、段落、列表、表格、引用、代码。内容来自 ARTEX，全部按文本写入 DOM，
// 不解析 HTML；链接和图片只显示文字，不发起请求。
export function renderMarkdown(source) {
  const lines = String(source ?? "").replace(/\r\n?/g, "\n").split("\n");
  const root = el("div", { class: "ax-markdown" });
  let index = 0;

  const takeWhile = (test) => {
    const taken = [];
    while (index < lines.length && test(lines[index])) taken.push(lines[index++]);
    return taken;
  };

  while (index < lines.length) {
    const line = lines[index];
    if (line.trim() === "") { index++; continue; }
    const fence = line.match(/^\s*(```+|~~~+)/);
    if (fence) {
      index++;
      const body = takeWhile((l) => !l.trim().startsWith(fence[1]));
      index++;
      root.append(codeBlock(body.join("\n")));
      continue;
    }
    const heading = line.match(/^(#{1,6})\s+(.*)$/);
    if (heading) {
      index++;
      root.append(append(el(`h${Math.min(heading[1].length + 1, 5)}`), inline(heading[2].replace(/\s+#+\s*$/, ""))));
      continue;
    }
    if (/^\s*([-*_])(\s*\1){2,}\s*$/.test(line)) { index++; root.append(el("hr")); continue; }
    if (isTable(lines, index)) { root.append(table(takeWhile((l) => l.includes("|")))); continue; }
    if (/^\s*>/.test(line)) {
      const quoted = takeWhile((l) => /^\s*>/.test(l)).map((l) => l.replace(/^\s*>\s?/, "")).join("\n");
      root.append(el("blockquote", {}, [renderMarkdown(quoted)]));
      continue;
    }
    if (LIST_ITEM.test(line)) { root.append(list(takeWhile((l) => LIST_ITEM.test(l) || /^\s{2,}\S/.test(l)))); continue; }
    const text = [lines[index++], ...takeWhile((l) => l.trim() !== "" && !startsBlock(l))];
    root.append(append(el("p"), inline(text.join(" "))));
  }
  return root;
}

const LIST_ITEM = /^(\s*)([-*+]|\d+[.)])\s+(.*)$/;
const startsBlock = (line) => /^\s*(```|~~~|>)|^#{1,6}\s/.test(line) || LIST_ITEM.test(line) || line.trim().startsWith("|");

function isTable(lines, index) {
  return lines[index].includes("|") && /^\s*\|?\s*:?-{2,}:?\s*(\|\s*:?-{2,}:?\s*)*\|?\s*$/.test(lines[index + 1] ?? "");
}

// 不用正则后行断言：macOS 13.3 之前的 WebKit 解析不了，整个页面都会打不开。
const ESCAPED_PIPE = "\u0000";
const cells = (row) => row.trim().replaceAll("\\|", ESCAPED_PIPE).replace(/^\|/, "").replace(/\|$/, "").split("|").map((c) => c.trim().replaceAll(ESCAPED_PIPE, "|"));

function table(rows) {
  const [head, , ...body] = rows;
  return el("div", { class: "ax-table-wrap" }, [el("table", { class: "ax-table" }, [
    el("thead", {}, [el("tr", {}, cells(head).map((c) => append(el("th"), inline(c))))]),
    el("tbody", {}, body.map((row) => el("tr", {}, cells(row).map((c) => append(el("td"), inline(c)))))),
  ])]);
}

function list(lines) {
  const base = lines[0].match(LIST_ITEM)[1].length;
  const root = el(/\d/.test(lines[0].match(LIST_ITEM)[2]) ? "ol" : "ul");
  let nested = [];
  const flush = () => {
    if (nested.length === 0) return;
    const host = root.lastElementChild;
    if (LIST_ITEM.test(nested[0])) host.append(list(nested));
    else append(host, [" ", ...inline(nested.map((l) => l.trim()).join(" "))]);
    nested = [];
  };
  for (const line of lines) {
    const item = line.match(LIST_ITEM);
    if (item && item[1].length <= base) {
      flush();
      root.append(append(el("li"), inline(item[3])));
    } else {
      nested.push(line);
    }
  }
  flush();
  return root;
}

function inline(text) {
  const out = [];
  const pattern = /(`+)(.+?)\1|\*\*(.+?)\*\*|__(.+?)__|\*([^*\s][^*]*?)\*(?!\w)|!?\[([^\]]*)\]\(([^)\s]+)[^)]*\)/g;
  let last = 0;
  for (const match of text.matchAll(pattern)) {
    if (match.index > last) out.push(text.slice(last, match.index));
    const [, , code, strong, strongAlt, emphasis, label, href] = match;
    if (code !== undefined) out.push(el("code", { text: code.trim() }));
    else if (strong ?? strongAlt) out.push(append(el("strong"), inline(strong ?? strongAlt)));
    else if (emphasis !== undefined) out.push(/[*\w]/.test(text[match.index - 1] ?? "") ? match[0] : append(el("em"), inline(emphasis)));
    else out.push(label && label !== href ? `${label}（${href}）` : href);
    last = match.index + match[0].length;
  }
  if (last < text.length) out.push(text.slice(last));
  return out;
}
