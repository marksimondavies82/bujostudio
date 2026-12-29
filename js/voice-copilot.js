/* =====================================================================
   BUJO STUDIO — SHARED THEME TOKENS & PRESETS (SINGLE SOURCE OF TRUTH)
   Presets: topo (default) | dotgrid | cloud-mesh | warm-paper | dusk
   ===================================================================== */

:root {
    --di-ease: cubic-bezier(0.22, 1, 0.36, 1);
    --accent-gradient: linear-gradient(180deg, #0284c7 0%, #0369a1 100%);
    --accent-shadow: 0 6px 16px -6px rgba(2, 132, 199, 0.38);
    --accent-cool: #0284c7;
    --accent-warm: #b45309;
    --accent-botanical: #059669;
    --blur-card: blur(18px) saturate(155%);
    --blur-panel: blur(14px) saturate(135%);
    --blur-modal: blur(28px) saturate(170%);
    --empty-vignette: radial-gradient(circle at 50% 42%, transparent 45%, rgba(15, 23, 42, 0.035) 100%);
}

html.dark-theme {
    --accent-gradient: linear-gradient(180deg, #38bdf8 0%, #0284c7 100%);
    --accent-shadow: 0 6px 18px -6px rgba(56, 189, 248, 0.38);
    --empty-vignette: radial-gradient(circle at 50% 42%, transparent 42%, rgba(2, 6, 23, 0.45) 100%);
}

/* 1. TOPO (Default — light concentric rings + floating glass shadows) */
:root,
html[data-theme-preset="topo"] {
    --bg-base: #effcf6;
    --bg-mesh:
        repeating-radial-gradient(circle at 20% 28%, rgba(16, 185, 129, 0.09) 0, rgba(16, 185, 129, 0.09) 2px, transparent 2px, transparent 28px),
        repeating-radial-gradient(circle at 82% 72%, rgba(14, 165, 233, 0.08) 0, rgba(14, 165, 233, 0.08) 2px, transparent 2px, transparent 34px),
        linear-gradient(160deg, #effcf6 0%, #e4f3fc 100%);
    --text-primary: #0f172a;
    --text-secondary: #334155;
    --text-muted: #64748b;
    --surface-glass: rgba(255, 255, 255, 0.80);
    --surface-glass-border: rgba(255, 255, 255, 0.90);
    --surface-glass-shadow: 0 10px 26px rgba(15, 23, 42, 0.08), 0 2px 6px rgba(15, 23, 42, 0.04);
    --surface-panel: rgba(255, 255, 255, 0.68);
    --surface-panel-border: rgba(15, 23, 42, 0.08);
    --surface-panel-shadow: 0 4px 14px rgba(15, 23, 42, 0.04);
    --surface-pill: rgba(255, 255, 255, 0.90);
    --surface-pill-hover: #ffffff;
    --surface-pill-border: rgba(15, 23, 42, 0.12);
    --surface-modal: rgba(250, 252, 255, 0.95);
    --surface-modal-border: rgba(255, 255, 255, 0.92);
    --surface-sheet: rgba(250, 252, 255, 0.88);
    --surface-sheet-border: rgba(255, 255, 255, 0.88);
    --surface-input: #ffffff;
    --surface-input-focus: #ffffff;
}

/* 2. DOT GRID (Analog notebook with subtle corner wash for empty days) */
html[data-theme-preset="dotgrid"] {
    --bg-base: #f7f8fa;
    --bg-mesh:
        radial-gradient(at 15% 12%, rgba(14, 165, 233, 0.08) 0px, transparent 46%),
        radial-gradient(at 88% 82%, rgba(16, 185, 129, 0.07) 0px, transparent 50%),
        radial-gradient(rgba(15, 23, 42, 0.14) 1px, transparent 1px);
    --text-primary: #0f172a;
    --text-secondary: #475569;
    --text-muted: #64748b;
    --surface-glass: rgba(255, 255, 255, 0.84);
    --surface-glass-border: rgba(255, 255, 255, 0.92);
    --surface-glass-shadow: 0 10px 26px rgba(15, 23, 42, 0.07), 0 2px 6px rgba(15, 23, 42, 0.04);
    --surface-panel: rgba(255, 255, 255, 0.72);
    --surface-panel-border: rgba(15, 23, 42, 0.08);
    --surface-panel-shadow: 0 2px 10px rgba(15, 23, 42, 0.03);
    --surface-pill: rgba(255, 255, 255, 0.92);
    --surface-pill-hover: #ffffff;
    --surface-pill-border: rgba(15, 23, 42, 0.12);
    --surface-modal: rgba(255, 255, 255, 0.96);
    --surface-modal-border: rgba(255, 255, 255, 0.92);
    --surface-sheet: rgba(255, 255, 255, 0.90);
    --surface-sheet-border: rgba(255, 255, 255, 0.88);
    --surface-input: #ffffff;
    --surface-input-focus: #ffffff;
}

/* 3. CLOUD MESH (Soft pastel aurora ribbons) */
html[data-theme-preset="cloud-mesh"] {
    --bg-base: #eef2ff;
    --bg-mesh:
        radial-gradient(ellipse at 14% 18%, rgba(215, 198, 255, 0.78) 0%, transparent 52%),
        radial-gradient(ellipse at 86% 24%, rgba(125, 211, 252, 0.66) 0%, transparent 50%),
        radial-gradient(ellipse at 52% 88%, rgba(167, 243, 208, 0.45) 0%, transparent 55%),
        linear-gradient(155deg, #e0e7ff 0%, #f0f9ff 100%);
    --text-primary: #0f172a;
    --text-secondary: #334155;
    --text-muted: #64748b;
    --surface-glass: rgba(255, 255, 255, 0.76);
    --surface-glass-border: rgba(255, 255, 255, 0.88);
    --surface-glass-shadow: 0 12px 28px rgba(30, 41, 82, 0.10), 0 2px 6px rgba(15, 23, 42, 0.04);
    --surface-panel: rgba(255, 255, 255, 0.64);
    --surface-panel-border: rgba(255, 255, 255, 0.78);
    --surface-panel-shadow: 0 4px 14px rgba(30, 41, 82, 0.05);
    --surface-pill: rgba(255, 255, 255, 0.88);
    --surface-pill-hover: #ffffff;
    --surface-pill-border: rgba(15, 23, 42, 0.11);
    --surface-modal: rgba(252, 253, 255, 0.95);
    --surface-modal-border: rgba(255, 255, 255, 0.92);
    --surface-sheet: rgba(252, 253, 255, 0.88);
    --surface-sheet-border: rgba(255, 255, 255, 0.88);
    --surface-input: #ffffff;
    --surface-input-focus: #ffffff;
}

/* 4. WARM PAPER (Linen + subtle contour lines for late-day comfort) */
html[data-theme-preset="warm-paper"] {
    --bg-base: #f6efe4;
    --bg-mesh:
        repeating-radial-gradient(circle at 88% 14%, rgba(180, 83, 9, 0.06) 0, rgba(180, 83, 9, 0.06) 1.5px, transparent 1.5px, transparent 32px),
        radial-gradient(at 15% 12%, rgba(253, 230, 138, 0.36) 0%, transparent 52%),
        linear-gradient(160deg, #f7f1e7 0%, #efe7da 100%);
    --text-primary: #1c1917;
    --text-secondary: #57534e;
    --text-muted: #78716c;
    --surface-glass: rgba(255, 252, 247, 0.82);
    --surface-glass-border: rgba(255, 255, 255, 0.90);
    --surface-glass-shadow: 0 10px 26px rgba(68, 64, 60, 0.09), 0 2px 6px rgba(68, 64, 60, 0.04);
    --surface-panel: rgba(255, 252, 247, 0.68);
    --surface-panel-border: rgba(120, 53, 15, 0.09);
    --surface-panel-shadow: 0 3px 12px rgba(68, 64, 60, 0.04);
    --surface-pill: rgba(255, 252, 247, 0.90);
    --surface-pill-hover: #fffdf9;
    --surface-pill-border: rgba(120, 53, 15, 0.14);
    --surface-modal: rgba(255, 252, 247, 0.96);
    --surface-modal-border: rgba(255, 255, 255, 0.92);
    --surface-sheet: rgba(255, 252, 247, 0.90);
    --surface-sheet-border: rgba(120, 53, 15, 0.12);
    --surface-input: #fffdf9;
    --surface-input-focus: #ffffff;
}

/* 5. DUSK (Nocturne — dark mode with contour rings & horizon glow) */
html[data-theme-preset="dusk"],
html.dark-theme[data-theme-preset="dusk"] {
    --bg-base: #0b1120;
    --bg-mesh:
        repeating-radial-gradient(circle at 22% 30%, rgba(125, 211, 252, 0.07) 0, rgba(125, 211, 252, 0.07) 1.5px, transparent 1.5px, transparent 30px),
        radial-gradient(ellipse at 18% 14%, rgba(251, 146, 60, 0.16) 0%, transparent 50%),
        radial-gradient(ellipse at 84% 82%, rgba(99, 102, 241, 0.24) 0%, transparent 55%),
        linear-gradient(160deg, #161838 0%, #0b1120 100%);
    --text-primary: #f8fafc;
    --text-secondary: #cbd5e1;
    --text-muted: #94a3b8;
    --surface-glass: rgba(15, 23, 42, 0.72);
    --surface-glass-border: rgba(255, 255, 255, 0.18);
    --surface-glass-shadow: 0 14px 34px rgba(2, 6, 23, 0.58), inset 0 1px 0 rgba(255, 255, 255, 0.08);
    --surface-panel: rgba(30, 41, 59, 0.62);
    --surface-panel-border: rgba(255, 255, 255, 0.12);
    --surface-panel-shadow: 0 6px 18px rgba(2, 6, 23, 0.35);
    --surface-pill: rgba(30, 41, 59, 0.84);
    --surface-pill-hover: rgba(51, 65, 85, 0.94);
    --surface-pill-border: rgba(255, 255, 255, 0.16);
    --surface-modal: rgba(15, 23, 42, 0.94);
    --surface-modal-border: rgba(255, 255, 255, 0.18);
    --surface-sheet: rgba(15, 23, 42, 0.88);
    --surface-sheet-border: rgba(255, 255, 255, 0.16);
    --surface-input: #0b1120;
    --surface-input-focus: #111a2e;
}

/* Dark-mode guards for light presets when user toggles Dark Glass manually */
html.dark-theme:not([data-theme-preset="dusk"]) {
    --bg-base: #0b1120;
    --bg-mesh:
        repeating-radial-gradient(circle at 78% 24%, rgba(56, 189, 248, 0.06) 0, rgba(56, 189, 248, 0.06) 1.5px, transparent 1.5px, transparent 32px),
        radial-gradient(ellipse at 20% 80%, rgba(16, 185, 129, 0.08) 0%, transparent 55%),
        linear-gradient(160deg, #0f172a 0%, #090d16 100%);
    --text-primary: #f8fafc;
    --text-secondary: #cbd5e1;
    --text-muted: #94a3b8;
    --surface-glass: rgba(15, 23, 42, 0.72);
    --surface-glass-border: rgba(255, 255, 255, 0.16);
    --surface-glass-shadow: 0 14px 34px rgba(2, 6, 23, 0.56);
    --surface-panel: rgba(30, 41, 59, 0.62);
    --surface-panel-border: rgba(255, 255, 255, 0.12);
    --surface-pill: rgba(30, 41, 59, 0.82);
    --surface-pill-hover: rgba(51, 65, 85, 0.94);
    --surface-pill-border: rgba(255, 255, 255, 0.16);
    --surface-modal: rgba(15, 23, 42, 0.94);
    --surface-modal-border: rgba(255, 255, 255, 0.18);
    --surface-sheet: rgba(15, 23, 42, 0.88);
    --surface-sheet-border: rgba(255, 255, 255, 0.16);
    --surface-input: #0b1120;
    --surface-input-focus: #111a2e;
}

html, body {
    font-family: -apple-system, BlinkMacSystemFont, "SF Pro Text", "SF Pro Display", "Inter", system-ui, sans-serif;
    color: var(--text-primary);
    min-height: 100vh;
    max-width: 100%;
    overflow-x: clip;
    background-color: var(--bg-base);
    -webkit-font-smoothing: antialiased;
}

/* Fixed backdrop + subtle vignette so empty spreads keep depth */
body::before {
    content: "";
    position: fixed;
    inset: 0;
    z-index: -1;
    pointer-events: none;
    background-color: var(--bg-base);
    background-image: var(--empty-vignette), var(--bg-mesh);
    background-size: 100% 100%, 100% 100%;
}
html[data-theme-preset="dotgrid"] body::before {
    background-image: var(--empty-vignette), var(--bg-mesh);
    background-size: 100% 100%, 100% 100%, 100% 100%, 18px 18px;
}

html[data-spread-scroll-lock="true"],
html[data-spread-scroll-lock="true"] body {
    height: 100dvh !important;
    max-height: 100dvh !important;
    overflow: hidden !important;
    overscroll-behavior: none !important;
}
html[data-spread-scroll-lock="true"] body {
    position: fixed !important;
    inset: 0 !important;
    width: 100% !important;
}

/* Shared spread primitives (kept scoped away from #dynamic-island) */
.liquid-glass {
    background: var(--surface-glass);
    backdrop-filter: var(--blur-card);
    -webkit-backdrop-filter: var(--blur-card);
    border: 1px solid var(--surface-glass-border);
    box-shadow: var(--surface-glass-shadow);
}
.liquid-panel {
    background: var(--surface-panel);
    backdrop-filter: var(--blur-panel);
    -webkit-backdrop-filter: var(--blur-panel);
    border: 1px solid var(--surface-panel-border);
    box-shadow: var(--surface-panel-shadow);
}
.liquid-pill {
    background: var(--surface-pill);
    border: 1px solid var(--surface-pill-border);
}
.liquid-accent {
    background: var(--accent-gradient);
    border: 1px solid rgba(255, 255, 255, 0.2);
    box-shadow: var(--accent-shadow);
    color: #ffffff;
}
.liquid-modal {
    background: var(--surface-modal);
    backdrop-filter: var(--blur-modal);
    -webkit-backdrop-filter: var(--blur-modal);
    border: 1px solid var(--surface-modal-border);
    color: var(--text-primary);
}
.liquid-input {
    background: var(--surface-input);
    border: 1px solid var(--surface-pill-border);
    color: var(--text-primary);
}

.no-scrollbar::-webkit-scrollbar { display: none; }
.no-scrollbar { -ms-overflow-style: none; scrollbar-width: none; }

.today-deck-viewport { position: relative; overflow: hidden; touch-action: pan-y pinch-zoom; }
.today-deck-track { display: flex; flex-direction: row; flex-wrap: nowrap; align-items: flex-start; width: 100%; transition: transform 0.36s var(--di-ease); will-change: transform; }
.today-deck-slide { flex: 0 0 100%; width: 100%; max-width: 100%; min-width: 0; box-sizing: border-box; }

.stack-drawer { display: grid; grid-template-rows: 0fr; transition: grid-template-rows 0.34s var(--di-ease), opacity 0.24s ease; opacity: 0; }
.stack-drawer.is-open { grid-template-rows: 1fr; opacity: 1; }
.stack-drawer-inner { overflow: hidden; }

.bujo-spread:not(#dynamic-island *) { display: flex; flex-direction: column; gap: 14px; color: var(--text-primary); }
.bujo-card:not(#dynamic-island *) {
    background: var(--surface-glass);
    backdrop-filter: var(--blur-card);
    -webkit-backdrop-filter: var(--blur-card);
    border: 1px solid var(--surface-glass-border);
    box-shadow: var(--surface-glass-shadow);
    border-radius: 22px;
    padding: 16px 18px;
}
.bujo-section-label:not(#dynamic-island *) {
    font-size: 11px;
    font-weight: 700;
    letter-spacing: 0.08em;
    text-transform: uppercase;
    color: var(--text-muted);
}
.bujo-checklist-row:not(#dynamic-island *) {
    display: flex;
    align-items: center;
    gap: 12px;
    padding: 10px 12px;
    border-radius: 15px;
    background: var(--surface-panel);
    border: 1px solid var(--surface-panel-border);
}
.bujo-checklist-meta:not(#dynamic-island *) {
    margin-left: auto;
    font-size: 11px;
    color: var(--text-muted);
    white-space: nowrap;
}
