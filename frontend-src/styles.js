import { themeStyles } from "./theme.js";
import { extraStyles } from "./styles-extra.js";

// 任务页从 900px 起左右分栏；更窄时列表和详情各占一屏，用返回键切换。
export const styles = `${themeStyles}${extraStyles}
.ax-shell { display: flex; flex-direction: column; height: 100vh; min-height: 0; background: var(--ui-surface); }
.ax-body { flex: 1; min-height: 0; display: flex; }
.ax-body > * { flex: 1; min-width: 0; }
.ax-page, .ax-detail, .ax-side, .ax-tab-body, .ax-chat { display: flex; flex-direction: column; min-width: 0; min-height: 0; }
.ax-tab-body, .ax-chat { flex: 1; }
.ax-scroll { flex: 1; min-height: 0; overflow: auto; padding: 8px 12px 16px; }
.ax-spacer { flex: 1; }
.ax-muted { color: var(--ui-muted); }
.ax-prewrap { white-space: pre-wrap; overflow-wrap: anywhere; }
.ax-icon { flex: 0 0 auto; }
.ax-shell h2, .ax-shell h3, .ax-drawer h2, .ax-drawer h3 { margin: 0; font-size: var(--ui-font-size); font-weight: 600; }

.ax-topbar { display: flex; align-items: center; gap: 4px; padding: 6px 8px 6px 12px; border-bottom: 1px solid var(--ui-hairline); }
.ax-nav { display: flex; gap: 2px; margin-right: auto; }
.ax-nav .ax-tab { height: 32px; padding: 0 11px; border-radius: var(--ui-radius); font-weight: 500; }
.ax-nav .ax-tab:hover { background: var(--ui-hover); }
.ax-nav .ax-tab[aria-selected="true"] { background: var(--ui-subtle); color: var(--ui-text); font-weight: 600; }
.ax-conn { display: flex; align-items: center; gap: 6px; padding: 0 6px; color: var(--ui-muted); font-size: var(--ui-font-sm); white-space: nowrap; }
.ax-dot { width: 7px; height: 7px; border-radius: 50%; background: var(--ui-muted); }
.ax-dot.is-ok { background: var(--ui-success); }
.ax-dot.is-danger { background: var(--ui-danger); }

.ax-tab { display: inline-flex; align-items: center; gap: 5px; border: 0; background: transparent; color: var(--ui-muted); cursor: pointer; white-space: nowrap; }
.ax-tab:hover { color: var(--ui-text); }
.ax-tab-count { color: var(--ui-muted); font-size: var(--ui-font-xs); font-weight: 400; font-variant-numeric: tabular-nums; }
.ax-tabs { display: flex; gap: 18px; padding: 0 16px; border-bottom: 1px solid var(--ui-hairline); overflow-x: auto; scrollbar-width: none; }
.ax-tabs .ax-tab { height: 38px; padding: 0; border-bottom: 2px solid transparent; }
.ax-tabs .ax-tab[aria-selected="true"] { border-bottom-color: var(--ui-accent); color: var(--ui-text); font-weight: 600; }
.ax-seg { display: inline-flex; flex: 0 0 auto; padding: 2px; border-radius: var(--ui-radius); background: var(--ui-subtle); }
.ax-seg .ax-tab { height: 28px; padding: 0 10px; border-radius: calc(var(--ui-radius) - 2px); font-size: var(--ui-font-sm); }
.ax-seg .ax-tab[aria-selected="true"] { background: var(--ui-surface); color: var(--ui-text); font-weight: 600; box-shadow: 0 0 0 1px var(--ui-border), 0 1px 2px rgba(0, 0, 0, .14); }

.ax-btn { display: inline-flex; align-items: center; justify-content: center; gap: 5px; min-height: 32px; padding: 0 12px; border: 0; border-radius: var(--ui-radius); background: var(--ui-subtle); color: var(--ui-text); cursor: pointer; font-size: var(--ui-font-sm); font-weight: 500; white-space: nowrap; }
.ax-btn:hover:not(:disabled) { background: var(--ui-hover); }
.ax-btn:disabled, .ax-iconbtn:disabled { opacity: .5; cursor: default; }
.ax-btn.is-primary, .ax-iconbtn.is-primary { background: var(--ui-accent-fill); color: var(--ui-on-accent); }
.ax-btn.is-primary:hover:not(:disabled), .ax-iconbtn.is-primary:hover:not(:disabled) { background: var(--ui-accent-hover); }
.ax-btn.is-ghost { background: transparent; color: var(--ui-muted); }
.ax-btn.is-ghost:hover:not(:disabled) { background: var(--ui-hover); color: var(--ui-text); }
.ax-btn.is-danger-quiet { color: var(--ui-danger); }
.ax-iconbtn { display: inline-flex; align-items: center; justify-content: center; flex: 0 0 auto; width: 32px; height: 32px; padding: 0; border: 0; border-radius: var(--ui-radius); background: transparent; color: var(--ui-muted); cursor: pointer; }
.ax-iconbtn:hover:not(:disabled) { background: var(--ui-hover); color: var(--ui-text); }

.ax-input, .ax-select, .ax-textarea { width: 100%; min-height: 32px; padding: 5px 10px; border: 1px solid var(--ui-border); border-radius: var(--ui-radius); background: var(--ui-surface); color: var(--ui-text); }
/* 系统下拉框在 WebKit 里不跟主题走（深色下是白底白字），所以箭头自己画。 */
.ax-select { padding-right: 28px; appearance: none; -webkit-appearance: none; background-image: linear-gradient(45deg, transparent 50%, currentColor 50%), linear-gradient(135deg, currentColor 50%, transparent 50%); background-position: right 14px center, right 10px center; background-size: 4px 4px; background-repeat: no-repeat; text-overflow: ellipsis; cursor: pointer; }
.ax-select option { background: var(--ui-surface); color: var(--ui-text); }
.ax-input::-webkit-inner-spin-button { display: none; }
.ax-textarea { display: block; padding: 7px 10px; line-height: 1.5; resize: vertical; }
.ax-input::placeholder, .ax-textarea::placeholder { color: var(--ui-muted); opacity: 1; }
.ax-input:focus-visible, .ax-select:focus-visible, .ax-textarea:focus-visible { border-color: var(--ui-focus); outline: 3px solid var(--ui-accent-soft); outline-offset: 0; }
.ax-input[aria-invalid="true"], .ax-textarea[aria-invalid="true"] { border-color: var(--ui-danger); }
.ax-search { position: relative; }
.ax-search .ax-icon { position: absolute; left: 9px; top: 50%; transform: translateY(-50%); color: var(--ui-muted); pointer-events: none; }
.ax-search .ax-input { padding-left: 30px; }

.ax-badge { display: inline-flex; align-items: center; flex: 0 0 auto; padding: 1px 7px; border-radius: 999px; background: var(--ui-subtle); color: var(--ui-muted); font-size: var(--ui-font-xs); font-weight: 500; line-height: 1.55; white-space: nowrap; }
.ax-badge.is-ok { background: var(--ui-success-soft); color: var(--ui-success); }
.ax-badge.is-warn { background: var(--ui-warning-soft); color: var(--ui-warning); }
.ax-badge.is-danger { background: var(--ui-danger-soft); color: var(--ui-danger); }
.ax-badge.is-critical { background: var(--ui-danger); color: var(--ui-surface); }
.ax-badge.is-info { background: var(--ui-accent-soft); color: var(--ui-accent); }

.ax-split { display: grid; grid-template-columns: minmax(0, 1fr); }
.ax-split .ax-detail, .ax-split.has-task .ax-side { display: none; }
.ax-split.has-task .ax-detail { display: flex; }
.ax-list-head { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 8px; padding: 10px 12px 6px; }
.ax-list-head .ax-search { flex: 1 0 100%; }
.ax-row { display: flex; align-items: center; gap: 10px; width: 100%; min-height: 44px; padding: 8px 10px; border: 0; border-radius: var(--ui-radius); background: transparent; color: var(--ui-text); text-align: left; cursor: pointer; }
.ax-row:hover { background: var(--ui-subtle); }
.ax-row[aria-current="true"] { background: var(--ui-accent-soft); }
.ax-row-main { display: flex; flex-direction: column; flex: 1; min-width: 0; gap: 1px; }
.ax-row-title { overflow: hidden; font-weight: 500; text-overflow: ellipsis; white-space: nowrap; }
.ax-row-title.is-wrap { white-space: normal; overflow-wrap: anywhere; }
.ax-row-title.is-code { font-family: var(--ui-mono); font-size: var(--ui-font-sm); font-weight: 400; }
.ax-row-sub { display: flex; flex-wrap: wrap; gap: 0 10px; min-width: 0; color: var(--ui-muted); font-size: var(--ui-font-sm); }
.ax-row-sub:empty { display: none; }
.ax-row-sub code { overflow: hidden; font-family: var(--ui-mono); text-overflow: ellipsis; white-space: nowrap; }
.ax-row-end { display: flex; flex: 0 0 auto; align-items: center; justify-content: flex-end; gap: 6px; }
.ax-side .ax-row-end { flex-direction: column; align-items: flex-end; gap: 4px; }
.ax-row-sev { display: flex; flex: 0 0 40px; }
.ax-rows .ax-row + .ax-row, .ax-group + .ax-row, .ax-row + .ax-group { box-shadow: inset 0 1px 0 var(--ui-hairline); border-radius: 0; }
.ax-rows.is-boxed { border: 1px solid var(--ui-hairline); border-radius: var(--ui-radius); overflow: hidden; }
.ax-rows.is-boxed .ax-row { border-radius: 0; }
.ax-group > summary { list-style: none; }
.ax-group > .ax-rows { margin-left: 18px; }
.ax-sev-dots { display: inline-flex; gap: 8px; font-size: var(--ui-font-xs); font-variant-numeric: tabular-nums; }
.ax-sev-dots span { display: inline-flex; align-items: center; gap: 4px; color: var(--ui-muted); }
.ax-sev-dots span::before { content: ""; width: 6px; height: 6px; border-radius: 2px; background: var(--ui-muted); }
.ax-sev-dots .is-critical::before, .ax-sev-dots .is-danger::before { background: var(--ui-danger); }
.ax-sev-dots .is-warn::before { background: var(--ui-warning); }
.ax-sev-dots .is-info::before { background: var(--ui-accent); }
.ax-more { display: flex; justify-content: center; padding: 8px; }
.ax-method { flex: 0 0 auto; min-width: 46px; margin-right: 8px; color: var(--ui-muted); font-family: var(--ui-mono); font-size: var(--ui-font-sm); font-weight: 600; }
.ax-row > .ax-method { margin-right: 0; }
.ax-http { color: var(--ui-muted); font-family: var(--ui-mono); font-size: var(--ui-font-sm); }
.ax-http.is-ok { color: var(--ui-success); }
.ax-http.is-warn { color: var(--ui-warning); }
.ax-http.is-danger { color: var(--ui-danger); }

.ax-task-head { padding: 10px 16px 0; }
.ax-task-title { display: flex; align-items: center; gap: 8px; }
.ax-task-title h2 { overflow: hidden; font-size: calc(var(--ui-font-size) * 16 / 14); text-overflow: ellipsis; white-space: nowrap; }
.ax-task-title .ax-btn { margin-left: auto; }
.ax-task-title .ax-only-narrow { margin-left: -8px; }
.ax-task-goal { display: -webkit-box; margin: 4px 0 0; overflow: hidden; color: var(--ui-muted); font-size: var(--ui-font-sm); -webkit-box-orient: vertical; -webkit-line-clamp: 2; }
.ax-step { display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 8px 12px; margin: 10px 16px 4px; padding: 8px 8px 8px 12px; border-radius: var(--ui-radius); background: var(--ui-subtle); }
.ax-step.is-ok { background: var(--ui-success-soft); }
.ax-step.is-warn { background: var(--ui-warning-soft); }
.ax-step.is-danger { background: var(--ui-danger-soft); }
.ax-step.is-info { background: var(--ui-accent-soft); }
.ax-step-text { display: flex; flex-wrap: wrap; gap: 0 10px; min-width: 0; }
.ax-step-text strong { font-weight: 600; }
.ax-step-text span { color: var(--ui-muted); }
.ax-step .ax-btn:not(.is-primary) { background: var(--ui-surface); }
.ax-step .ax-btn:not(.is-primary):hover { background: var(--ui-hover); }

.ax-toolbar { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; padding: 10px 12px 4px; }
.ax-toolbar .ax-select { width: auto; max-width: min(100%, 320px); }
.ax-toolbar .ax-search { flex: 0 1 220px; min-width: 150px; }
.ax-toolbar .ax-skeleton { flex: 1; padding: 0; }
.ax-toolbar-end { display: flex; flex: 1; flex-wrap: wrap; justify-content: flex-end; gap: 8px; }
.ax-summary { padding: 10px 16px 0; }
.ax-summary .ax-skeleton { padding: 0; }
.ax-facts { display: flex; flex-wrap: wrap; gap: 0 16px; min-width: 0; }
.ax-facts span { color: var(--ui-muted); }
.ax-facts b { color: var(--ui-text); font-weight: 500; font-variant-numeric: tabular-nums; }
.ax-meter-row { display: flex; flex-wrap: wrap; align-items: center; gap: 4px 12px; }
.ax-meter { flex: 1; min-width: 100px; height: 6px; overflow: hidden; border-radius: 3px; background: var(--ui-hover); }
.ax-meter span { display: block; height: 100%; border-radius: 3px; background: var(--ui-accent); }

.ax-disclosure > summary { display: flex; align-items: center; gap: 6px; width: fit-content; max-width: 100%; padding: 3px 0; border-radius: 4px; cursor: pointer; list-style: none; }
.ax-disclosure > summary::-webkit-details-marker, .ax-group > summary::-webkit-details-marker { display: none; }
.ax-disclosure > summary .ax-icon { color: var(--ui-muted); transition: transform var(--ui-motion) var(--ui-ease); }
.ax-disclosure[open] > summary > .ax-icon { transform: rotate(90deg); }
.ax-disclosure-body { padding: 8px 0 4px 20px; }
.ax-summary .ax-disclosure-body { max-height: 38vh; overflow: auto; }

.ax-pairs { display: grid; grid-template-columns: minmax(64px, max-content) minmax(0, 1fr); gap: 6px 16px; margin: 0; }
.ax-pairs dt { color: var(--ui-muted); }
.ax-pairs dd { margin: 0; overflow-wrap: anywhere; }
.ax-list { margin: 0; padding: 0; list-style: none; }
.ax-list li + li { margin-top: 2px; }
.ax-plain { display: grid; gap: 10px; margin: 0; padding: 0; list-style: none; }
.ax-inline { display: flex; flex-wrap: wrap; align-items: center; gap: 6px 8px; }

.ax-feed { margin: 0; padding: 0; list-style: none; }
.ax-feed-item { position: relative; display: flex; align-items: flex-start; gap: 10px; width: 100%; padding: 8px 10px; border: 0; border-radius: var(--ui-radius); background: transparent; color: var(--ui-text); text-align: left; cursor: pointer; }
.ax-feed-item:hover { background: var(--ui-subtle); }
.ax-feed li + li .ax-feed-item::before { content: ""; position: absolute; left: 22px; top: -8px; height: 12px; border-left: 1px solid var(--ui-border); }
.ax-feed-icon { display: inline-flex; align-items: center; justify-content: center; flex: 0 0 auto; width: 25px; height: 25px; border-radius: 50%; background: var(--ui-subtle); color: var(--ui-muted); }
.ax-feed-item:hover .ax-feed-icon { background: var(--ui-hover); }
.ax-feed-item.is-finding .ax-feed-icon { background: var(--ui-danger-soft); color: var(--ui-danger); }
.ax-feed-item.is-goal .ax-feed-icon, .ax-feed-item.is-intent .ax-feed-icon { background: var(--ui-accent-soft); color: var(--ui-accent); }
.ax-feed-text { overflow-wrap: anywhere; }
.ax-feed-item.is-finding .ax-feed-text { font-weight: 600; }

.ax-graph { overflow: auto; }
.ax-graph.is-centered { text-align: center; }
.ax-graph svg { display: inline-block; vertical-align: top; }
.ax-graph.is-fit svg { max-width: 100%; height: auto; }
.ax-graph text { fill: var(--ui-text); font-size: 12px; }
.ax-graph .ax-graph-col, .ax-graph .ax-graph-sub { fill: var(--ui-muted); font-size: 11px; }
.ax-graph-title { font-weight: 500; }
.ax-graph-edge { fill: none; stroke: var(--ui-border); stroke-width: 1.4; }
.ax-graph [role="button"] { cursor: pointer; outline: none; }
.ax-graph-node rect { fill: var(--ui-surface); stroke: var(--ui-border); }
.ax-graph-node:hover rect { fill: var(--ui-subtle); }
.ax-graph-node.is-finding rect { stroke: var(--ui-danger); }
.ax-graph-node.is-goal rect { stroke: var(--ui-accent); }
.ax-graph-node.is-frontier rect { stroke-dasharray: 4 3; }
.ax-graph-node:focus-visible rect, .ax-cover-node:focus-visible circle { stroke: var(--ui-focus); stroke-width: 2.5; }
.ax-cover-node circle { fill: var(--ui-surface); stroke: var(--ui-muted); stroke-width: 2; }
.ax-cover-node.is-tested circle { fill: var(--ui-success); stroke: var(--ui-success); }
.ax-legend { margin: 8px 4px 0; font-size: var(--ui-font-sm); }

.ax-stream { display: flex; flex-direction: column; gap: 12px; padding: 12px 16px; }
.ax-stream > .ax-empty { margin: auto; }
.ax-msg { max-width: 100%; min-width: 0; }
.ax-msg.is-user { align-self: flex-end; max-width: 85%; padding: 8px 12px; border-radius: var(--ui-radius-panel); background: var(--ui-subtle); }
.ax-msg-time { display: block; margin-top: 2px; color: var(--ui-muted); font-size: var(--ui-font-xs); }
.ax-tools { display: grid; min-width: 0; padding-left: 10px; border-left: 2px solid var(--ui-hairline); }
.ax-tool-step { display: block; min-width: 0; padding: 3px 6px; border: 0; border-radius: 6px; background: transparent; color: var(--ui-muted); text-align: left; cursor: pointer; }
.ax-tool-step:hover { background: var(--ui-subtle); color: var(--ui-text); }
.ax-tool-step code { display: block; overflow: hidden; font-family: var(--ui-mono); font-size: var(--ui-font-sm); text-overflow: ellipsis; white-space: nowrap; }
.ax-composer { display: flex; align-items: flex-end; gap: 8px; margin: 0 12px 12px; padding: 6px; border: 1px solid var(--ui-border); border-radius: var(--ui-radius-panel); }
.ax-composer:focus-within { border-color: var(--ui-focus); }
.ax-composer .ax-textarea { min-height: 32px; padding: 6px; border: 0; outline: 0; background: transparent; line-height: 1.4; resize: none; }
.ax-composer.is-note { align-items: center; justify-content: space-between; padding-left: 12px; }

.ax-pre { max-height: 420px; margin: 0; padding: 10px 12px; overflow: auto; border-radius: var(--ui-radius); background: var(--ui-subtle); font-family: var(--ui-mono); font-size: var(--ui-font-sm); line-height: 1.55; overflow-wrap: anywhere; white-space: pre-wrap; }
.ax-pre + .ax-pre { margin-top: 6px; }
.ax-section { margin-top: 20px; }
.ax-section-head { display: flex; align-items: center; justify-content: space-between; margin-bottom: 8px; }
.ax-section > h3 { margin-bottom: 8px; }
.ax-lead { margin: 0; line-height: 1.6; overflow-wrap: anywhere; }
.ax-actions { display: flex; flex-wrap: wrap; gap: 8px; }
.ax-trail { display: grid; gap: 8px; margin: 0; padding: 0; list-style: none; }
.ax-trail li { display: flex; gap: 8px; }
.ax-trail .ax-icon { margin-top: 3px; color: var(--ui-muted); }
.ax-report { max-width: 760px; padding: 4px 4px 24px; }
.ax-markdown { line-height: 1.65; overflow-wrap: anywhere; }
.ax-markdown > :first-child { margin-top: 0; }
.ax-markdown > :last-child { margin-bottom: 0; }
.ax-markdown h2, .ax-markdown h3, .ax-markdown h4, .ax-markdown h5 { margin: 20px 0 8px; font-weight: 600; line-height: 1.4; }
.ax-shell .ax-markdown h2 { font-size: calc(var(--ui-font-size) * 18 / 14); }
.ax-shell .ax-markdown h3 { font-size: calc(var(--ui-font-size) * 16 / 14); }
.ax-report .ax-markdown { margin-top: 12px; }
.ax-markdown p, .ax-markdown ul, .ax-markdown ol, .ax-markdown blockquote, .ax-markdown .ax-pre, .ax-table-wrap { margin: 8px 0; }
.ax-markdown ul, .ax-markdown ol { padding-left: 22px; }
.ax-markdown code { padding: 1px 4px; border-radius: 4px; background: var(--ui-subtle); font-family: var(--ui-mono); font-size: .92em; }
.ax-markdown blockquote { margin-left: 0; padding-left: 12px; border-left: 3px solid var(--ui-border); color: var(--ui-muted); }
.ax-markdown hr { height: 1px; border: 0; background: var(--ui-hairline); }
.ax-table-wrap { overflow-x: auto; }
.ax-table { border-collapse: collapse; }
.ax-table th, .ax-table td { padding: 6px 12px 6px 0; border-bottom: 1px solid var(--ui-hairline); text-align: left; vertical-align: top; }
.ax-table th { color: var(--ui-muted); font-weight: 500; white-space: nowrap; }

.ax-backdrop { position: fixed; inset: 0; z-index: 19; background: rgba(0, 0, 0, .28); }
.ax-drawer { position: fixed; inset: 0 0 0 auto; z-index: 20; display: flex; flex-direction: column; width: min(600px, 100vw); background: var(--ui-surface); box-shadow: -8px 0 28px rgba(0, 0, 0, .18); outline: 0; animation: ax-slide var(--ui-motion-panel) var(--ui-ease); }
@keyframes ax-slide { from { transform: translateX(24px); opacity: 0; } }
.ax-drawer-head { display: flex; align-items: center; gap: 4px; padding: 8px 8px 8px 16px; border-bottom: 1px solid var(--ui-hairline); }
.ax-drawer-head h2 { flex: 1; overflow: hidden; font-size: calc(var(--ui-font-size) * 16 / 14); text-overflow: ellipsis; white-space: nowrap; }
.ax-drawer-head .ax-iconbtn:first-child { margin-left: -8px; }
.ax-drawer-body { flex: 1; min-height: 0; overflow: auto; padding: 16px 16px 28px; }
.ax-drawer-body > * + * { margin-top: 14px; }
.ax-drawer-body > .ax-section { margin-top: 20px; }
.ax-drawer-body > .ax-disclosure { margin-top: 18px; }
.ax-http-pair .ax-section:first-child { margin-top: 0; }

.ax-field { margin-bottom: 14px; }
.ax-field label { display: block; margin-bottom: 5px; font-weight: 500; }
.ax-field label .ax-muted { font-weight: 400; }
.ax-field-error, .ax-form-error { color: var(--ui-danger); font-size: var(--ui-font-sm); }
.ax-field-error:not(:empty) { margin-top: 4px; }
.ax-form-error:not(:empty) { margin-bottom: 12px; padding: 8px 12px; border-radius: var(--ui-radius); background: var(--ui-danger-soft); }
.ax-form-actions { display: flex; justify-content: flex-end; gap: 8px; }

.ax-empty { padding: 48px 20px; color: var(--ui-muted); text-align: center; }
.ax-empty-title { color: var(--ui-text); font-weight: 500; }
.ax-detail > .ax-empty { margin: auto; }
.ax-note { display: flex; flex-wrap: wrap; align-items: center; gap: 4px; padding: 8px 10px; color: var(--ui-muted); font-size: var(--ui-font-sm); }
.ax-error { display: grid; justify-items: center; gap: 6px; padding: 40px 20px; text-align: center; }
.ax-error-title { font-weight: 600; }
.ax-error-hint { color: var(--ui-muted); overflow-wrap: anywhere; }
.ax-error .ax-btn { margin-top: 8px; }
.ax-error-raw { max-width: 100%; margin-top: 8px; color: var(--ui-muted); font-size: var(--ui-font-sm); }
.ax-error-raw summary { cursor: pointer; }
.ax-error-raw code { display: block; max-width: 560px; margin-top: 6px; padding: 8px 10px; border-radius: var(--ui-radius); background: var(--ui-subtle); font-family: var(--ui-mono); overflow-wrap: anywhere; text-align: left; }
.ax-blocked { display: grid; align-content: center; }
.ax-skeleton { display: grid; gap: 10px; padding: 8px 4px; }
.ax-skeleton div { height: 14px; border-radius: 6px; background: var(--ui-subtle); animation: ax-pulse 1.4s ease-in-out infinite; }
.ax-skeleton div:nth-child(2) { width: 82%; }
.ax-skeleton div:nth-child(3) { width: 64%; }
@keyframes ax-pulse { 50% { opacity: .5; } }
.ax-toast { position: fixed; left: 50%; bottom: 20px; z-index: 30; max-width: min(90vw, 520px); padding: 8px 14px; border: 1px solid var(--ui-border); border-radius: var(--ui-radius-panel); background: var(--ui-surface); box-shadow: 0 6px 20px rgba(0, 0, 0, .16); overflow-wrap: anywhere; transform: translateX(-50%); }
.ax-toast.is-danger { border-color: var(--ui-danger); color: var(--ui-danger); }

.ax-settings { max-width: 760px; margin: 0 auto; padding: 24px; }
.ax-settings h1 { margin: 0 0 16px; font-size: calc(var(--ui-font-size) * 20 / 14); font-weight: 600; }
.ax-settings h2 { display: flex; align-items: center; gap: 8px; margin: 0 0 4px; font-size: var(--ui-font-size); font-weight: 600; }
.ax-card { margin-bottom: 16px; padding: 14px 16px 6px; border: 1px solid var(--ui-hairline); border-radius: var(--ui-radius-panel); }
.ax-pref { display: grid; grid-template-columns: minmax(150px, 1fr) minmax(0, 1.4fr); align-items: center; gap: 16px; padding: 10px 0; }
.ax-pref + .ax-pref { border-top: 1px solid var(--ui-hairline); }
.ax-pref .ax-muted { font-size: var(--ui-font-sm); }
.ax-pref .is-short { width: 96px; }
.ax-switch { -webkit-appearance: none; position: relative; width: 36px; height: 20px; margin: 0; border-radius: 10px; background: var(--ui-muted); appearance: none; cursor: pointer; transition: background var(--ui-motion); }
.ax-switch::after { content: ""; position: absolute; top: 2px; left: 2px; width: 16px; height: 16px; border-radius: 50%; background: #ffffff; transition: transform var(--ui-motion) var(--ui-ease); }
.ax-switch:checked { background: var(--ui-accent-fill); }
.ax-switch:checked::after { transform: translateX(16px); background: var(--ui-on-accent); }

@media (min-width: 900px) {
  .ax-split { grid-template-columns: 300px minmax(0, 1fr); }
  .ax-split .ax-side, .ax-split.has-task .ax-side { display: flex; border-right: 1px solid var(--ui-hairline); }
  .ax-split .ax-detail { display: flex; }
  .ax-only-narrow { display: none; }
}
@media (max-width: 520px) {
  .ax-conn-label { display: none; }
  .ax-step { flex-wrap: nowrap; }
  .ax-step .ax-btn { flex: 0 0 auto; }
  .ax-step-text { flex-direction: column; }
  .ax-toolbar-end { flex: 1 1 100%; }
  .ax-rows .ax-row-end { flex-direction: column; align-items: flex-end; gap: 4px; }
  .ax-toolbar .ax-search { flex: 1 1 100%; }
  .ax-toolbar .ax-spacer { display: none; }
  .ax-toolbar .ax-select { flex: 1; max-width: none; min-width: 0; }
  .ax-tabs { gap: 16px; }
  .ax-rows .ax-row-sev { flex-basis: auto; }
  .ax-pref { grid-template-columns: 1fr; gap: 6px; }
  .ax-pref .ax-switch { justify-self: start; }
}
`;
