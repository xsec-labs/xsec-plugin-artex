export const extraStyles = `
.ax-chips { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; padding: 2px 12px 6px; }
.ax-chip { display: inline-flex; align-items: center; gap: 4px; max-width: 100%; padding: 2px 4px 2px 9px; border: 1px solid var(--ui-border); border-radius: 999px; background: var(--ui-subtle); color: var(--ui-text); font-size: var(--ui-font-sm); }
.ax-chip-text { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; max-width: 320px; }
.ax-chip-x { display: inline-flex; align-items: center; justify-content: center; width: 18px; height: 18px; padding: 0; border: 0; border-radius: 50%; background: transparent; color: var(--ui-muted); cursor: pointer; }
.ax-chip-x:hover { background: var(--ui-hover); color: var(--ui-text); }

.ax-tree-row { display: flex; align-items: center; gap: 4px; }
.ax-tree-row > .ax-row { flex: 1; min-width: 0; }
.ax-tree-toggle { display: inline-flex; align-items: center; justify-content: center; flex: 0 0 auto; width: 26px; height: 26px; padding: 0; border: 0; border-radius: var(--ui-radius); background: transparent; color: var(--ui-muted); cursor: pointer; }
.ax-tree-toggle:hover { background: var(--ui-subtle); color: var(--ui-text); }
.ax-tree-toggle.is-open .ax-icon { transform: rotate(90deg); }
.ax-tree-spacer { flex: 0 0 26px; }

.ax-row-title.is-clamp2 { display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; white-space: normal; overflow: hidden; }
.ax-chat-head { display: flex; align-items: center; gap: 8px; padding: 8px 12px; border-bottom: 1px solid var(--ui-hairline); min-height: 46px; }
.ax-chat-head h2 { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.ax-chat-head .ax-select { width: auto; max-width: 180px; }
.ax-session-pick { display: flex; flex-direction: column; gap: 10px; }
.ax-session-bar { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; padding: 10px 12px 6px; border-bottom: 1px solid var(--ui-hairline); }
.ax-session-current { display: flex; align-items: center; gap: 6px; min-width: 0; flex: 1 1 200px; font-size: var(--ui-font-sm); color: var(--ui-muted); }
.ax-session-current strong { color: var(--ui-text); font-weight: 500; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }

@media (min-width: 720px) {
  .ax-split.is-chat { grid-template-columns: 270px minmax(0, 1fr); }
  .ax-split.is-chat .ax-side, .ax-split.is-chat.has-task .ax-side { display: flex; border-right: 1px solid var(--ui-hairline); }
  .ax-split.is-chat .ax-detail { display: flex; }
  .ax-split.is-chat .ax-only-narrow { display: none; }
}
`;
