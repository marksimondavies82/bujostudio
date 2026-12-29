/* =====================================================================
   BUJO INTEGRATED — FINE-LINE SHEET, 4 PRESETS & LIQUID-GLASS DOCK
   ===================================================================== */
:root {
  --di-ease: cubic-bezier(0.22, 1, 0.36, 1);
  --ease-spring: cubic-bezier(0.34, 1.36, 0.64, 1);
  --menu-opacity: 0.78;
  --di-fill: 0%;
  --di-fill-bg: linear-gradient(90deg, rgba(213, 75, 255, 0.32), rgba(124, 92, 255, 0.28), rgba(55, 223, 255, 0.34));
  --glass-border: rgba(255, 255, 255, 0.78);
  --glass-shadow: 0 18px 44px rgba(15, 23, 42, 0.20);
  --droplet-divider: rgba(15, 23, 42, 0.14);
  --droplet-wave: #0f172a;
  --sheet-bg: rgba(255, 255, 255, 0.46);
  --hairline: rgba(15, 23, 42, 0.14);
  --hairline-strong: rgba(15, 23, 42, 0.24);
  --sheet-hover: rgba(255, 255, 255, 0.34);
  --text-primary: #0f172a;
  --text-secondary: #334155;
  --text-muted: #64748b;
  --surface-modal: rgba(248, 250, 255, 0.92);
  --surface-pill: rgba(255, 255, 255, 0.36);
  --surface-input: rgba(255, 255, 255, 0.68);
}

html.dark-theme,
html[data-theme-preset="dusk"] {
  --glass-border: rgba(255, 255, 255, 0.28);
  --glass-shadow: 0 22px 54px rgba(0, 0, 0, 0.62);
  --droplet-divider: rgba(255, 255, 255, 0.15);
  --droplet-wave: #f8fafc;
  --sheet-bg: rgba(15, 23, 42, 0.46);
  --hairline: rgba(255, 255, 255, 0.14);
  --hairline-strong: rgba(255, 255, 255, 0.28);
  --sheet-hover: rgba(255, 255, 255, 0.08);
  --text-primary: #f8fafc;
  --text-secondary: #cbd5e1;
  --text-muted: #94a3b8;
  --surface-modal: rgba(15, 23, 42, 0.94);
  --surface-pill: rgba(255, 255, 255, 0.12);
  --surface-input: rgba(11, 17, 32, 0.82);
}

/* 4 Theme Presets (Aurora Mesh, Dot-Grid Mist, Topographic, Nocturne Dusk) */
html, html[data-theme-preset="aurora"] {
  --bg-base: #c7d2fe;
  --bg-mesh:
    radial-gradient(ellipse at 14% 18%, rgba(215, 198, 255, 0.95) 0%, transparent 45%),
    radial-gradient(ellipse at 86% 22%, rgba(125, 211, 252, 0.80) 0%, transparent 42%),
    radial-gradient(ellipse at 74% 84%, rgba(129, 140, 248, 0.85) 0%, transparent 46%),
    linear-gradient(135deg, #c7d2fe, #a5b4fc 52%, #93c5fd);
}
html[data-theme-preset="dotgrid"] {
  --bg-base: #f8fafc;
  --sheet-bg: rgba(255, 255, 255, 0.62);
  --bg-mesh:
    radial-gradient(circle, rgba(15, 23, 42, 0.16) 1.1px, transparent 1.1px),
    radial-gradient(ellipse at 18% 15%, rgba(254, 243, 199, 0.85) 0%, transparent 45%),
    radial-gradient(ellipse at 84% 78%, rgba(186, 230, 253, 0.85) 0%, transparent 48%),
    linear-gradient(160deg, #f8fafc 0%, #e2e8f0 55%, #eef2ff 100%);
}
html[data-theme-preset="topo"] {
  --bg-base: #60a5fa;
  --sheet-bg: rgba(255, 255, 255, 0.36);
  --bg-mesh:
    url("data:image/svg+xml,%3Csvg width='360' height='360' viewBox='0 0 360 360' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='none' stroke='rgba(255,255,255,0.28)' stroke-width='1.2'%3E%3Cpath d='M-20 80 C60 20, 140 140, 220 80 C300 20, 340 110, 380 70'/%3E%3Cpath d='M-20 140 C70 70, 150 200, 240 130 C310 75, 345 160, 380 120'/%3E%3Cpath d='M-20 200 C80 120, 170 250, 260 180 C320 135, 350 215, 380 175'/%3E%3Cpath d='M-20 260 C90 175, 180 300, 275 235 C330 195, 355 270, 380 230'/%3E%3C/g%3E%3C/svg%3E"),
    linear-gradient(135deg, #6ee7b7, #60a5fa 55%, #818cf8);
}
html[data-theme-preset="dusk"] {
  --bg-base: #0b1120;
  --bg-mesh:
    radial-gradient(ellipse at 18% 20%, rgba(139, 92, 246, 0.42) 0%, transparent 44%),
    radial-gradient(ellipse at 82% 78%, rgba(56, 189, 248, 0.34) 0%, transparent 46%),
    linear-gradient(145deg, #0b1120 0%, #111827 52%, #1e1b4b 100%);
}

html, body {
  margin: 0;
  min-height: 100dvh;
  color: var(--text-primary);
  background-color: var(--bg-base);
  font-family: -apple-system, BlinkMacSystemFont, "SF Pro Text", "Inter", system-ui, sans-serif;
}

body::before {
  content: "";
  position: fixed;
  inset: 0;
  z-index: -1;
  pointer-events: none;
  background-color: var(--bg-base);
  background-image: var(--bg-mesh);
}
html[data-theme-preset="dotgrid"] body::before { background-size: 22px 22px, auto, auto, auto; }
html[data-theme-preset="topo"] body::before { background-size: 360px 360px, auto; }

html[data-spread-scroll-lock="true"],
html[data-spread-scroll-lock="true"] body,
html.dock-sheet-open,
html.dock-sheet-open body {
  height: 100dvh;
  overflow: hidden;
  overscroll-behavior: none;
}

/* Fine-line sheet flattening for spreads */
.bujo-sheet-mode .bujo-card:not(#dynamic-island *),
.dl-board-track .dl-col.bujo-card {
  background: transparent;
  backdrop-filter: none;
  -webkit-backdrop-filter: none;
  border: none;
  border-radius: 0;
  box-shadow: none;
}

/* Backdrop & elevated dock shell */
#menu-backdrop {
  position: fixed;
  inset: 0;
  z-index: 9990;
  background: rgba(15, 23, 42, 0.18);
  backdrop-filter: blur(4px);
  -webkit-backdrop-filter: blur(4px);
  transition: opacity 220ms ease;
}
#menu-backdrop.is-hidden { opacity: 0; pointer-events: none; }

#di-nav-wrapper {
  position: fixed;
  left: 0;
  right: 0;
  bottom: max(18px, env(safe-area-inset-bottom));
  z-index: 9999;
  display: flex;
  justify-content: center;
  padding: 0 12px;
  pointer-events: none;
}

#dynamic-island {
  pointer-events: auto;
  position: relative;
  isolation: isolate;
  width: 64px;
  max-width: min(400px, calc(100vw - 24px));
  border-radius: 40px;
  color: var(--text-primary);
  background: linear-gradient(145deg, rgba(255,255,255,0.32), rgba(255,255,255,0.10) 50%, rgba(255,255,255,0.20));
  border: 1.5px solid var(--glass-border);
  box-shadow: var(--glass-shadow), inset 0 1px 2px rgba(255, 255, 255, 0.65);
  backdrop-filter: blur(22px) saturate(185%);
  -webkit-backdrop-filter: blur(22px) saturate(185%);
  overflow: hidden;
  transition: width 340ms var(--di-ease), border-radius 340ms var(--di-ease);
}
#dynamic-island:is(.mode-menu, .mode-timer-card, .mode-live, .mode-context-bar) {
  width: min(360px, calc(100vw - 24px));
}
#dynamic-island:is(.mode-menu, .mode-timer-card) { border-radius: 26px; }

/* Isolated liquid-fill layer behind crisp foreground controls */
.di-liquid-layer {
  position: absolute;
  inset: 0;
  z-index: 0;
  pointer-events: none;
  overflow: hidden;
  border-radius: inherit;
}
.di-liquid-fill {
  position: absolute;
  inset: 0;
  transform-origin: left center;
  transform: scaleX(0);
  background: var(--di-fill-bg);
  will-change: transform;
}

#dynamic-island > :not(.di-liquid-layer) { position: relative; z-index: 1; }
.island-bar-stage { position: relative; height: 60px; width: 100%; display: flex; align-items: center; justify-content: center; }
.island-divider { height: 1px; background: var(--droplet-divider); }
.island-panel-body { padding: 14px; max-height: min(72dvh, 540px); overflow-y: auto; }
.island-expand-drawer { display: grid; grid-template-rows: 0fr; opacity: 0; pointer-events: none; transition: grid-template-rows 380ms var(--di-ease), opacity 220ms ease; }
#dynamic-island:is(.mode-menu, .mode-timer-card) .island-expand-drawer { grid-template-rows: 1fr; opacity: 1; pointer-events: auto; }
.island-expand-inner { overflow: hidden; min-height: 0; }
.island-rest-btn, .island-left-menu-btn, .dock-tab-btn { border: none; background: transparent; color: inherit; cursor: pointer; display: inline-flex; align-items: center; justify-content: center; }
.island-rest-btn { position: absolute; inset: 0; }
.island-five-icons { display: flex; align-items: center; justify-content: space-around; width: 100%; padding: 0 10px; opacity: 0; pointer-events: none; }
#dynamic-island.mode-menu:not(.mode-context-bar) .island-five-icons { opacity: 1; pointer-events: auto; }
#dynamic-island.mode-menu .island-rest-btn { opacity: 0; pointer-events: none; }
.dock-tab-btn { width: 44px; height: 44px; border-radius: 22px; }
.dock-tab-btn.is-active { background: rgba(75, 165, 255, 0.22); border: 1px solid rgba(160, 215, 255, 0.85); }
.island-left-menu-btn { position: absolute; left: 9px; top: 50%; transform: translateY(-50%); width: 46px; height: 46px; border-radius: 999px; opacity: 0; pointer-events: none; }
#dynamic-island:is(.mode-live, .mode-timer-card, .mode-context-bar) .island-left-menu-btn { opacity: 1; pointer-events: auto; }
.island-live-slot { position: absolute; left: 62px; right: 12px; top: 0; bottom: 0; display: flex; align-items: center; justify-content: space-between; gap: 8px; }
