import { test } from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { styles } from "../frontend-src/styles.js";
import { themeStyles } from "../frontend-src/theme.js";

const HOST_THEME_TOKENS = new Set([
  "window-background", "content-surface", "bg-subtle", "bg-hover", "text-primary", "text-secondary",
  "text-accent", "accent", "border-default", "border-subtle", "status-error", "status-success", "status-warning",
  "radius-md", "radius-lg", "radius-control", "radius-panel", "radius-popover", "control-height",
  "space-1", "space-2", "space-3", "space-4", "space-5", "space-6", "on-primary", "on-accent", "focus",
  "motion-state", "motion-popover", "motion-panel", "font-size-base", "font-scale", "color-mode", "density",
  "reduced-motion", "ui-density", "ui-font-size", "reduce-motion",
]);

const SUPPORTS = "@supports (color: color-mix(in srgb, red 50%, blue)) {";
const sourceDir = join(dirname(fileURLToPath(import.meta.url)), "..", "frontend-src");
const sources = readdirSync(sourceDir)
  .filter((name) => name.endsWith(".js"))
  .map((name) => ({ name, text: readFileSync(join(sourceDir, name), "utf8") }));

function supportsBlock(css) {
  const start = css.indexOf(SUPPORTS);
  assert.notEqual(start, -1, "theme.js has no @supports block for color-mix()");
  const closing = "\n}\n";
  const end = css.indexOf(closing, start) + closing.length;
  return { block: css.slice(start, end), before: css.slice(0, start), after: css.slice(end) };
}

test("reads only --xsec-* tokens pushed by Desktop host", () => {
  for (const { name, text } of sources) {
    for (const [, token] of text.matchAll(/var\(--xsec-([a-z0-9-]+)/g)) {
      assert.ok(HOST_THEME_TOKENS.has(token), `${name} reads unknown token --xsec-${token}`);
    }
  }
});

test("color-mix() appears only inside @supports with plain fallbacks", () => {
  const { block, before, after } = supportsBlock(themeStyles);
  assert.match(block, /color-mix\(/);
  assert.doesNotMatch(before + after, /color-mix\(/);
  assert.doesNotMatch(styles.slice(themeStyles.length), /color-mix\(/);
  const derived = [...block.matchAll(/(--ui-[a-z-]+):\s*color-mix\(/g)].map(([, name]) => name);
  assert.ok(derived.length > 0);
  for (const name of derived) {
    assert.ok(before.includes(`${name}:`), `${name} missing plain fallback before @supports`);
  }
});

test("no source file uses oklch() or innerHTML", () => {
  for (const { name, text } of sources) {
    assert.equal(text.includes("oklch("), false, `${name} uses oklch()`);
    assert.equal(text.includes("innerHTML"), false, `${name} uses unsafe innerHTML`);
  }
});
