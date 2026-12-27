.dl-spread { position: relative; display: flex; flex-direction: column; gap: 8px; margin-top: -4px; max-width: 100%; box-sizing: border-box; }
.dl-spread-top { position: relative; min-height: 48px; padding-bottom: 4px; display: flex; align-items: flex-start; justify-content: space-between; gap: 10px; z-index: 40; max-width: 100%; box-sizing: border-box; overflow: visible; }

/* Step 1: Rounded pill track with sliding thumb */
.dl-col-pills {
  --dl-col-idx: 0;
  position: relative;
  display: none;
  align-items: center;
  padding: 3px;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.62);
  border: 1px solid rgba(255, 255, 255, 0.9);
  backdrop-filter: blur(18px) saturate(165%);
  -webkit-backdrop-filter: blur(18px) saturate(165%);
  box-shadow: 0 8px 22px rgba(15, 23, 42, 0.08), inset 0 1px 0 rgba(255, 255, 255, 0.9);
  isolation: isolate;
}
.dl-col-thumb {
  position: absolute;
  top: 3px;
  bottom: 3px;
  left: 0;
  width: 0;
  border-radius: 999px;
  background: #0f172a;
  box-shadow: 0 4px 12px rgba(15, 23, 42, 0.18);
  transform: translate3d(3px, 0, 0);
  transition: transform 280ms cubic-bezier(0.22, 1, 0.36, 1), width 280ms cubic-bezier(0.22, 1, 0.36, 1);
  z-index: 0;
  pointer-events: none;
}
.dl-col-pill {
  position: relative;
  z-index: 1;
  flex: 1;
  border: none;
  border-radius: 999px;
  background: transparent;
  color: rgba(15, 23, 42, 0.66);
  padding: 7px 10px;
  font-size: 12px;
  font-weight: 700;
  cursor: pointer;
  white-space: nowrap;
  transition: color 180ms ease;
}
.dl-col-pill.is-active { background: transparent; color: #fff; }
.dl-col-pill.is-drop-target { box-shadow: 0 0 0 2px rgba(2, 132, 199, 0.85); background: rgba(224, 242, 254, 0.95); color: #0c4a6e; }

/* Anchor composer: fixed circular orb + leftward/downward glass card extrusion */
.dl-composer {
  --dl-orb-size: 42px;
  --dl-sheet-radius: 24px;
  --dl-ease: cubic-bezier(0.22, 1, 0.36, 1);
  position: relative;
  margin-left: auto;
  width: var(--dl-orb-size);
  height: var(--dl-orb-size);
  flex: 0 0 var(--dl-orb-size);
  border-radius: 999px;
  overflow: visible;
  background: transparent;
  border: none;
  box-shadow: none;
  z-index: 60;
  box-sizing: border-box;
}

.dl-composer:not(.is-open) .dl-composer-sheet,
.dl-composer:not(.is-open) .dl-composer-body {
  display: none !important;
  opacity: 0 !important;
  pointer-events: none !important;
}

.dl-composer.is-open .dl-composer-sheet {
  position: fixed;
  top: calc(env(safe-area-inset-top, 0px) + 56px);
  right: max(12px, env(safe-area-inset-right, 0px));
  display: flex;
  flex-direction: column;
  width: min(460px, calc(100dvw - 24px));
  max-width: calc(100dvw - 24px);
  min-width: min(320px, calc(100dvw - 24px));
  max-height: calc(100dvh - env(safe-area-inset-top, 0px) - env(safe-area-inset-bottom, 0px) - 76px);
  overflow-y: auto;
  overflow-x: clip;
  border-radius: var(--dl-sheet-radius);
  background: var(--glass-bg, rgba(240, 245, 250, 0.96));
  border: 1px solid var(--glass-border, rgba(255, 255, 255, 0.96));
  backdrop-filter: blur(26px) saturate(185%);
  -webkit-backdrop-filter: blur(26px) saturate(185%);
  box-shadow: 0 24px 60px rgba(15, 23, 42, 0.22), inset 0 1px 0 rgba(255, 255, 255, 0.98);
  box-sizing: border-box;
  z-index: 120;
}

.dl-composer-head { display: flex; align-items: center; height: var(--dl-orb-size); padding: 0 14px; gap: 8px; box-sizing: border-box; flex-shrink: 0; }
.dl-composer.is-open .dl-composer-head { padding-right: 60px; }

.dl-quick-input {
  flex: 1;
  min-width: 0;
  border: none;
  outline: none;
  background: transparent;
  color: var(--text-primary, #0f172a);
  font-size: 16px;
  font-weight: 600;
}

.dl-add-orb {
  position: absolute;
  top: 0;
  right: 0;
  z-index: 130;
  width: var(--dl-orb-size);
  height: var(--dl-orb-size);
  min-width: var(--dl-orb-size);
  min-height: var(--dl-orb-size);
  padding: 0;
  border: none;
  border-radius: 9999px;
  background: #0b0d10;
  color: #fff;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  flex-shrink: 0;
  box-shadow: 0 10px 26px rgba(15, 23, 42, 0.22), inset 0 1px 0 rgba(255, 255, 255, 0.22);
  -webkit-tap-highlight-color: transparent;
  transition: transform 300ms var(--dl-ease), box-shadow 220ms ease, top 240ms var(--dl-ease), right 240ms var(--dl-ease);
}
.dl-composer.is-open .dl-add-orb {
  position: fixed;
  top: calc(env(safe-area-inset-top, 0px) + 56px);
  right: calc(max(12px, env(safe-area-inset-right, 0px)) + 6px);
  transform: rotate(45deg) scale(0.86);
}
.dl-add-orb svg, .dl-add-orb span { width: 18px; height: 18px; display: inline-flex; align-items: center; justify-content: center; line-height: 1; }

.dl-composer-body { display: flex; padding: 8px 12px 12px; gap: 8px; flex-direction: column; border-top: 1px solid rgba(15, 23, 42, 0.08); box-sizing: border-box; flex-shrink: 0; }
.dl-chip-row, .dl-filter-row, .dl-composer-foot { display: flex; align-items: center; flex-wrap: wrap; gap: 6px; min-width: 0; flex-shrink: 0; }
.dl-composer-foot { justify-content: space-between; }
.dl-composer-actions { display: inline-flex; align-items: center; gap: 6px; margin-left: auto; flex-wrap: wrap; }

.dl-chip { border: 1px solid rgba(15, 23, 42, 0.12); background: rgba(255, 255, 255, 0.72); color: var(--text-primary, #0f172a); border-radius: 999px; padding: 5px 10px; font-size: 11.5px; font-weight: 700; cursor: pointer; white-space: nowrap; flex-shrink: 0; }
.dl-chip.is-active { background: #0f172a; color: #fff; border-color: #0f172a; }

.dl-btn-secondary {
  border: 1px solid rgba(15, 23, 42, 0.14);
  background: rgba(255, 255, 255, 0.75);
  color: var(--text-primary, #0f172a);
  border-radius: 999px;
  padding: 6px 12px;
  font-size: 12px;
  font-weight: 700;
  cursor: pointer;
  white-space: nowrap;
  flex-shrink: 0;
}
.dl-btn-secondary:disabled, .dl-btn-secondary.is-disabled { opacity: 0.42; cursor: not-allowed; pointer-events: none; }
.dl-btn-primary { border: 1px solid #0f172a; background: #0f172a; color: #fff; border-radius: 999px; padding: 6px 13px; font-size: 12px; font-weight: 700; cursor: pointer; white-space: nowrap; flex-shrink: 0; }
.dl-btn-primary:disabled, .dl-btn-primary.is-disabled { opacity: 0.42; cursor: not-allowed; pointer-events: none; }

/* Discreet Presets trigger + drawer (staged '+' toggle per row + top batch Add to task list button) */
.dl-preset-bar { display: flex; align-items: center; justify-content: flex-start; gap: 6px; }
.dl-preset-trigger {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 4px 11px;
  border-radius: 999px;
  border: 1px solid rgba(15, 23, 42, 0.14);
  background: rgba(255, 255, 255, 0.76);
  color: var(--text-primary, #0f172a);
  font-size: 11.5px;
  font-weight: 700;
  cursor: pointer;
  white-space: nowrap;
  flex-shrink: 0;
}
.dl-preset-trigger[aria-expanded="true"] { background: #0f172a; color: #fff; border-color: #0f172a; }
.dl-preset-badge {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 18px;
  height: 18px;
  padding: 0 5px;
  border-radius: 999px;
  background: #0284c7;
  color: #fff;
  font-size: 10px;
  font-weight: 800;
}

.dl-presets-drawer {
  border-radius: 16px;
  background: rgba(255, 255, 255, 0.76);
  border: 1px solid rgba(15, 23, 42, 0.1);
  padding: 8px;
  display: flex;
  flex-direction: column;
  gap: 6px;
}
.dl-presets-drawer[hidden] { display: none; }
.dl-presets-top { display: flex; align-items: center; justify-content: space-between; gap: 8px; }
.dl-presets-commit { width: 100%; }
.dl-presets-list { display: flex; flex-direction: column; gap: 4px; max-height: 180px; overflow-y: auto; }
.dl-preset-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 6px 8px;
  border-radius: 12px;
  background: rgba(255, 255, 255, 0.88);
  border: 1px solid rgba(15, 23, 42, 0.07);
  font-size: 12px;
  font-weight: 600;
  color: #0f172a;
}
.dl-preset-row.is-selected { border-color: #0f172a; background: rgba(224, 242, 254, 0.88); }
.dl-preset-meta { display: flex; align-items: center; justify-content: space-between; gap: 8px; min-width: 0; flex: 1; }
.dl-preset-title { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.dl-preset-sub { font-size: 10.5px; color: rgba(15, 23, 42, 0.58); flex-shrink: 0; }
.dl-preset-plus {
  width: 26px;
  height: 26px;
  border-radius: 999px;
  border: 1px solid rgba(15, 23, 42, 0.16);
  background: #fff;
  color: #0f172a;
  font-size: 14px;
  font-weight: 800;
  line-height: 1;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  flex-shrink: 0;
}
.dl-preset-plus.is-selected { background: #0f172a; color: #fff; border-color: #0f172a; }
.dl-preset-create { display: flex; align-items: center; gap: 6px; padding-top: 2px; border-top: 1px solid rgba(15, 23, 42, 0.07); }
.dl-preset-new-input {
  flex: 1;
  min-width: 0;
  border: 1px solid rgba(15, 23, 42, 0.14);
  background: rgba(255, 255, 255, 0.9);
  color: #0f172a;
  border-radius: 999px;
  padding: 5px 10px;
  font-size: 12px;
  outline: none;
}

.dl-board-viewport { overflow: visible; }
.dl-board-track { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 12px; align-items: start; }
.dl-controls { display: flex; align-items: center; justify-content: space-between; gap: 8px; margin-bottom: 10px; }
.dl-sort-select { border-radius: 999px; padding: 4px 9px; font-size: 11.5px; }
.dl-list { display: flex; flex-direction: column; gap: 6px; }
.dl-row.is-done .task-title { text-decoration: line-through; opacity: 0.55; }

.dl-handle { width: 24px; height: 28px; display: inline-flex; align-items: center; justify-content: center; border: none; background: transparent; color: rgba(15, 23, 42, 0.48); cursor: grab; touch-action: none; user-select: none; flex-shrink: 0; }
.dl-check-btn { width: 22px; height: 22px; border-radius: 999px; border: 1.8px solid rgba(15, 23, 42, 0.3); background: transparent; color: #fff; font-size: 12px; font-weight: 800; display: inline-flex; align-items: center; justify-content: center; cursor: pointer; flex-shrink: 0; }
.dl-row.is-done .dl-check-btn { background: #059669; border-color: #059669; }

.dl-drawer { margin-top: 12px; border-top: 1px solid rgba(15, 23, 42, 0.08); padding-top: 8px; }
.dl-drawer-toggle { width: 100%; border: none; background: transparent; display: flex; justify-content: space-between; font-size: 12px; font-weight: 800; cursor: pointer; }
.dl-drawer-toggle[aria-expanded="true"] .dl-drawer-chevron { transform: rotate(180deg); }
.dl-drawer-chevron { transition: transform 200ms ease; }

.dl-timeline-wrap { position: relative; max-height: 480px; overflow-y: auto; }
.dl-timeline-wrap.is-drop-armed { outline: 2px dashed rgba(2, 132, 199, 0.65); outline-offset: -2px; border-radius: 16px; background: rgba(224, 242, 254, 0.24); }
.dl-timeline { position: relative; height: calc(18 * 48px); background: repeating-linear-gradient(to bottom, rgba(15, 23, 42, 0.06) 0, rgba(15, 23, 42, 0.06) 1px, transparent 1px, transparent 48px); }
.dl-hour-label { position: absolute; left: 2px; font-size: 10px; font-weight: 700; opacity: 0.6; }
.dl-block { box-sizing: border-box; position: absolute; left: 42px; right: 4px; border-radius: 12px; padding: 5px 8px; background: rgba(255, 255, 255, 0.94); border: 1px solid rgba(15, 23, 42, 0.14); overflow: hidden; cursor: grab; touch-action: none; user-select: none; }
.dl-block:active { cursor: grabbing; }
.dl-block.is-routine { background: rgba(224, 242, 254, 0.92); border-color: rgba(2, 132, 199, 0.32); }
.dl-block.is-compact { padding: 2px 7px; display: flex; align-items: center; }
.dl-block.is-compact .dl-block-head { width: 100%; align-items: center; font-size: 11px; }
.dl-block.is-compact .dl-block-meta { display: none; }
.dl-block.is-dragging { opacity: 0.35; }
.dl-block.is-live-moving { z-index: 20; box-shadow: 0 14px 30px rgba(15, 23, 42, 0.22); }
.dl-block.is-preview-bumped { outline: 1.5px dashed rgba(2, 132, 199, 0.55); }

.dl-block-head { display: flex; justify-content: space-between; gap: 4px; font-size: 12px; font-weight: 800; }
.dl-block-meta { font-size: 10px; opacity: 0.68; }
.dl-block-remove { border: none; background: transparent; cursor: pointer; font-weight: 800; }
.dl-drop-indicator { position: absolute; left: 42px; right: 4px; border: 2px dashed #0284c7; border-radius: 12px; background: rgba(224, 242, 254, 0.5); pointer-events: none; font-size: 11px; font-weight: 800; padding: 4px 8px; }

.dl-row.dl-type-task, .dl-block.dl-type-task { background: rgba(224, 242, 254, 0.88); border-color: rgba(2, 132, 199, 0.28); color: #0c4a6e; }
.dl-row.dl-type-event, .dl-block.dl-type-event { background: rgba(254, 243, 199, 0.88); border-color: rgba(217, 119, 6, 0.30); color: #78350f; }
.dl-row.dl-type-note, .dl-block.dl-type-note { background: rgba(241, 245, 249, 0.88); border-color: rgba(100, 116, 139, 0.24); color: #334155; }
.dl-row.dl-type-routine, .dl-block.dl-type-routine { background: rgba(237, 233, 254, 0.90); border-color: rgba(124, 58, 237, 0.28); color: #4c1d95; }
.dl-row.is-source-lifted { opacity: 0.32; border-style: dashed; }

.dl-ghost { position: fixed; top: 0; left: 0; z-index: 2147483647; pointer-events: none; transform-origin: center center; padding: 8px 12px; border-radius: 16px; background: rgba(255, 255, 255, 0.96); border: 1.5px solid rgba(2, 132, 199, 0.7); box-shadow: 0 24px 54px rgba(15, 23, 42, 0.28); display: flex; align-items: center; justify-content: space-between; gap: 8px; font-size: 12px; font-weight: 800; overflow: hidden; transition: width 180ms ease, height 180ms ease, border-radius 180ms ease, box-shadow 180ms ease; }
.dl-ghost.is-morphed-block { border-radius: 12px; align-items: flex-start; box-shadow: 0 14px 28px rgba(15, 23, 42, 0.16); }
.dl-ghost, .dl-ghost > * { opacity: 1 !important; visibility: visible !important; content-visibility: visible !important; contain: none !important; }
.dl-ghost-tag { flex-shrink: 0; padding: 2px 7px; border-radius: 999px; font-size: 10px; font-weight: 800; background: #0f172a; color: #fff; pointer-events: none; }

.dl-edge-glow { position: fixed; top: 100px; bottom: 96px; width: 14px; opacity: 0; pointer-events: none; transition: opacity 150ms ease; z-index: 2147483645; }
.dl-edge-left { left: 4px; background: linear-gradient(to right, rgba(2, 132, 199, 0.45), transparent); }
.dl-edge-right { right: 4px; background: linear-gradient(to left, rgba(2, 132, 199, 0.45), transparent); }
.dl-edge-glow.is-active { opacity: 1; }

@media (max-width: 820px) {
  .dl-spread {
    --dl-bottom-edge: -8px;
    --dl-task-lift: calc(148px + env(safe-area-inset-bottom, 0px));
    --dl-timeline-lift: calc(64px + env(safe-area-inset-bottom, 0px));
    display: flex;
    flex-direction: column;
    height: calc(100dvh - var(--dl-top-offset, var(--spread-top-offset, 76px)) - var(--dl-bottom-edge));
    max-height: calc(100dvh - var(--dl-top-offset, var(--spread-top-offset, 76px)) - var(--dl-bottom-edge));
    box-sizing: border-box;
    overflow: hidden;
    overscroll-behavior: none;
  }
  .dl-composer.is-open .dl-composer-sheet {
    left: max(12px, env(safe-area-inset-left, 0px));
    right: max(12px, env(safe-area-inset-right, 0px));
    width: auto;
    min-width: 0;
    max-width: calc(100dvw - 24px);
    max-height: calc(100dvh - env(safe-area-inset-top, 0px) - env(safe-area-inset-bottom, 0px) - 76px);
  }
  .dl-col-pills { display: flex; }
  .dl-board-viewport { flex: 1 1 auto; min-height: 0; overflow: hidden; touch-action: pan-y pinch-zoom; }
  .dl-board-track { display: flex; gap: 0; height: 100%; align-items: flex-start; transition: transform 280ms cubic-bezier(0.22, 1, 0.36, 1); }
  .dl-col { flex: 0 0 100%; min-width: 100%; max-height: 100%; box-sizing: border-box; overflow-y: auto; padding-bottom: var(--dl-task-lift); scroll-padding-bottom: var(--dl-task-lift); overscroll-behavior: contain; -webkit-overflow-scrolling: touch; scrollbar-gutter: stable; }
  .dl-col[data-col="1"] { height: 100%; overflow-y: hidden; padding-bottom: 0; display: flex; flex-direction: column; }
  .dl-col[data-col="1"] .dl-timeline-wrap { flex: 1 1 auto; min-height: 0; max-height: 100%; overflow-y: auto; padding-bottom: var(--dl-timeline-lift); scroll-padding-bottom: var(--dl-timeline-lift); overscroll-behavior: contain; -webkit-overflow-scrolling: touch; }
}

html[data-theme-preset="alabaster"] .dl-spread { --dl-pill-active: var(--surface-pill-hover); --dl-pill-ink: var(--text-primary); }
html[data-theme-preset="sky-frost"] .dl-spread { --dl-pill-active: rgba(224, 242, 254, 0.96); --dl-pill-ink: #0c4a6e; }
html[data-theme-preset="sand-linen"] .dl-spread { --dl-pill-active: rgba(254, 243, 199, 0.95); --dl-pill-ink: #78350f; }
html[data-theme-preset="sage"] .dl-spread { --dl-pill-active: rgba(209, 250, 229, 0.95); --dl-pill-ink: #065f46; }
html[data-theme-preset="high-contrast"] .dl-spread { --dl-pill-active: #09090b; --dl-pill-ink: #ffffff; }
.dl-spread .dl-col-pills .dl-col-thumb { background: var(--dl-pill-active, var(--surface-pill-hover)); }
.dl-spread .dl-col-pills .dl-col-pill.is-active { background: transparent; color: var(--dl-pill-ink, var(--text-primary)); }

.dl-col[data-col="0"] { position: relative; }
.dl-tasks-sticky-top { position: sticky; top: 0; z-index: 25; padding-bottom: 8px; margin-bottom: 4px; background: var(--surface-modal, rgba(255, 255, 255, 0.94)); backdrop-filter: blur(14px); -webkit-backdrop-filter: blur(14px); }
.dl-tasks-head-actions { display: inline-flex; align-items: center; gap: 8px; }
.dl-paused-expandable { position: relative; }
.dl-paused-pill { border: 1px solid rgba(15, 23, 42, 0.14); border-radius: 999px; padding: 3px 10px; background: rgba(255, 255, 255, 0.78); color: rgba(15, 23, 42, 0.78); font-size: 11px; font-weight: 800; cursor: pointer; transition: background 180ms ease, border-color 180ms ease, transform 180ms ease; }
.dl-paused-pill[aria-expanded="true"], .dl-paused-expandable.is-open .dl-paused-pill { background: #0f172a; color: #fff; border-color: #0f172a; }
.dl-paused-popover { position: fixed; z-index: 2147483640; width: min(320px, calc(100vw - 24px)); max-height: 50dvh; overflow-y: auto; overscroll-behavior: contain; -webkit-overflow-scrolling: touch; touch-action: pan-y; padding: 8px; border-radius: 18px; background: var(--surface-modal, rgba(255, 255, 255, 0.97)); color: var(--text-primary, #0f172a); border: 1px solid rgba(15, 23, 42, 0.14); box-shadow: 0 22px 48px rgba(15, 23, 42, 0.26); backdrop-filter: blur(18px) saturate(150%); -webkit-backdrop-filter: blur(18px) saturate(150%); display: flex; flex-direction: column; gap: 6px; }
.dl-paused-popover[hidden] { display: none; }
.dl-row.is-paused { opacity: 0.56; }
.dl-unpause-btn { margin-left: auto; padding: 4px 10px; border-radius: 999px; border: 1px solid rgba(15, 23, 42, 0.16); background: rgba(255, 255, 255, 0.92); color: #0f172a; font-size: 11px; font-weight: 700; cursor: pointer; }
#menuAddAnchor { display: none !important; }

/* Hover-to-scoop multi-drag feedback */
.dl-row.is-scoop-hover {
  position: relative;
  outline: 2px solid rgba(2, 132, 199, 0.72);
  outline-offset: -1px;
  overflow: hidden;
}
.dl-row.is-scoop-hover::after {
  content: "";
  position: absolute;
  inset: 0 auto 0 0;
  width: var(--scoop-progress, 0%);
  background: rgba(2, 132, 199, 0.18);
  pointer-events: none;
  transition: width 80ms linear;
}
.dl-row.is-scooped {
  opacity: 0.42;
  border-style: dashed;
  box-shadow: inset 0 0 0 1.5px rgba(2, 132, 199, 0.65);
}

.dl-ghost.has-stack {
  overflow: visible;
}
.dl-ghost-stack {
  position: absolute;
  left: 6px;
  right: 6px;
  bottom: -6px;
  height: 10px;
  border-radius: 0 0 14px 14px;
  background: rgba(255, 255, 255, 0.88);
  border: 1px solid rgba(2, 132, 199, 0.45);
  box-shadow: 0 10px 22px rgba(15, 23, 42, 0.16);
  pointer-events: none;
  z-index: -1;
  animation: dlScoopPop 220ms cubic-bezier(0.22, 1, 0.36, 1);
}
.dl-ghost-stack::after {
  content: "";
  position: absolute;
  left: 6px;
  right: 6px;
  bottom: -5px;
  height: 8px;
  border-radius: 0 0 12px 12px;
  background: rgba(255, 255, 255, 0.72);
  border: 1px solid rgba(2, 132, 199, 0.3);
}
@keyframes dlScoopPop {
  0% { transform: translateY(-6px) scale(0.96); opacity: 0.4; }
  100% { transform: translateY(0) scale(1); opacity: 1; }
}

.dl-focus-btn {
  width: 24px;
  height: 24px;
  border-radius: 999px;
  border: 1px solid rgba(15, 23, 42, 0.14);
  background: rgba(255, 255, 255, 0.78);
  color: #0f172a;
  font-size: 11px;
  line-height: 1;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  flex-shrink: 0;
  transition: transform 140ms ease, background 140ms ease;
}
.dl-focus-btn:hover { background: #0f172a; color: #fff; }
.dl-focus-btn:active { transform: scale(0.92); }

.dl-dock-morph {
  position: fixed;
  z-index: 9995; /* above #menu-backdrop (9990), just under #di-nav-wrapper (9999) */
  pointer-events: none;
  overflow: hidden;
  background: linear-gradient(180deg, rgba(255, 255, 255, 0.94) 0%, rgba(255, 241, 242, 0.92) 100%);
  border: 1px solid rgba(244, 63, 94, 0.42);
  box-shadow:
    0 18px 44px rgba(15, 23, 42, 0.22),
    inset 0 1px 0 rgba(255, 255, 255, 0.92);
  backdrop-filter: blur(22px) saturate(175%);
  -webkit-backdrop-filter: blur(22px) saturate(175%);
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  padding: 0 14px;
  will-change: left, top, width, height, border-radius, opacity;
}
html.dark-theme .dl-dock-morph {
  background: linear-gradient(180deg, rgba(30, 41, 59, 0.92) 0%, rgba(15, 23, 42, 0.92) 100%);
  border-color: rgba(251, 113, 133, 0.35);
}
.dl-dock-morph-title {
  font-size: 13px;
  font-weight: 700;
  color: var(--text-primary, #0f172a);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.dl-dock-morph-meta {
  font-size: 11px;
  font-weight: 800;
  color: #e11d48;
  flex-shrink: 0;
  transition: opacity 180ms ease;
}
.dl-dock-morph.is-arriving {
  background: rgba(244, 63, 94, 0.16);
  border-color: rgba(244, 63, 94, 0.24);
}
.dl-dock-morph.is-arriving .dl-dock-morph-meta {
  opacity: 0;
}
