import { themeStyles } from "./theme.js";

export const styles = `${themeStyles}
.ax-shell { display: flex; flex-direction: column; height: 100vh; min-height: 0; background: var(--ui-canvas); }
.ax-topbar { display: flex; align-items: center; justify-content: space-between; gap: 10px; padding: 10px 14px; background: var(--ui-surface); border-bottom: 1px solid var(--ui-hairline); flex-wrap: wrap; }
.ax-brand { display: flex; align-items: center; gap: 8px; font-weight: 600; min-width: 0; }
.ax-dot { width: 8px; height: 8px; border-radius: 50%; background: var(--ui-muted); flex: 0 0 auto; }
.ax-dot.is-ok { background: var(--ui-success); }
.ax-dot.is-err { background: var(--ui-danger); }
.ax-meta { font-size: var(--ui-font-sm); color: var(--ui-muted); font-family: var(--ui-mono); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.ax-actions { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; }
.ax-segbar { display: flex; gap: 4px; padding: 8px 14px; background: var(--ui-surface); border-bottom: 1px solid var(--ui-hairline); overflow-x: auto; }
.ax-seg { height: 30px; padding: 0 12px; border: 0; border-radius: var(--ui-radius); background: transparent; color: var(--ui-muted); cursor: pointer; font-weight: 500; white-space: nowrap; }
.ax-seg:hover { background: var(--ui-hover); color: var(--ui-text); }
.ax-seg.is-active { background: var(--ui-accent-soft); color: var(--ui-accent); }
.ax-body { flex: 1; min-height: 0; overflow: hidden; display: flex; }
.ax-split { display: grid; grid-template-columns: minmax(220px, 280px) minmax(0, 1fr); width: 100%; height: 100%; min-height: 0; }
.ax-pane-left { display: flex; flex-direction: column; min-height: 0; border-right: 1px solid var(--ui-hairline); background: var(--ui-surface); }
.ax-pane-right { display: flex; flex-direction: column; min-height: 0; overflow: hidden; background: var(--ui-canvas); }
.ax-scroll { flex: 1; min-height: 0; overflow: auto; padding: 12px; }
.ax-toolbar { display: flex; align-items: center; gap: 8px; padding: 8px 12px; border-bottom: 1px solid var(--ui-hairline); flex-wrap: wrap; background: var(--ui-surface); }
.ax-tabs { display: flex; gap: 2px; padding: 6px 12px 0; background: var(--ui-surface); border-bottom: 1px solid var(--ui-hairline); overflow-x: auto; }
.ax-tab { height: 30px; padding: 0 10px; border: 0; border-bottom: 2px solid transparent; background: transparent; color: var(--ui-muted); cursor: pointer; white-space: nowrap; font-size: var(--ui-font-sm); }
.ax-tab:hover { color: var(--ui-text); }
.ax-tab.is-active { color: var(--ui-accent); border-bottom-color: var(--ui-accent); font-weight: 600; }
.ax-btn { display: inline-flex; align-items: center; justify-content: center; gap: 6px; height: 30px; padding: 0 10px; border: 1px solid var(--ui-border); border-radius: var(--ui-radius); background: var(--ui-surface); color: var(--ui-text); cursor: pointer; font-size: var(--ui-font-sm); font-weight: 500; white-space: nowrap; }
.ax-btn:hover:not(:disabled) { background: var(--ui-hover); }
.ax-btn:disabled { opacity: .45; cursor: not-allowed; }
.ax-btn.is-primary { background: var(--ui-accent-fill); border-color: transparent; color: var(--ui-on-accent); }
.ax-btn.is-primary:hover:not(:disabled) { background: var(--ui-accent-hover); }
.ax-btn.is-ghost { border-color: transparent; background: transparent; color: var(--ui-muted); }
.ax-btn.is-ghost:hover:not(:disabled) { background: var(--ui-hover); color: var(--ui-text); }
.ax-input, .ax-select, .ax-textarea { width: 100%; padding: 6px 10px; border: 1px solid var(--ui-border); border-radius: var(--ui-radius); background: var(--ui-surface); color: var(--ui-text); font-size: var(--ui-font-sm); }
.ax-textarea { min-height: 76px; resize: vertical; }
.ax-card { background: var(--ui-surface); border: 1px solid var(--ui-hairline); border-radius: var(--ui-radius-panel); padding: 12px; margin-bottom: 10px; }
.ax-card-title { font-weight: 600; margin: 0 0 8px; display: flex; align-items: center; justify-content: space-between; gap: 8px; }
.ax-row { padding: 9px 10px; border-radius: var(--ui-radius); cursor: pointer; border: 1px solid transparent; margin-bottom: 4px; }
.ax-row:hover { background: var(--ui-subtle); }
.ax-row.is-selected { background: var(--ui-accent-soft); border-color: var(--ui-accent); }
.ax-row-title { font-weight: 500; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.ax-row-sub { font-size: var(--ui-font-xs); color: var(--ui-muted); display: flex; gap: 6px; margin-top: 3px; flex-wrap: wrap; }
.ax-badge { display: inline-flex; align-items: center; padding: 1px 7px; border-radius: 999px; font-size: var(--ui-font-xs); font-weight: 500; background: var(--ui-subtle); color: var(--ui-muted); }
.ax-badge.is-ok { background: var(--ui-success-soft); color: var(--ui-success); }
.ax-badge.is-warn { background: var(--ui-warning-soft); color: var(--ui-warning); }
.ax-badge.is-err { background: var(--ui-danger-soft); color: var(--ui-danger); }
.ax-badge.is-accent { background: var(--ui-accent-soft); color: var(--ui-accent); }
.ax-grid-stats { display: grid; grid-template-columns: repeat(auto-fit, minmax(130px, 1fr)); gap: 8px; margin-bottom: 12px; }
.ax-stat { background: var(--ui-surface); border: 1px solid var(--ui-hairline); border-radius: var(--ui-radius); padding: 10px; }
.ax-stat-label { font-size: var(--ui-font-xs); color: var(--ui-muted); }
.ax-stat-val { font-size: 18px; font-weight: 600; font-family: var(--ui-mono); margin-top: 2px; }
.ax-table { width: 100%; border-collapse: collapse; font-size: var(--ui-font-sm); background: var(--ui-surface); border: 1px solid var(--ui-hairline); border-radius: var(--ui-radius); overflow: hidden; }
.ax-table th, .ax-table td { text-align: left; padding: 8px 10px; border-bottom: 1px solid var(--ui-hairline); vertical-align: top; }
.ax-table th { background: var(--ui-subtle); color: var(--ui-muted); font-weight: 600; }
.ax-table tr:hover td { background: var(--ui-subtle); }
.ax-pre { margin: 0; padding: 10px; border-radius: var(--ui-radius); background: var(--ui-subtle); font-family: var(--ui-mono); font-size: var(--ui-font-code); white-space: pre-wrap; word-break: break-word; overflow: auto; max-height: 360px; }
.ax-traffic-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; }
.ax-svg-box { width: 100%; min-height: 360px; background: var(--ui-surface); border: 1px solid var(--ui-hairline); border-radius: var(--ui-radius-panel); overflow: auto; }
.ax-drawer { position: fixed; inset: 0 0 0 auto; width: min(720px, 92vw); z-index: 20; background: var(--ui-surface); border-left: 1px solid var(--ui-border); display: flex; flex-direction: column; box-shadow: -8px 0 28px rgba(0, 0, 0, .18); }
.ax-backdrop { position: fixed; inset: 0; z-index: 19; background: rgba(0, 0, 0, .28); }
.ax-composer { display: flex; gap: 8px; padding: 10px 12px; border-top: 1px solid var(--ui-hairline); background: var(--ui-surface); }
.ax-empty { padding: 36px 20px; text-align: center; color: var(--ui-muted); }
.ax-error { margin: 10px 12px; padding: 10px 12px; border-radius: var(--ui-radius); background: var(--ui-danger-soft); color: var(--ui-danger); display: flex; justify-content: space-between; align-items: center; gap: 8px; }
.ax-settings { max-width: 720px; margin: 0 auto; padding: 20px 16px; }
.ax-field { margin-bottom: 12px; }
.ax-field label { display: block; font-weight: 500; margin-bottom: 4px; font-size: var(--ui-font-sm); }
.ax-help { font-size: var(--ui-font-xs); color: var(--ui-muted); margin-top: 4px; }
.ax-toast { position: fixed; left: 50%; bottom: 16px; transform: translateX(-50%); z-index: 30; padding: 7px 14px; border-radius: 999px; background: var(--ui-surface); border: 1px solid var(--ui-border); font-size: var(--ui-font-sm); }
@media (max-width: 720px) {
  .ax-split { grid-template-columns: 1fr; }
  .ax-pane-left { max-height: 220px; border-right: 0; border-bottom: 1px solid var(--ui-hairline); }
  .ax-traffic-grid { grid-template-columns: 1fr; }
}
`;
