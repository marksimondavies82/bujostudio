(() => {
    if (typeof app === 'undefined') return;

    const ICONS = {
        menu:     '<svg class="bare-icon" fill="none" stroke="currentColor" viewBox="0 0 24 24"><rect x="4" y="4" width="6.5" height="6.5" rx="1.8"/><rect x="13.5" y="4" width="6.5" height="6.5" rx="1.8"/><rect x="4" y="13.5" width="6.5" height="6.5" rx="1.8"/><rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1.8"/></svg>',
        focus:    '<svg class="bare-icon" fill="none" stroke="currentColor" viewBox="0 0 24 24"><circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4.5"/><circle cx="12" cy="12" r="1.4" fill="currentColor" stroke="none"/></svg>',
        plus:     '<svg class="bare-icon" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" d="M12 5v14M5 12h14"/></svg>',
        tools:    '<svg class="bare-icon" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M12 3l1.7 5.3L19 10l-5.3 1.7L12 17l-1.7-5.3L5 10l5.3-1.7L12 3z"/></svg>',
        voice:    '<svg class="bare-icon" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M12 3a3 3 0 00-3 3v6a3 3 0 006 0V6a3 3 0 00-3-3z"/><path stroke-linecap="round" stroke-linejoin="round" d="M19 10v2a7 7 0 01-14 0v-2m7 9v4m-4 0h8"/></svg>',
        daily:    '<svg class="bare-icon-sm" fill="none" stroke="currentColor" viewBox="0 0 24 24"><circle cx="12" cy="12" r="4"/><path stroke-linecap="round" d="M12 2.5v2.2m0 14.6v2.2M5.28 5.28l1.55 1.55m10.34 10.34l1.55 1.55M2.5 12h2.2m14.6 0h2.2"/></svg>',
        triage:   '<svg class="bare-icon-sm" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M4 13h4l2 3h4l2-3h4v5a2 2 0 01-2 2H6a2 2 0 01-2-2v-5z"/><path stroke-linecap="round" stroke-linejoin="round" d="M5 13l2-7h10l2 7"/></svg>',
        projects: '<svg class="bare-icon-sm" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M3 7a2 2 0 012-2h4l2 2h8a2 2 0 012 2v8a2 2 0 01-2 2H5a2 2 0 01-2-2V7z"/></svg>',
        future:   '<svg class="bare-icon-sm" fill="none" stroke="currentColor" viewBox="0 0 24 24"><rect x="3.5" y="5" width="17" height="15.5" rx="3"/><path stroke-linecap="round" d="M8 3v4M16 3v4M3.5 9.5h17"/></svg>',
        habits:   '<svg class="bare-icon-sm" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"/></svg>',
        films:    '<svg class="bare-icon-sm" fill="none" stroke="currentColor" viewBox="0 0 24 24"><rect x="3.5" y="5" width="17" height="14" rx="2.5"/><path stroke-linecap="round" d="M7.5 5v14M16.5 5v14M3.5 12h17"/></svg>',
        timer:    '<svg class="bare-icon-sm" fill="none" stroke="currentColor" viewBox="0 0 24 24"><circle cx="12" cy="13" r="8"/><path stroke-linecap="round" d="M12 9v4l2.5 1.5M9.5 2.5h5"/></svg>',
        sun:      '<svg class="bare-icon-sm" fill="none" stroke="currentColor" viewBox="0 0 24 24"><circle cx="12" cy="12" r="4"/><path stroke-linecap="round" d="M12 3v2m0 14v2M4.93 4.93l1.41 1.41m11.32 11.32l1.41 1.41M3 12h2m14 0h2"/></svg>',
        moon:     '<svg class="bare-icon-sm" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M21 12.79A9 9 0 1111.21 3 7 7 0 0021 12.79z"/></svg>',
        settings: '<svg class="bare-icon-sm" fill="none" stroke="currentColor" viewBox="0 0 24 24"><circle cx="12" cy="12" r="3"/><path stroke-linecap="round" stroke-linejoin="round" d="M19.4 15a1.65 1.65 0 00.33 1.82l.06.06a2 2 0 11-2.83 2.83l-.06-.06a1.65 1.65 0 00-1.82-.33 1.65 1.65 0 00-1 1.51V21a2 2 0 11-4 0v-.09a1.65 1.65 0 00-1-1.51 1.65 1.65 0 00-1.82.33l-.06.06a2 2 0 11-2.83-2.83l.06-.06a1.65 1.65 0 00.33-1.82 1.65 1.65 0 00-1.51-1H3a2 2 0 110-4h.09a1.65 1.65 0 001.51-1 1.65 1.65 0 00-.33-1.82l-.06-.06a2 2 0 112.83-2.83l.06.06a1.65 1.65 0 001.82.33H9a1.65 1.65 0 001-1.51V3a2 2 0 114 0v.09a1.65 1.65 0 001 1.51 1.65 1.65 0 001.82-.33l.06-.06a2 2 0 112.83 2.83l-.06.06a1.65 1.65 0 00-.33 1.82V9c.26.604.852.997 1.51 1H21a2 2 0 110 4h-.09a1.65 1.65 0 00-1.51 1z"/></svg>',
        note:     '<svg class="bare-icon-sm" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M9 12h6m-6 4h4m-7 4h10a2 2 0 002-2V6a2 2 0 00-2-2H8a2 2 0 00-2 2v12a2 2 0 002 2z"/></svg>',
        sparkle:  '<svg class="bare-icon-sm" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M12 3l1.7 5.3L19 10l-5.3 1.7L12 17l-1.7-5.3L5 10l5.3-1.7L12 3z"/></svg>',
        pause:    '<svg class="bare-icon-sm" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2.2" d="M8 5v14M16 5v14"/></svg>',
        play:     '<svg class="bare-icon-sm" fill="currentColor" viewBox="0 0 24 24"><path d="M8 5.5v13l11-6.5-11-6.5z"/></svg>',
        stop:     '<svg class="bare-icon-sm" fill="currentColor" viewBox="0 0 24 24"><rect x="6" y="6" width="12" height="12" rx="2.2"/></svg>',
        collapse: '<svg class="bare-icon-sm" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2.2" d="M6 9l6 6 6-6"/></svg>',
    };

    const TAB_ACCENTS = {
        index: 'rgba(14, 165, 233, 0.14)',
        focus: 'rgba(244, 63, 94, 0.16)',
        capture: 'rgba(15, 23, 42, 0.10)',
        tools: 'rgba(168, 85, 247, 0.15)',
        voice: 'rgba(16, 185, 129, 0.16)',
        settings: 'rgba(99, 102, 241, 0.15)',
    };

    const VALID_PRESETS = ['topo', 'dotgrid', 'cloud-mesh', 'warm-paper', 'dusk'];
    const LEGACY_PRESET_MAP = {
        aurora: 'cloud-mesh',
        'sand-linen': 'warm-paper',
        alabaster: 'topo',
        'sky-frost': 'topo',
        sage: 'topo',
        'high-contrast': 'dotgrid',
    };
    const normalizePreset = (preset) => {
        if (typeof window.BuJoTheme?.normalizeThemePreset === 'function') {
            return window.BuJoTheme.normalizeThemePreset(preset);
        }
        const raw = String(preset || '').trim();
        if (VALID_PRESETS.includes(raw)) return raw;
        return LEGACY_PRESET_MAP[raw] || 'topo';
    };

    const UNDO_DURATION_MS = 3000;
    const CELEBRATE_DURATION_MS = 3500;
    const MORPH_EASE = 'cubic-bezier(0.22, 1, 0.36, 1)';
    const DEFAULT_MENU_OPACITY = 0.78;

    const fmtMMSS = (s) => `${String(Math.floor(Math.max(0, s) / 60)).padStart(2, '0')}:${String(Math.max(0, s) % 60).padStart(2, '0')}`;

    const clampMenuOpacity = (val) => {
        const num = Number(val);
        if (!Number.isFinite(num)) return DEFAULT_MENU_OPACITY;
        const alpha = num > 1 ? num / 100 : num;
        return Math.min(0.98, Math.max(0.45, alpha));
    };

    const hexToRgb = (hex) => {
        const clean = String(hex || '').replace('#', '');
        if (clean.length !== 6) return [255, 255, 255];
        return [
            parseInt(clean.slice(0, 2), 16),
            parseInt(clean.slice(2, 4), 16),
            parseInt(clean.slice(4, 6), 16),
        ];
    };

    const supportsColorMix = () => {
        try {
            return typeof CSS !== 'undefined' && typeof CSS.supports === 'function' && CSS.supports('color: color-mix(in srgb, #fff 50%, transparent)');
        } catch {
            return false;
        }
    };

    const escapeText = (val) => {
        if (typeof app.escapeHtml === 'function') return app.escapeHtml(val);
        return String(val ?? '')
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#39;');
    };

    function pickSpreadIcon(item) {
        const key = `${item.id || ''} ${item.label || ''}`.toLowerCase();
        if (key.includes('daily')) return ICONS.daily;
        if (key.includes('inbox') || key.includes('triage')) return ICONS.triage;
        if (key.includes('project')) return ICONS.projects;
        if (key.includes('future') || key.includes('week') || key.includes('month')) return ICONS.future;
        if (key.includes('habit') || key.includes('mood') || key.includes('goal')) return ICONS.habits;
        if (key.includes('film') || key.includes('movie') || key.includes('diary')) return ICONS.films;
        return ICONS.note;
    }

    function rowHtml(iconSvg, label, badge, isActive, onClickJs) {
        return `
            <button type="button" onclick="${onClickJs}" class="menu-item-row ${isActive ? 'is-active' : ''}">
                <div class="flex items-center gap-3 min-w-0">
                    ${iconSvg}
                    <span class="text-xs sm:text-[13px] ${isActive ? 'font-bold' : 'font-medium'} truncate">${escapeText(label)}</span>
                </div>
                ${badge ? `<span class="text-[10px] font-bold px-2 py-0.5 rounded-full bg-white/35 tabular-nums shrink-0">${escapeText(badge)}</span>` : ''}
            </button>
        `;
    }

    function getTimerCardTargetRect() {
        const width = Math.min(360, window.innerWidth - 24);
        const left = (window.innerWidth - width) / 2;
        const island = document.getElementById('dynamic-island');
        const rect = island?.getBoundingClientRect();
        const estimatedHeight = rect && rect.height > 120 && rect.height < window.innerHeight * 0.78
            ? rect.height
            : 290;
        const bottom = window.innerHeight - 18;
        return {
            left,
            width,
            bottom,
            top: Math.max(72, bottom - estimatedHeight),
            height: estimatedHeight,
        };
    }

    const initialPreset = (() => {
        try {
            return normalizePreset(localStorage.getItem('bujo_theme_preset_v1') || 'topo');
        } catch {
            return 'topo';
        }
    })();

    const ARCH_THEME_KEY = 'bujo_studio_theme_v2';
function ensureBottomArchSheet(appRef) {
    if (document.getElementById('bottomArchSheet')) return;
    const sheet = document.createElement('section');
    sheet.id = 'bottomArchSheet';
    sheet.className = 'bottom-arch-sheet';
    sheet.dataset.sheetMode = 'index';
    sheet.innerHTML = `
        <svg class="arch-progress-svg" viewBox="0 0 412 82" preserveAspectRatio="none" aria-hidden="true">
            <defs>
                <clipPath id="archProgressClip">
                    <rect id="archProgressClipRect" x="0" y="0" width="412" height="82"/>
                </clipPath>
            </defs>
            <path d="M 0 46 Q 206 -2 412 46" fill="none" stroke="rgba(109,40,217,0.18)" stroke-width="4"/>
            <g clip-path="url(#archProgressClip)">
                <path d="M 0 46 Q 206 -2 412 46" fill="none" stroke="#6d28d9" stroke-width="4.5" stroke-linecap="round"/>
            </g>
        </svg>
        <div id="archMiniTimer" class="arch-mini-timer">
            <span id="miniTimerTitle" style="font-size:12px;font-weight:700;">Focus Sprint</span>
            <span id="miniTimerTime" style="font-size:13px;font-weight:800;font-variant-numeric:tabular-nums;">25:00</span>
        </div>
        <div id="archPeekToast" class="arch-peek-toast" role="status" aria-live="polite">
            <span id="peekMsg" style="font-size:12px;font-weight:600;">Saved</span>
            <button id="peekUndoBtn" type="button" style="border:none;border-radius:999px;padding:4px 10px;font-size:11px;font-weight:700;cursor:pointer;" hidden>Undo</button>
        </div>
        <div class="arch-sheet-pane is-index"><div id="archIndexBody"></div></div>
        <div class="arch-sheet-pane is-timer"><div id="archTimerBody"></div></div>
    `;
    document.body.appendChild(sheet);

    let peekTimer = null;
    sheet.querySelector('#peekUndoBtn')?.addEventListener('click', () => {
        clearTimeout(peekTimer);
        sheet.classList.remove('is-peek');
        appRef.triggerDiUndo();
    });
    sheet.querySelector('#archMiniTimer')?.addEventListener('click', () => {
        appRef.toggleBottomArchSheet('timer', true);
    });

    appRef.showArchPeek = (msg, hasUndo = false, durationMs = 2800) => {
        clearTimeout(peekTimer);
        const msgEl = sheet.querySelector('#peekMsg');
        const undoBtn = sheet.querySelector('#peekUndoBtn');
        if (msgEl) msgEl.textContent = msg;
        if (undoBtn) undoBtn.hidden = !hasUndo;
        sheet.classList.add('is-peek');
        peekTimer = setTimeout(() => sheet.classList.remove('is-peek'), durationMs);
    };

    appRef.toggleBottomArchSheet = (mode = 'index', forceOpen = null) => {
        const isSameMode = sheet.dataset.sheetMode === mode && sheet.classList.contains('is-open');
        const nextOpen = typeof forceOpen === 'boolean' ? forceOpen : !isSameMode;
        sheet.dataset.sheetMode = mode;
        sheet.classList.toggle('is-open', nextOpen);
        if (nextOpen) {
            const target = mode === 'timer' ? sheet.querySelector('#archTimerBody') : sheet.querySelector('#archIndexBody');
            if (target) target.innerHTML = appRef.renderDiPanelHtml();
        }
    };

    appRef.togglePersistedTheme = () => {
        const nextDark = document.documentElement.getAttribute('data-theme') !== 'dark';
        document.documentElement.setAttribute('data-theme', nextDark ? 'dark' : 'light');
        document.documentElement.classList.toggle('dark-theme', nextDark);
        try { localStorage.setItem(ARCH_THEME_KEY, nextDark ? 'dark' : 'light'); } catch {}
    };
}

function getArchSheetEls() {
    const sheet = document.getElementById('bottomArchSheet');
    const nav = document.getElementById('archBarNav');
    const backdrop = document.getElementById('menu-backdrop');
    return {
        sheet,
        nav,
        backdrop,
        pane: sheet?.querySelector('.arch-sheet-pane') || null,
        miniTimer: sheet?.querySelector('#archMiniTimer') || null,
        miniTitle: sheet?.querySelector('#miniTimerTitle') || null,
        miniTime: sheet?.querySelector('#miniTimerTime') || null,
        clipRect: sheet?.querySelector('#archProgressClipRect') || null,
        peekToast: sheet?.querySelector('#archPeekToast') || null,
        peekMsg: sheet?.querySelector('#peekMsg') || null,
        peekUndoBtn: sheet?.querySelector('#peekUndoBtn') || null,
    };
}
```[cite: 2, 10]

One small detail if you use the cutover `syncDynamicIsland`: `pane` queries `.arch-sheet-pane` (the first pane), so when `mode === 'timer'` you'll want `sheet.querySelector('.arch-sheet-pane.is-timer') || sheet.querySelector('.arch-sheet-pane.is-index')` so the timer HTML lands in the active pane[cite: 2, 10].
    document.body.appendChild(sheet);

    let peekTimer = null;
    sheet.querySelector('#peekUndoBtn')?.addEventListener('click', () => {
        clearTimeout(peekTimer);
        sheet.classList.remove('is-peek');
        appRef.triggerDiUndo();
    });
    sheet.querySelector('#archMiniTimer')?.addEventListener('click', () => {
        appRef.toggleBottomArchSheet('timer', true);
    });

    appRef.showArchPeek = (msg, hasUndo = false, durationMs = 2800) => {
        clearTimeout(peekTimer);
        const msgEl = sheet.querySelector('#peekMsg');
        const undoBtn = sheet.querySelector('#peekUndoBtn');
        if (msgEl) msgEl.textContent = msg;
        if (undoBtn) undoBtn.hidden = !hasUndo;
        sheet.classList.add('is-peek');
        peekTimer = setTimeout(() => sheet.classList.remove('is-peek'), durationMs);
    };

    appRef.toggleBottomArchSheet = (mode = 'index', forceOpen = null) => {
        const isSameMode = sheet.dataset.sheetMode === mode && sheet.classList.contains('is-open');
        const nextOpen = typeof forceOpen === 'boolean' ? forceOpen : !isSameMode;
        sheet.dataset.sheetMode = mode;
        sheet.classList.toggle('is-open', nextOpen);
        if (nextOpen) {
            const target = mode === 'timer' ? sheet.querySelector('#archTimerBody') : sheet.querySelector('#archIndexBody');
            if (target) target.innerHTML = appRef.renderDiPanelHtml();
        }
    };

    appRef.togglePersistedTheme = () => {
        const nextDark = document.documentElement.getAttribute('data-theme') !== 'dark';
        document.documentElement.setAttribute('data-theme', nextDark ? 'dark' : 'light');
        document.documentElement.classList.toggle('dark-theme', nextDark);
        try { localStorage.setItem(ARCH_THEME_KEY, nextDark ? 'dark' : 'light'); } catch {}
    };
}
    Object.assign(app, {
        menuMockupOpen: false,
        diOverlayMode: 'none', // 'none' | 'menu' | 'timer-card'
        diTab: 'index',
        diIndexOpenGroup: 'Core Planning',
        diActiveToolSheet: '',      // '' | 'settings'
        diSettingsOpenGroup: '',    // 'appearance' | 'preferences' | 'api' | 'sync' | 'backup'
        diSurface: 'glass',
        diTheme: 'auto',
        diBentoActive: { index: null, focus: null },
        diAdjustOpenDir: null, // null | -1 | 1
        diTakeover: {
            open: false,
            closing: false,
            theme: 'violet',
            originRect: null,
            orbGlideTimer: null,
            closeTimer: null,
        },
        diThemePreset: initialPreset,
        diCaptureMode: 'rapid',
        diRapidType: 'task',
        diDraft: '',
        diFlash: '',
        _diFlashTimer: null,
        _diMorphEnterTimer: null,
        _diExpandSeqTimer: null,
        _diMorphTimers: new Set(),
        _diFillRaf: null,
        _diFillMode: null,
        _diFillPct: 0,
        diMorph: {
            active: false,
            source: 'focus', // 'focus' | 'task'
            title: '',
            durationMin: 30,
            orientation: 'above', // 'above' | 'below'
            phase: 'idle', // 'idle' | 'narrowing' | 'meeting' | 'swapping'
            swapProgress: 1,
        },
        diTimer: {
            active: false,
            paused: false,
            done: false,
            sec: 1500,
            total: 1500,
            title: 'Focus Sprint',
            isRoutine: false,
            step: 0,
            stepsTotal: 3,
            handle: null,
        },
        diUndo: {
            active: false,
            label: '',
            expiresAt: 0,
            durationMs: UNDO_DURATION_MS,
            callback: null,
            handle: null,
        },

        _scheduleMorphTimer(fn, ms) {
            const id = setTimeout(() => {
                this._diMorphTimers.delete(id);
                fn();
            }, ms);
            this._diMorphTimers.add(id);
            return id;
        },

        clearDiMorph() {
            clearTimeout(this._diMorphEnterTimer);
            this._diMorphEnterTimer = null;
            clearTimeout(this._diExpandSeqTimer);
            this._diExpandSeqTimer = null;
            this._diMorphTimers.forEach((id) => clearTimeout(id));
            this._diMorphTimers.clear();

            const island = document.getElementById('dynamic-island');
            if (island) {
                island.classList.remove(
                    'is-morph-entering',
                    'is-morph-entering-below',
                    'is-morph-swapping',
                    'is-extending-x',
                    'is-extending-y'
                );
                island.removeAttribute('data-morph-origin');
            }

            document.querySelectorAll('.di-task-morph-shell, .dl-dock-morph').forEach((node) => {
                try {
                    node.getAnimations?.().forEach((anim) => anim.cancel());
                    node.remove();
                } catch {}
            });

            this.diMorph = {
                active: false,
                source: 'focus',
                title: '',
                durationMin: 30,
                orientation: 'above',
                phase: 'idle',
                swapProgress: 1,
            };
        },

        applyMenuOpacityTokens(alpha) {
            const clamped = clampMenuOpacity(alpha);
            const root = document.documentElement;
            root.style.setProperty('--menu-opacity', String(clamped));

            const isDark = root.classList.contains('dark-theme');
            const stops = isDark
                ? {
                    top: hexToRgb('#1e293b'),
                    mid: hexToRgb('#0f172a'),
                    bot: hexToRgb('#020617'),
                    frost: hexToRgb('#0f172a'),
                    frostAlpha: Math.min(0.98, clamped + 0.16),
                }
                : {
                    top: hexToRgb('#ffffff'),
                    mid: hexToRgb('#f8fafc'),
                    bot: hexToRgb('#e2e8f0'),
                    frost: hexToRgb('#ffffff'),
                    frostAlpha: Math.min(0.98, clamped + 0.14),
                };

            const topA = Math.min(0.98, clamped * 1.0);
            const midA = Math.min(0.96, clamped * 0.82);
            const botA = Math.min(0.94, clamped * 0.68);

            if (!supportsColorMix()) {
                root.style.setProperty('--droplet-fill-top', `rgba(${stops.top.join(', ')}, ${topA.toFixed(3)})`);
                root.style.setProperty('--droplet-fill-mid', `rgba(${stops.mid.join(', ')}, ${midA.toFixed(3)})`);
                root.style.setProperty('--droplet-fill-bot', `rgba(${stops.bot.join(', ')}, ${botA.toFixed(3)})`);
            }

            const island = document.getElementById('dynamic-island');
            if (island && island.classList.contains('surface-frosted')) {
                island.style.background = `rgba(${stops.frost.join(', ')}, ${stops.frostAlpha.toFixed(3)})`;
            } else if (island) {
                island.style.background = '';
            }
        },

        applyMenuOpacity(value, persist = false) {
            const alpha = clampMenuOpacity(value);
            const pct = Math.round(alpha * 100);

            this.applyMenuOpacityTokens(alpha);

            const slider = document.getElementById('menu-opacity-slider');
            const readout = document.getElementById('menu-opacity-value');
            if (slider && document.activeElement !== slider) slider.value = String(pct);
            if (readout) readout.textContent = `${pct}%`;

            if (persist && this.state) {
                this.state.menuOpacity = alpha;
                this.saveState?.();
            }
        },

        resetMenuOpacity() {
            const defaultAlpha = DEFAULT_MENU_OPACITY;
            if (this.state) this.state.menuOpacity = defaultAlpha;
            if (typeof window.applyMenuOpacity === 'function') {
                window.applyMenuOpacity(defaultAlpha, false);
            } else {
                this.applyMenuOpacity(defaultAlpha, false);
            }
            this.saveState?.();
            this.showToast?.('Menu opacity reset to 78%');
        },

        runHorizontalThenVerticalExtend(island, { isMenuOrCard = false, isDockBar = false } = {}) {
            if (!island) return;
            clearTimeout(this._diExpandSeqTimer);

            const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
            if (reducedMotion) {
                island.classList.remove('is-extending-x', 'is-extending-y');
                return;
            }

            const drawer = island.querySelector('.island-expand-drawer');
            const prevDrawerTransition = drawer ? drawer.style.transition : '';

            island.classList.remove('is-extending-y');
            island.classList.add('is-extending-x');

            if (drawer && isMenuOrCard) {
                drawer.style.transition = 'none';
                drawer.style.gridTemplateRows = '0fr';
                drawer.style.opacity = '0';
            }

            void island.offsetWidth;

            requestAnimationFrame(() => {
                island.classList.remove('is-extending-x');

                if (isMenuOrCard && drawer) {
                    this._diExpandSeqTimer = setTimeout(() => {
                        drawer.style.transition = prevDrawerTransition || '';
                        drawer.style.gridTemplateRows = '';
                        drawer.style.opacity = '';
                        island.classList.add('is-extending-y');
                        this._diExpandSeqTimer = setTimeout(() => {
                            island.classList.remove('is-extending-y');
                        }, 360);
                    }, 180);
                } else if (isDockBar) {
                    island.classList.add('is-extending-y');
                    this._diExpandSeqTimer = setTimeout(() => {
                        island.classList.remove('is-extending-y');
                    }, 240);
                }
            });
        },

        stopDiFillRaf() {
            if (this._diFillRaf) {
                cancelAnimationFrame(this._diFillRaf);
                this._diFillRaf = null;
            }
        },

        applyDiFill() {
            const island = document.getElementById('dynamic-island');
            if (!island) return;

            island.classList.remove('has-progress-fill', 'is-fill-undo', 'is-fill-celebrate', 'is-fill-focus', 'is-paused');

            if (this._diFillMode === 'undo') {
                island.classList.add('has-progress-fill', 'is-fill-undo');
                island.style.setProperty('--di-fill', `${Math.max(0, Math.min(100, this._diFillPct)).toFixed(2)}%`);
                return;
            }

            if (this._diFillMode === 'celebrate') {
                island.classList.add('has-progress-fill', 'is-fill-celebrate');
                island.style.setProperty('--di-fill', `${Math.max(0, Math.min(100, this._diFillPct)).toFixed(2)}%`);
                return;
            }

            if (this.diTimer?.active) {
                const ratio = Math.max(0, Math.min(1, this.diTimer.sec / Math.max(1, this.diTimer.total)));
                this._diFillMode = 'focus';
                this._diFillPct = ratio * 100;
                island.classList.add('has-progress-fill', 'is-fill-focus');
                island.classList.toggle('is-paused', Boolean(this.diTimer.paused));
                island.style.setProperty('--di-fill', `${this._diFillPct.toFixed(2)}%`);
                return;
            }

            this._diFillMode = null;
            this._diFillPct = 0;
            island.style.setProperty('--di-fill', '0%');
        },

        setDiUndo({ label = 'Action completed', durationMs = UNDO_DURATION_MS, onUndo = null } = {}) {
            clearInterval(this.diUndo.handle);
            this.stopDiFillRaf();

            const dur = Math.max(800, Number(durationMs) || UNDO_DURATION_MS);
            const now = Date.now();
            this.diUndo = {
                active: true,
                label,
                durationMs: dur,
                expiresAt: now + dur,
                callback: typeof onUndo === 'function' ? onUndo : null,
                handle: null,
            };

            const startPerf = performance.now();
            this._diFillMode = 'undo';
            this._diFillPct = 100;

            const tick = () => {
                const remaining = this.diUndo.expiresAt - Date.now();
                const ratio = Math.max(0, Math.min(1, remaining / this.diUndo.durationMs));
                const fill = document.getElementById('di-undo-fill');
                if (fill) {
                    fill.style.transform = `scaleX(${ratio.toFixed(4)})`;
                }

                if (this._diFillMode === 'undo') {
                    const elapsedPerf = performance.now() - startPerf;
                    const smoothRatio = Math.max(0, Math.min(1, 1 - elapsedPerf / dur));
                    this._diFillPct = Math.min(ratio, smoothRatio) * 100;
                    this.applyDiFill();
                }

                if (remaining <= 0) {
                    this.clearDiUndo();
                    return;
                }
                this._diFillRaf = requestAnimationFrame(tick);
            };

            this.diUndo.handle = setInterval(() => {
                if (Date.now() >= this.diUndo.expiresAt) {
                    this.clearDiUndo();
                }
            }, 120);

            this.syncDynamicIsland(false);
            this._diFillRaf = requestAnimationFrame(tick);
        },

        triggerDiUndo() {
            const cb = this.diUndo.callback;
            this.clearDiUndo();
            cb?.();
        },

        clearDiUndo() {
            clearInterval(this.diUndo.handle);
            if (this._diFillMode === 'undo') {
                this.stopDiFillRaf();
                this._diFillMode = null;
            }
            this.diUndo = {
                active: false,
                label: '',
                expiresAt: 0,
                durationMs: UNDO_DURATION_MS,
                callback: null,
                handle: null,
            };
            this.syncDynamicIsland(false);
        },

        setDiFlash(label, durationMs = CELEBRATE_DURATION_MS) {
            clearTimeout(this._diFlashTimer);
            this.diFlash = label || '';

            if (!this.diFlash) {
                if (this._diFillMode === 'celebrate') {
                    this.stopDiFillRaf();
                    this._diFillMode = null;
                }
                this.syncDynamicIsland(false);
                return;
            }

            if (this._diFillMode !== 'undo') {
                this.stopDiFillRaf();
                this._diFillMode = 'celebrate';
                this._diFillPct = 0;
                const sweepMs = Math.min(650, Math.max(220, durationMs * 0.3));
                const startPerf = performance.now();

                const sweep = (now) => {
                    const p = Math.min(1, (now - startPerf) / sweepMs);
                    this._diFillPct = p * 100;
                    this.applyDiFill();
                    if (p < 1 && this._diFillMode === 'celebrate') {
                        this._diFillRaf = requestAnimationFrame(sweep);
                    } else {
                        this._diFillRaf = null;
                    }
                };
                this._diFillRaf = requestAnimationFrame(sweep);
            }

            this.syncDynamicIsland(false);

            this._diFlashTimer = setTimeout(() => {
                this.diFlash = '';
                if (this._diFillMode === 'celebrate') {
                    this.stopDiFillRaf();
                    this._diFillMode = null;
                }
                this.syncDynamicIsland(false);
            }, durationMs);
        },

        diVoice: {
            active: false,
            sessionRunning: false,
            state: 'listening',
            muted: false,
            userText: 'Listening for your note or task…',
            aiText: 'Tap Start Voice to begin, or tap the waveform to interrupt.',
            lastAddedLabel: '',
            draftItems: [],
            draftInput: '',
        },

        mountDynamicIsland() {
            if (!document.getElementById('menu-backdrop')) {
                const bd = document.createElement('div');
                bd.id = 'menu-backdrop';
                bd.className = 'is-hidden';
                bd.onclick = () => app.dismissDiOverlay();
                document.body.appendChild(bd);
            }

            if (!document.getElementById('di-nav-wrapper')) {
                const nav = document.createElement('nav');
                nav.id = 'di-nav-wrapper';
                nav.setAttribute('aria-label', 'Dynamic Island Bottom Dock');
                nav.innerHTML = `
                    <div id="dynamic-island" class="dynamic-island mode-rest optical-glass-surface">
                        <div class="island-expand-drawer">
                            <div class="island-expand-inner">
                                <div id="island-panel-body" class="island-panel-body no-scrollbar"></div>
                            </div>
                        </div>
                        <div class="island-divider" aria-hidden="true"></div>
                        <div class="island-bar-stage">
                            <button type="button" onclick="app.handleDiMenuBtn()" aria-label="Open Menu" class="island-rest-btn">${ICONS.menu}</button>
                            <div class="island-five-icons">
                                <button type="button" data-tab="focus" onclick="app.openDiTab('focus')" aria-label="Focus" class="dock-tab-btn">${ICONS.focus}</button>
                                <button type="button" data-tab="capture" onclick="app.openDiTab('capture')" aria-label="Quick Add" class="dock-tab-btn">${ICONS.plus}</button>
                                <button type="button" data-tab="index" onclick="app.handleDiMenuBtn()" aria-label="Menu & Index" class="dock-tab-btn">${ICONS.menu}</button>
                                <button type="button" data-tab="tools" onclick="app.openDiTab('tools')" aria-label="Quick Tools" class="dock-tab-btn">${ICONS.tools}</button>
                                <button type="button" data-tab="voice" onclick="app.openDiTab('voice')" aria-label="Voice" class="dock-tab-btn">${ICONS.voice}</button>
                            </div>
                            <button type="button" onclick="app.handleDiMenuBtn()" aria-label="Index" class="island-left-menu-btn">${ICONS.menu}</button>
                            <div id="island-live-slot" class="island-live-slot"></div>
                        </div>
                        <div id="routine-hairline" class="routine-hairline-track hidden" aria-hidden="true">
                            <div id="routine-hairline-fill" class="routine-hairline-fill" style="width: 33%;"></div>
                        </div>
                    </div>
                `;
                document.body.appendChild(nav);
            }

            const legacyDock = document.getElementById('bottom-dock-bar');
            if (legacyDock) legacyDock.style.display = 'none';
            const legacyTrigger = document.getElementById('menu-mockup-trigger');
            if (legacyTrigger) legacyTrigger.remove();

            document.documentElement.dataset.themePreset = normalizePreset(this.diThemePreset || 'topo');

            const initialAlpha = typeof this.state?.menuOpacity === 'number'
                ? this.state.menuOpacity
                : (parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--menu-opacity')) || DEFAULT_MENU_OPACITY);
            this.applyMenuOpacity(initialAlpha, false);

            this.bindDiVoiceHooks();
            this.syncDynamicIsland(false);
        },

        toggleMenuMockup(forceState) {
            const next = typeof forceState === 'boolean' ? forceState : this.diOverlayMode !== 'menu';
            if (next) {
                this.closeFloatingMenu?.();
                this.closeAllDockPopups?.();
                this.clearDiMorph();
                this.diOverlayMode = 'menu';
                this.menuMockupOpen = true;
            } else {
                this.diOverlayMode = 'none';
                this.menuMockupOpen = false;
            }
            this.syncDynamicIsland(true);
        },

        dismissDiOverlay() {
            this.clearDiMorph();
            clearTimeout(this._diReopenTimer);
            this._diReopeningFromLive = false;
            this.diTakeover.open = false;
            this.diAdjustOpenDir = null;
            this.diActiveToolSheet = '';
            this.diSettingsOpenGroup = '';
            this.diOverlayMode = 'none';
            this.menuMockupOpen = false;
            this.syncDynamicIsland(false);
        },

        handleDiMenuBtn() {
            if (this.diOverlayMode === 'none' && this.diTimer.active && !this.diTakeover.open) {
                this.diTab = 'index';
                this.toggleMenuMockup(true);
                return;
            }

            if (this.diOverlayMode === 'menu' && this.diTab === 'index') {
                clearTimeout(this._diReopenTimer);
                this._diReopeningFromLive = false;
                this.dismissDiOverlay();
                return;
            }

            const isContextMenu = this.diOverlayMode === 'menu' &&
                (this.diTab === 'settings' || this.diTab === 'capture' || this.diTab === 'voice');
            const fromLive = isContextMenu ||
                (this.diOverlayMode !== 'menu' && (this.diTimer.active || this.diVoice.active));

            clearTimeout(this._diReopenTimer);
            this._diReopeningFromLive = false;

            const armReopenSlide = () => {
                if (!fromLive) return;
                const island = document.getElementById('dynamic-island');
                if (island) {
                    island.classList.add('is-reopening-from-live-prep');
                    requestAnimationFrame(() => {
                        requestAnimationFrame(() => {
                            if (this.diOverlayMode !== 'menu' || this.diTab !== 'index') return;
                            this._diReopeningFromLive = true;
                            island.classList.remove('is-reopening-from-live-prep');
                            this.syncDynamicIsland(false);
                        });
                    });
                }
                this._diReopenTimer = setTimeout(() => {
                    this._diReopeningFromLive = false;
                    this.syncDynamicIsland(false);
                }, 300);
            };

            if (this.diOverlayMode === 'menu') {
                this.switchDiMenuTab('index', armReopenSlide);
            } else {
                this.diTab = 'index';
                this.toggleMenuMockup(true);
                armReopenSlide();
            }
        },

        openDiTab(tab) {
            if (this.diOverlayMode === 'menu' && this.diTab === tab) {
                this.dismissDiOverlay();
                return;
            }
            if (this.diOverlayMode === 'menu') {
                this.switchDiMenuTab(tab || 'index');
                return;
            }
            this.diTab = tab || 'index';
            if (this.diTab === 'tools') {
                this.diActiveToolSheet = '';
                this.diSettingsOpenGroup = '';
            }
            this.toggleMenuMockup(true);
        },

        switchDiMenuTab(nextTab, onSwapped) {
            if (this.diTab === nextTab && this.diOverlayMode === 'menu') {
                onSwapped?.();
                return;
            }

            const drawer = document.querySelector('#dynamic-island .island-expand-drawer');
            const panel = document.getElementById('island-panel-body');

            const applySwitch = () => {
                this.diTab = nextTab || 'index';
                if (this.diTab === 'tools') {
                    this.diActiveToolSheet = '';
                    this.diSettingsOpenGroup = '';
                }
                this.syncDynamicIsland(false);
                onSwapped?.();
            };

            if (!drawer || !panel || this.diOverlayMode !== 'menu') {
                applySwitch();
                return;
            }

            clearTimeout(this._diTabSwapTimer);
            clearTimeout(this._diHeightSettleTimer);

            const startHeight = drawer.getBoundingClientRect().height;
            drawer.style.height = `${Math.round(startHeight)}px`;
            drawer.style.overflow = 'hidden';
            drawer.classList.add('is-switching');

            panel.classList.remove('is-entering');
            panel.classList.add('is-exiting');

            this._diTabSwapTimer = setTimeout(() => {
                applySwitch();

                panel.classList.remove('is-exiting');
                panel.classList.add('is-entering');

                const prevTransition = drawer.style.transition;
                drawer.style.transition = 'none';
                drawer.style.height = 'auto';
                const targetHeight = drawer.getBoundingClientRect().height;
                drawer.style.height = `${Math.round(startHeight)}px`;
                void drawer.offsetHeight;
                drawer.style.transition = prevTransition || '';

                requestAnimationFrame(() => {
                    drawer.style.transition = 'height 240ms cubic-bezier(0.22, 1, 0.36, 1)';
                    drawer.style.height = `${Math.round(targetHeight)}px`;
                    panel.classList.remove('is-entering');
                });

                this._diHeightSettleTimer = setTimeout(() => {
                    drawer.style.height = '';
                    drawer.style.overflow = '';
                    drawer.style.transition = '';
                    drawer.classList.remove('is-switching');
                    this._diHeightSettleTimer = null;
                }, 260);

                this._diTabSwapTimer = null;
            }, 120);
        },

        toggleDiIndexGroup(groupName) {
            const next = this.diIndexOpenGroup === groupName ? '' : groupName;
            this.diIndexOpenGroup = next;
            document.querySelectorAll('#island-panel-body .di-accordion-item').forEach((el) => {
                el.classList.toggle('is-open', el.dataset.group === next);
            });
        },

        openDiToolSheet(sheetName) {
            this.diActiveToolSheet = sheetName || '';
            if (!this.diActiveToolSheet) {
                this.diSettingsOpenGroup = '';
            }
            this.syncDynamicIsland(false);
        },

        toggleDiSettingsGroup(group) {
            const next = this.diSettingsOpenGroup === group ? '' : group;
            this.diSettingsOpenGroup = next;
            document.querySelectorAll('#island-panel-body .di-settings-sheet .di-accordion-item').forEach((el) => {
                el.classList.toggle('is-open', el.dataset.group === next);
            });
        },

        toggleDiApiRow(rowId) {
            const row = document.getElementById(`di-api-row-${rowId}`);
            if (!row) return;
            const willOpen = !row.classList.contains('is-open');
            document.querySelectorAll('#island-panel-body .di-api-row').forEach((el) => {
                el.classList.remove('is-open');
            });
            if (willOpen) {
                row.classList.add('is-open');
                const input = row.querySelector('input');
                if (input) {
                    input.focus({ preventScroll: true });
                    setTimeout(() => {
                        row.scrollIntoView({ block: 'center', behavior: 'smooth' });
                    }, 300);
                }
            }
        },

        saveDiApiKey(storageKey, inputId) {
            const input = document.getElementById(inputId);
            if (!input) return;
            const val = input.value.trim();
            if (val) localStorage.setItem(storageKey, val);
            else localStorage.removeItem(storageKey);

            const row = input.closest('.di-api-row');
            const badge = row?.querySelector('.di-api-status');
            if (badge) badge.textContent = val ? 'Saved' : 'Not set';
            row?.classList.remove('is-open');
        },

        setDiSurface(mode) {
            this.diSurface = mode === 'frosted' ? 'frosted' : 'glass';
            this.syncDynamicIsland(false);
        },

        setDiTheme(mode) {
            this.diTheme = mode;
            const prefersDark = window.matchMedia?.('(prefers-color-scheme: dark)').matches;
            document.documentElement.classList.toggle('dark-theme', mode === 'dark' || (mode === 'auto' && prefersDark));
            this.applyMenuOpacityTokens(this.state?.menuOpacity ?? DEFAULT_MENU_OPACITY);
            this.syncDynamicIsland(false);
        },

        setDiThemePreset(preset) {
            const next = normalizePreset(preset);
            this.diThemePreset = next;
            const isDark = next === 'dusk' ? true : document.documentElement.classList.contains('dark-theme');
            document.documentElement.dataset.themePreset = next;
            document.documentElement.classList.toggle('dark-theme', isDark);
            try {
                localStorage.setItem('bujo_theme_preset_v1', next);
                localStorage.setItem('bujo_dark_theme_v1', String(isDark));
            } catch {}
            if (window.BuJoTheme?.applyThemeSettings) {
                window.BuJoTheme.applyThemeSettings({ preset: next, dark: isDark });
            }
            this.applyMenuOpacityTokens(this.state?.menuOpacity ?? DEFAULT_MENU_OPACITY);
            this.syncDynamicIsland(false);
        },

        getTimerStepsForTotal(totalSec) {
            const mins = (Number(totalSec) || 0) / 60;
            if (mins <= 10) return [1, 2, 3, 4];
            if (mins <= 20) return [1, 2, 5, 10];
            if (mins <= 45) return [2, 5, 10, 15];
            return [5, 10, 15, 30];
        },

        toggleDiBentoCard(tabKey, pos) {
            const cur = this.diBentoActive[tabKey] || null;
            this.diBentoActive[tabKey] = cur === pos ? null : pos;
            this.syncDynamicIsland(false);
        },

        toggleDiAdjustCard(dir) {
            this.diAdjustOpenDir = this.diAdjustOpenDir === dir ? null : dir;
            const stage = document.getElementById('di-takeover-stage');
            const reduceCard = document.getElementById('di-reduce-card');
            const addCard = document.getElementById('di-add-card');
            if (stage) {
                stage.classList.toggle('is-adjust-reduce', this.diAdjustOpenDir === -1);
                stage.classList.toggle('is-adjust-add', this.diAdjustOpenDir === 1);
            }
            if (reduceCard) reduceCard.classList.toggle('is-open', this.diAdjustOpenDir === -1);
            if (addCard) addCard.classList.toggle('is-open', this.diAdjustOpenDir === 1);
        },

        glideMenuOrb(direction) {
            const island = document.getElementById('dynamic-island');
            const barStage = island?.querySelector('.island-bar-stage');
            const dockOrb = island?.querySelector('.island-five-icons [data-tab="index"]');
            const dynOrb = document.getElementById('di-dyn-menu-orb');
            if (!island || !barStage || !dockOrb || !dynOrb) return;

            clearTimeout(this.diTakeover.orbGlideTimer);

            const stageRect = barStage.getBoundingClientRect();
            const orbSize = 46;
            const lockedY = stageRect.top + (stageRect.height - orbSize) / 2;
            const centerX = stageRect.left + (stageRect.width - orbSize) / 2;
            const leftX = stageRect.left + 10;

            const fromX = direction === 'to-left' ? centerX : leftX;
            const toX = direction === 'to-left' ? leftX : centerX;

            let floating = document.getElementById('di-floating-orb');
            if (!floating) {
                floating = document.createElement('button');
                floating.id = 'di-floating-orb';
                floating.type = 'button';
                floating.className = 'menu-orb floating-menu-orb';
                floating.setAttribute('aria-label', 'Return to menu');
                floating.innerHTML = ICONS.menu;
                floating.onclick = () => this.hideTakeoverToMenu();
                document.body.appendChild(floating);
            }

            dockOrb.classList.add('is-hidden-for-glide');
            dynOrb.classList.add('is-hidden-for-glide');

            floating.style.transition = 'none';
            floating.style.transform = `translate3d(${fromX.toFixed(1)}px, ${lockedY.toFixed(1)}px, 0)`;
            floating.classList.add('is-active');
            void floating.offsetWidth;

            floating.style.transition = 'transform 440ms cubic-bezier(0.22, 1, 0.36, 1)';
            floating.style.transform = `translate3d(${toX.toFixed(1)}px, ${lockedY.toFixed(1)}px, 0)`;

            this.diTakeover.orbGlideTimer = setTimeout(() => {
                floating.classList.remove('is-active');
                if (direction === 'to-left') dynOrb.classList.remove('is-hidden-for-glide');
                else dockOrb.classList.remove('is-hidden-for-glide');
            }, 460);
        },

        launchTakeoverTimer(secs, title, { isRoutine = false, theme = 'violet', originEl = null } = {}) {
            const island = document.getElementById('dynamic-island');
            if (originEl && island) {
                const iRect = island.getBoundingClientRect();
                const oRect = originEl.getBoundingClientRect();
                const ox = Math.max(0, Math.min(100, ((oRect.left + oRect.width / 2 - iRect.left) / Math.max(1, iRect.width)) * 100));
                const oy = Math.max(0, Math.min(100, ((oRect.top + oRect.height / 2 - iRect.top) / Math.max(1, iRect.height)) * 100));
                this.diTakeover.originRect = { ox, oy };
            }
            this.diTakeover.theme = theme;
            this.diTakeover.open = true;
            this.diTakeover.closing = false;
            this.diAdjustOpenDir = null;
            this.startDiTimer(secs, title, isRoutine, { deferCard: false, fromMorph: false });
            requestAnimationFrame(() => requestAnimationFrame(() => {
                document.getElementById('di-sheet-takeover')?.classList.add('is-open');
                this.glideMenuOrb('to-left');
            }));
        },

        hideTakeoverToMenu() {
            this.diTakeover.open = false;
            this.diAdjustOpenDir = null;
            this.diOverlayMode = 'none';
            this.menuMockupOpen = false;
            const takeoverEl = document.getElementById('di-sheet-takeover');
            if (takeoverEl) takeoverEl.classList.remove('is-open', 'is-running');
            const floating = document.getElementById('di-floating-orb');
            if (floating) floating.classList.remove('is-active');
            const island = document.getElementById('dynamic-island');
            island?.querySelector('.island-five-icons [data-tab="index"]')?.classList.add('is-hidden-for-glide');
            document.getElementById('di-dyn-menu-orb')?.classList.remove('is-hidden-for-glide');
            this.syncDynamicIsland(false);
            this.applyDiFill();
        },

        openTakeoverFromDock(originEl = null) {
            if (!this.diTimer.active) return;
            const island = document.getElementById('dynamic-island');
            if (originEl && island) {
                const iRect = island.getBoundingClientRect();
                const oRect = originEl.getBoundingClientRect();
                const ox = Math.max(0, Math.min(100, ((oRect.left + oRect.width / 2 - iRect.left) / Math.max(1, iRect.width)) * 100));
                const oy = Math.max(0, Math.min(100, ((oRect.top + oRect.height / 2 - iRect.top) / Math.max(1, iRect.height)) * 100));
                this.diTakeover.originRect = { ox, oy };
            }
            this.diTakeover.open = true;
            this.diTakeover.closing = false;
            this.diAdjustOpenDir = null;
            this.diOverlayMode = 'timer-card';
            this.menuMockupOpen = false;
            this.syncDynamicIsland(true);
            requestAnimationFrame(() => requestAnimationFrame(() => {
                document.getElementById('di-sheet-takeover')?.classList.add('is-open');
                this.glideMenuOrb('to-left');
            }));
        },

        applyTakeoverDelta(deltaSec) {
            if (!this.diTimer.active) return;
            this.diTimer.sec = Math.max(0, this.diTimer.sec + deltaSec);
            this.diTimer.total = Math.max(this.diTimer.sec, Math.max(60, this.diTimer.total + deltaSec));
            this.diTimer.done = this.diTimer.sec === 0;
            this.runDiTimerLoop();
            this.updateDiTimerDom();
            this.renderAdjustStepButtons();
            this.toggleDiAdjustCard(null);
        },

        renderAdjustStepButtons() {
            const mins = this.getTimerStepsForTotal(this.diTimer.total);
            const rEl = document.getElementById('di-reduce-steps');
            const aEl = document.getElementById('di-add-steps');
            if (rEl) rEl.innerHTML = mins.map((m) => `<button type="button" class="di-step-btn" onclick="event.stopPropagation(); app.applyTakeoverDelta(${-m * 60})">&minus;${m}m</button>`).join('');
            if (aEl) aEl.innerHTML = mins.map((m) => `<button type="button" class="di-step-btn" onclick="event.stopPropagation(); app.applyTakeoverDelta(${m * 60})">+${m}m</button>`).join('');
        },

        startDiTimer(secs, title, isRoutine = false, { deferCard = false, fromMorph = false } = {}) {
            clearInterval(this.diTimer.handle);
            this.diTimer = {
                active: true,
                paused: false,
                done: false,
                sec: secs,
                total: Math.max(1, secs),
                title: title || 'Focus Sprint',
                isRoutine: !!isRoutine,
                step: 0,
                stepsTotal: 3,
                handle: null,
            };

            if (!fromMorph) {
                this.clearDiMorph();
            }

            this.diOverlayMode = deferCard ? (this.menuMockupOpen ? 'menu' : 'none') : 'timer-card';
            if (!deferCard) this.menuMockupOpen = false;
            this.runDiTimerLoop();
            this.syncDynamicIsland(!deferCard);
        },

        revealDiTimerCard({ fromMorph = false, morphTitle = '', orientation = 'above' } = {}) {
            if (!this.diTimer.active) return;
            const island = document.getElementById('dynamic-island');
            clearTimeout(this._diMorphEnterTimer);

            if (fromMorph) {
                this.diMorph.active = true;
                this.diMorph.source = 'task';
                this.diMorph.title = morphTitle || this.diTimer.title;
                this.diMorph.orientation = orientation === 'below' ? 'below' : 'above';
                this.diMorph.phase = 'swapping';
                this.diMorph.swapProgress = 0.25;
            }

            this.diOverlayMode = 'timer-card';
            this.menuMockupOpen = false;
            this.syncDynamicIsland(true);

            if (fromMorph && island) {
                island.classList.add('is-morph-entering', 'is-morph-swapping');
                island.dataset.morphOrigin = orientation === 'below' ? 'below' : 'above';
                island.classList.toggle('is-morph-entering-below', orientation === 'below');

                requestAnimationFrame(() => {
                    this.diMorph.swapProgress = 1;
                    island.classList.remove('is-morph-swapping');
                });

                this._diMorphEnterTimer = setTimeout(() => {
                    this.clearDiMorph();
                    this.syncDynamicIsland(false);
                }, 520);
            }
        },

        startTaskFocusTimer({ title = 'Focus Sprint', durationMin = 30, sourceRect = null, isRoutine = false } = {}) {
            const safeMin = Math.max(1, Number(durationMin) || 30);
            const secs = safeMin * 60;
            const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

            this.clearDiMorph();
            this.startDiTimer(secs, title, isRoutine, {
                deferCard: !reducedMotion,
                fromMorph: false,
            });

            if (reducedMotion) return;

            const startRect = sourceRect || {
                left: 24,
                top: window.innerHeight * 0.4,
                width: Math.min(360, window.innerWidth - 48),
                height: 44,
            };
            const target = getTimerCardTargetRect();
            const dockRect = document.getElementById('dynamic-island')?.getBoundingClientRect() || {
                left: target.left,
                top: window.innerHeight - 78,
                width: target.width,
                height: 60,
            };

            const shell = document.createElement('div');
            shell.className = 'di-task-morph-shell';
            shell.style.left = `${startRect.left}px`;
            shell.style.top = `${startRect.top}px`;
            shell.style.width = `${startRect.width}px`;
            shell.style.height = `${startRect.height}px`;
            shell.innerHTML = `
                <span class="di-task-morph-title">${escapeText(title)}</span>
                <span class="di-task-morph-meta">${safeMin}m</span>
            `;
            document.body.appendChild(shell);

            const cleanup = () => {
                try {
                    shell._anim?.cancel?.();
                    shell.remove();
                } catch {}
            };
            const safetyTimer = this._scheduleMorphTimer(() => {
                cleanup();
                if (this.diTimer.active && this.diOverlayMode !== 'timer-card') {
                    this.revealDiTimerCard({ fromMorph: false });
                }
            }, 1100);

            const narrow = shell.animate([
                {
                    left: `${startRect.left}px`,
                    top: `${startRect.top}px`,
                    width: `${startRect.width}px`,
                    height: `${startRect.height}px`,
                    borderRadius: '16px',
                    opacity: 1,
                },
                {
                    left: `${target.left}px`,
                    top: `${startRect.top}px`,
                    width: `${target.width}px`,
                    height: `${startRect.height}px`,
                    borderRadius: '24px',
                    opacity: 1,
                },
            ], { duration: 220, easing: MORPH_EASE, fill: 'forwards' });
            shell._anim = narrow;

            narrow.onfinish = () => {
                if (!shell.isConnected) {
                    clearTimeout(safetyTimer);
                    return;
                }

                const dockTop = Math.max(startRect.top, dockRect.top);
                const dockHeight = Math.min(startRect.height, 54);
                const drop = shell.animate([
                    {
                        left: `${target.left}px`,
                        top: `${startRect.top}px`,
                        width: `${target.width}px`,
                        height: `${startRect.height}px`,
                        borderRadius: '24px',
                        opacity: 1,
                    },
                    {
                        left: `${dockRect.left}px`,
                        top: `${dockTop}px`,
                        width: `${dockRect.width}px`,
                        height: `${dockHeight}px`,
                        borderRadius: '30px',
                        opacity: 0.92,
                    },
                ], { duration: 280, easing: 'cubic-bezier(0.32, 0, 0.67, 1)', fill: 'forwards' });
                shell._anim = drop;

                drop.onfinish = () => {
                    clearTimeout(safetyTimer);
                    cleanup();

                    this._scheduleMorphTimer(() => {
                        if (!this.diTimer.active) return;
                        this.revealDiTimerCard({ fromMorph: false });
                    }, 55);
                };
            };
        },

        updateDiTimerDom() {
            const t = this.diTimer;
            const formatted = fmtMMSS(t.sec);

            const cardEl = document.getElementById('di-card-countdown');
            const pillEl = document.getElementById('di-live-countdown');
            const ringDigits = document.getElementById('di-ring-digits');
            const dynDigits = document.getElementById('di-dyn-digits');
            const ringState = document.getElementById('di-ring-state');
            const dynLiquid = document.getElementById('di-dynamic-liquid');
            const takeover = document.getElementById('di-sheet-takeover');
            if (cardEl) cardEl.textContent = formatted;
            if (pillEl) pillEl.textContent = formatted;
            if (ringDigits) ringDigits.textContent = formatted;
            if (dynDigits) dynDigits.textContent = formatted;

            const ratio = Math.max(0, Math.min(1, t.sec / Math.max(1, t.total)));
            if (ringState) {
                const endLabel = new Date(Date.now() + t.sec * 1000).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
                ringState.textContent = t.done ? 'Complete' : (t.paused ? 'Paused' : `Ends ${endLabel}`);
            }
            if (dynLiquid) dynLiquid.style.transform = `scaleX(${ratio.toFixed(4)})`;
            if (takeover) takeover.classList.toggle('is-running', !t.paused && !t.done && t.active);

            const ring = document.getElementById('di-card-ring') || document.getElementById('di-ring-fill');
            if (ring) {
                const r = ring.id === 'di-ring-fill' ? 68 : 64;
                const c = 2 * Math.PI * r;
                const offset = c * (1 - ratio);
                ring.setAttribute('stroke-dashoffset', offset.toFixed(1));
            }

            const hairlineFill = document.getElementById('routine-hairline-fill');
            if (hairlineFill && t.active && t.isRoutine) {
                const pct = Math.max(6, Math.min(100, (1 - t.sec / Math.max(1, t.total)) * 100));
                hairlineFill.style.width = `${pct.toFixed(1)}%`;
            }

            if (this._diFillMode !== 'undo' && this._diFillMode !== 'celebrate') {
                this.applyDiFill();
            }
        },

        runDiTimerLoop() {
            clearInterval(this.diTimer.handle);
            if (!this.diTimer.active || this.diTimer.paused || this.diTimer.done) return;
            this.diTimer.handle = setInterval(() => {
                if (this.diTimer.sec > 0) {
                    this.diTimer.sec--;
                    this.updateDiTimerDom();
                }
                if (this.diTimer.sec <= 0) {
                    this.diTimer.sec = 0;
                    this.diTimer.done = true;
                    clearInterval(this.diTimer.handle);
                    this.syncDynamicIsland(false);
                }
            }, 1000);
        },

        toggleDiTimerPause() {
            if (!this.diTimer.active || this.diTimer.done) return;
            this.diTimer.paused = !this.diTimer.paused;
            this.runDiTimerLoop();
            const takeoverPauseBtn = document.querySelector('#di-sheet-takeover .di-dyn-action.is-pause');
            if (takeoverPauseBtn) {
                takeoverPauseBtn.textContent = this.diTimer.paused ? 'Resume' : 'Pause';
            }
            this.syncDynamicIsland(false);
        },

        addDiTimerMinutes(mins) {
            if (!this.diTimer.active) return;
            this.diTimer.sec += mins * 60;
            this.diTimer.total = Math.max(this.diTimer.total, this.diTimer.sec);
            this.diTimer.done = false;
            this.diTimer.paused = false;
            this.runDiTimerLoop();
            this.syncDynamicIsland(false);
        },

        stopDiTimer() {
            this.clearDiMorph();
            clearInterval(this.diTimer.handle);
            this.diTakeover.open = false;
            this.diAdjustOpenDir = null;
            this.diTimer.active = false;
            this.diTimer.done = false;
            this.diTimer.paused = false;
            if (this._diFillMode === 'focus') {
                this._diFillMode = null;
                this._diFillPct = 0;
            }
            if (this.diOverlayMode === 'timer-card') this.diOverlayMode = 'none';
            this.syncDynamicIsland(false);
        },

        setDiVoiceState(state) {
            this.diVoice.muted = false;
            this.diVoice.state = state;
            this.syncDynamicIsland(false);
        },

        syncDiVoiceFromSession(patch = {}) {
            Object.assign(this.diVoice, patch);
            if (typeof patch.active === 'boolean') {
                this.diVoice.active = patch.active;
            }
            if (Array.isArray(patch.draftItems)) {
                this.diVoice.draftItems = patch.draftItems.slice();
            }
            this.syncDynamicIsland(false);
        },

        stageManualVoiceDraft() {
            const raw = String(this.diVoice.draftInput || '').trim();
            if (!raw) return;
            this.diVoice.draftInput = '';
            if (this.voiceCopilot?.runLocalRambleParse) {
                const msg = this.voiceCopilot.runLocalRambleParse(raw);
                this.syncDiVoiceFromSession({ active: true, state: 'listening', userText: raw, aiText: msg });
            } else {
                const next = (this.diVoice.draftItems || []).concat({
                    tempId: `draft_${Date.now()}`,
                    title: raw,
                    type: 'task',
                    durationMin: 30,
                });
                this.syncDiVoiceFromSession({ draftItems: next });
            }
        },

        cycleDiVoiceDraftType(tempId) {
            const order = ['task', 'event', 'note'];
            const item = (this.diVoice.draftItems || []).find((d) => d.tempId === tempId);
            if (!item) return;
            const nextType = order[(order.indexOf(item.type) + 1) % order.length];
            item.type = nextType;
            this.voiceCopilot?.updateDraftItem?.(tempId, { type: nextType });
            this.syncDynamicIsland(false);
        },

        removeDiVoiceDraft(tempId) {
            this.diVoice.draftItems = (this.diVoice.draftItems || []).filter((d) => d.tempId !== tempId);
            this.voiceCopilot?.removeDraftItem?.(tempId);
            this.syncDynamicIsland(false);
        },

        splitDiVoiceDraft(tempId) {
            const drafts = Array.isArray(this.diVoice.draftItems) ? this.diVoice.draftItems : [];
            const idx = drafts.findIndex((d) => d.tempId === tempId);
            if (idx === -1) return;

            const current = drafts[idx];
            const rawTitle = String(current.title || '').trim();
            if (!rawTitle) return;

            const actionVerbs = [
                'add', 'book', 'buy', 'call', 'cancel', 'check', 'clean', 'confirm',
                'do', 'draft', 'email', 'file', 'fill', 'find', 'finish', 'fix',
                'get', 'grab', 'log', 'make', 'message', 'order', 'pack', 'pay',
                'pick', 'plan', 'post', 'prep', 'print', 'read', 'renew', 'reply',
                'review', 'ring', 'schedule', 'send', 'set', 'sort', 'submit',
                'text', 'update', 'upload', 'visit', 'wash', 'write',
            ].join('|');

            const normalized = rawTitle
                .replace(/\bcomma\b/gi, ',')
                .replace(new RegExp(`\\band\\s+(?=(?:${actionVerbs})\\b)`, 'gi'), ' | ')
                .replace(/\b(?:and then|also|plus|next|then)\b/gi, ' | ')
                .replace(/[,;.\n]+/g, ' | ');

            let parts = normalized
                .split('|')
                .map((s) => s.replace(/^(?:(?:and\s+then|and|also|plus|next|then|so|um|uh|oh)\s+)+/i, '').trim())
                .filter(Boolean);

            if (parts.length < 2) {
                const words = rawTitle.split(/\s+/);
                if (words.length < 2) return;
                const mid = Math.ceil(words.length / 2);
                parts = [words.slice(0, mid).join(' '), words.slice(mid).join(' ')];
            }

            const baseDur = Number(current.durationMin) || 30;
            const splitDur = Math.max(5, Math.round(baseDur / parts.length));
            const replacement = parts.map((title, i) => ({
                tempId: i === 0 ? current.tempId : `draft_${Date.now()}_${i}_${Math.random().toString(36).slice(2, 5)}`,
                title,
                type: current.type || 'task',
                durationMin: splitDur,
            }));

            const nextDrafts = drafts.slice();
            nextDrafts.splice(idx, 1, ...replacement);
            this.diVoice.draftItems = nextDrafts;

            if (this.voiceCopilot) {
                this.voiceCopilot.drafts = nextDrafts.slice();
            }
            this.syncDynamicIsland(false);
        },

        commitDiVoiceDraft(destination) {
            const dest = destination === 'inbox' ? 'inbox' : 'today';
            if (this.voiceCopilot?.commitDraft) {
                this.voiceCopilot.commitDraft(dest);
            } else {
                this.diVoice.draftItems = [];
                this.syncDynamicIsland(false);
            }
        },

        startDiVoiceSession() {
            if (this.voiceCopilot) {
                return this.voiceCopilot.start();
            }
            this.diVoice.active = true;
            this.diVoice.sessionRunning = true;
            this.diVoice.muted = false;
            this.diVoice.state = 'listening';
            this.diVoice.userText = 'Listening…';
            this.diVoice.aiText = 'Voice module not loaded.';
            this.syncDynamicIsland(true);
        },

        toggleDiVoiceMute() {
            const nextMuted = !this.diVoice.muted;
            this.diVoice.muted = nextMuted;
            if (this.voiceCopilot) {
                return this.voiceCopilot.setMuted(nextMuted);
            }
            this.syncDynamicIsland(false);
        },

        bargeInDiVoice() {
            this.diVoice.muted = false;
            this.diVoice.state = 'listening';
            if (this.voiceCopilot) {
                return this.voiceCopilot.bargeIn();
            }
            if (typeof window.speechSynthesis !== 'undefined') {
                window.speechSynthesis.cancel?.();
            }
            this.syncDynamicIsland(false);
        },

        endDiVoice() {
            this.diVoice.active = false;
            this.diVoice.sessionRunning = false;
            this.diVoice.muted = false;
            this.diVoice.state = 'listening';
            this.voiceCopilot?.stop();
            if (this.diOverlayMode === 'menu' && this.diTab === 'voice') {
                this.dismissDiOverlay();
            } else {
                this.syncDynamicIsland(false);
            }
        },

        bindDiVoiceHooks() {
            try {
                if (typeof this.startLiveVoiceSession === 'function' && !this.startLiveVoiceSession._diWrapped) {
                    const origStart = this.startLiveVoiceSession.bind(this);
                    this._rawStartLiveVoiceSession = origStart;
                    const wrappedStart = (...args) => {
                        this.diVoice.active = true;
                        this.diVoice.muted = false;
                        this.diVoice.state = 'listening';
                        this.diVoice.aiText = 'Live voice connected.';
                        this.syncDynamicIsland(false);
                        return origStart(...args);
                    };
                    wrappedStart._diWrapped = true;
                    this.startLiveVoiceSession = wrappedStart;
                }

                if (typeof this.stopLiveVoiceSession === 'function' && !this.stopLiveVoiceSession._diWrapped) {
                    const origStop = this.stopLiveVoiceSession.bind(this);
                    const wrappedStop = (...args) => {
                        const res = origStop(...args);
                        this.diVoice.active = false;
                        this.diVoice.muted = false;
                        this.diVoice.state = 'listening';
                        this.syncDynamicIsland(false);
                        return res;
                    };
                    wrappedStop._diWrapped = true;
                    this.stopLiveVoiceSession = wrappedStop;
                }
            } catch (_) {}
        },

        renderDiPanelHtml() {
            const tab = this.diTab || 'index';
            if (tab === 'index') {
                const list = typeof SPREAD_REGISTRY === 'object' && SPREAD_REGISTRY ? Object.values(SPREAD_REGISTRY) : [];
                const isDaily = (item) => `${item.id || ''} ${item.label || ''}`.toLowerCase().includes('daily');
                const dailyItem = list.find(isDaily) || null;
                const scrollableList = list.filter((item) => item !== dailyItem);

                const todayLabel = new Date().toLocaleDateString('en-GB', {
                    weekday: 'short',
                    day: 'numeric',
                    month: 'short',
                });

                const activePos = this.diBentoActive.index;
                const coreItems = scrollableList.filter((x) => x.group === 'Core Planning');
                const habitItems = scrollableList.filter((x) => x.group === 'Reflection & Habits');
                const mediaItems = scrollableList.filter((x) => x.group === 'Media & Collections');
                const renderSubRows = (items) => (items.length ? items : list.slice(0, 3)).slice(0, 3).map((item) => `
                    <button type="button" class="di-bento-subrow" onclick="event.stopPropagation(); app.dismissDiOverlay(); app.setView?.('${item.id}');">
                        <span class="truncate">${escapeText(item.label)}</span>
                        <span class="di-bento-subbadge">${escapeText(typeof item.getBadge === 'function' ? item.getBadge(this) : '')}</span>
                    </button>
                `).join('');

                return `
                    <div class="di-bento-sheet">
                        <div class="px-1 shrink-0">
                            <span class="block text-[10px] font-bold uppercase tracking-widest opacity-60">BuJo Studio</span>
                            <span class="block text-sm font-extrabold">Index &amp; Spreads</span>
                        </div>
                        <div class="di-bento-grid" data-bento-tab="${this.diTab}" ${activePos ? `data-active="${activePos}"` : ''}>
                            <div class="di-bento-card ${activePos === 'tl' ? 'is-expanded' : ''}" data-slot="tl" data-theme="amber" onclick="app.dismissDiOverlay(); app.setView?.('${dailyItem?.id || 'daily'}');">
                                <div class="di-bento-main">
                                    <div class="di-bento-top"><span class="di-bento-icon">${ICONS.daily}</span><span class="di-bento-pill">Today</span></div>
                                    <div><h2 class="di-bento-title di-bento-full">Daily Log</h2><h2 class="di-bento-title di-bento-short">Daily</h2><p class="di-bento-sub">${escapeText(todayLabel)}</p></div>
                                </div>
                            </div>
                            <div class="di-bento-card ${activePos === 'tr' ? 'is-expanded' : ''}" data-slot="tr" data-theme="violet" onclick="app.toggleDiBentoCard('index','tr')">
                                <div class="di-bento-main">
                                    <div class="di-bento-top"><span class="di-bento-icon">${ICONS.projects}</span><span class="di-bento-pill">${coreItems.length || 3}</span></div>
                                    <div><h2 class="di-bento-title di-bento-full">Core Planning</h2><h2 class="di-bento-title di-bento-short">Core</h2><p class="di-bento-sub">Inbox &amp; projects</p></div>
                                </div>
                                <div class="di-bento-drawer"><div class="di-bento-drawer-head"><span class="di-bento-drawer-title">Core</span><button type="button" class="di-bento-close" onclick="event.stopPropagation(); app.toggleDiBentoCard('index','tr')">&times;</button></div><div class="di-bento-sublist">${renderSubRows(coreItems)}</div></div>
                            </div>
                            <div class="di-bento-card ${activePos === 'bl' ? 'is-expanded' : ''}" data-slot="bl" data-theme="mint" onclick="app.toggleDiBentoCard('index','bl')">
                                <div class="di-bento-main">
                                    <div class="di-bento-top"><span class="di-bento-icon">${ICONS.habits}</span><span class="di-bento-pill">${habitItems.length || 3}</span></div>
                                    <div><h2 class="di-bento-title di-bento-full">Reflection</h2><h2 class="di-bento-title di-bento-short">Habits</h2><p class="di-bento-sub">Habits &amp; mood</p></div>
                                </div>
                                <div class="di-bento-drawer"><div class="di-bento-drawer-head"><span class="di-bento-drawer-title">Habits</span><button type="button" class="di-bento-close" onclick="event.stopPropagation(); app.toggleDiBentoCard('index','bl')">&times;</button></div><div class="di-bento-sublist">${renderSubRows(habitItems)}</div></div>
                            </div>
                            <div class="di-bento-card ${activePos === 'br' ? 'is-expanded' : ''}" data-slot="br" data-theme="sky" onclick="app.toggleDiBentoCard('index','br')">
                                <div class="di-bento-main">
                                    <div class="di-bento-top"><span class="di-bento-icon">${ICONS.films}</span><span class="di-bento-pill">${mediaItems.length || 3}</span></div>
                                    <div><h2 class="di-bento-title di-bento-full">Media</h2><h2 class="di-bento-title di-bento-short">Media</h2><p class="di-bento-sub">Films &amp; lists</p></div>
                                </div>
                                <div class="di-bento-drawer"><div class="di-bento-drawer-head"><span class="di-bento-drawer-title">Media</span><button type="button" class="di-bento-close" onclick="event.stopPropagation(); app.toggleDiBentoCard('index','br')">&times;</button></div><div class="di-bento-sublist">${renderSubRows(mediaItems)}</div></div>
                            </div>
                        </div>
                    </div>
                `;
            }

            if (tab === 'focus') {
                const pos = this.diBentoActive.focus;
                return `
                    <div class="di-bento-sheet">
                        <div class="px-1 shrink-0"><span class="block text-[10px] font-bold uppercase tracking-widest opacity-60">BuJo Studio</span><span class="block text-sm font-extrabold">Focus Tunnel</span></div>
                        <div class="di-bento-grid" data-bento-tab="${this.diTab}" ${pos ? `data-active="${pos}"` : ''}>
                            <div class="di-bento-card ${pos === 'tl' ? 'is-expanded' : ''}" data-slot="tl" data-theme="amber" onclick="app.launchTakeoverTimer(540, 'Morning Launch', { isRoutine: true, theme: 'amber', originEl: this })">
                                <div class="di-bento-main"><div class="di-bento-top"><span class="di-bento-icon">${ICONS.sun}</span><span class="di-bento-pill">9m</span></div><div><h2 class="di-bento-title di-bento-full">Morning Launch</h2><h2 class="di-bento-title di-bento-short">Morning</h2><p class="di-bento-sub">Routine stack</p></div></div>
                            </div>
                            <div class="di-bento-card ${pos === 'tr' ? 'is-expanded' : ''}" data-slot="tr" data-theme="violet" onclick="app.toggleDiBentoCard('focus','tr')">
                                <div class="di-bento-main"><div class="di-bento-top"><span class="di-bento-icon">${ICONS.timer}</span><span class="di-bento-pill">3</span></div><div><h2 class="di-bento-title di-bento-full">Quick Sprints</h2><h2 class="di-bento-title di-bento-short">Sprints</h2><p class="di-bento-sub">10, 25, 45m</p></div></div>
                                <div class="di-bento-drawer"><div class="di-bento-drawer-head"><span class="di-bento-drawer-title">Sprints</span><button type="button" class="di-bento-close" onclick="event.stopPropagation(); app.toggleDiBentoCard('focus','tr')">&times;</button></div><div class="di-bento-sublist"><button type="button" class="di-bento-subrow" onclick="event.stopPropagation(); app.launchTakeoverTimer(600,'Starter Sprint',{theme:'violet',originEl:this})">Starter <span class="di-bento-subbadge">10m</span></button><button type="button" class="di-bento-subrow" onclick="event.stopPropagation(); app.launchTakeoverTimer(1500,'Pomodoro',{theme:'violet',originEl:this})">Pomodoro <span class="di-bento-subbadge">25m</span></button><button type="button" class="di-bento-subrow" onclick="event.stopPropagation(); app.launchTakeoverTimer(2700,'Flow Block',{theme:'violet',originEl:this})">Flow <span class="di-bento-subbadge">45m</span></button></div></div>
                            </div>
                            <div class="di-bento-card ${pos === 'bl' ? 'is-expanded' : ''}" data-slot="bl" data-theme="mint" onclick="app.toggleDiBentoCard('focus','bl')">
                                <div class="di-bento-main"><div class="di-bento-top"><span class="di-bento-icon">${ICONS.focus}</span><span class="di-bento-pill">2</span></div><div><h2 class="di-bento-title di-bento-full">Deep Work</h2><h2 class="di-bento-title di-bento-short">Deep</h2><p class="di-bento-sub">60 &amp; 90m</p></div></div>
                                <div class="di-bento-drawer"><div class="di-bento-drawer-head"><span class="di-bento-drawer-title">Deep Work</span><button type="button" class="di-bento-close" onclick="event.stopPropagation(); app.toggleDiBentoCard('focus','bl')">&times;</button></div><div class="di-bento-sublist"><button type="button" class="di-bento-subrow" onclick="event.stopPropagation(); app.launchTakeoverTimer(3600,'Power Hour',{theme:'mint',originEl:this})">Power Hour <span class="di-bento-subbadge">60m</span></button><button type="button" class="di-bento-subrow" onclick="event.stopPropagation(); app.launchTakeoverTimer(5400,'Ultradian',{theme:'mint',originEl:this})">Ultradian <span class="di-bento-subbadge">90m</span></button></div></div>
                            </div>
                            <div class="di-bento-card ${pos === 'br' ? 'is-expanded' : ''}" data-slot="br" data-theme="sky" onclick="app.toggleDiBentoCard('focus','br')">
                                <div class="di-bento-main"><div class="di-bento-top"><span class="di-bento-icon">${ICONS.moon}</span><span class="di-bento-pill">2</span></div><div><h2 class="di-bento-title di-bento-full">Wind Down</h2><h2 class="di-bento-title di-bento-short">Evening</h2><p class="di-bento-sub">15 &amp; 30m</p></div></div>
                                <div class="di-bento-drawer"><div class="di-bento-drawer-head"><span class="di-bento-drawer-title">Wind Down</span><button type="button" class="di-bento-close" onclick="event.stopPropagation(); app.toggleDiBentoCard('focus','br')">&times;</button></div><div class="di-bento-sublist"><button type="button" class="di-bento-subrow" onclick="event.stopPropagation(); app.launchTakeoverTimer(900,'Quick Reset',{theme:'sky',originEl:this})">Reset <span class="di-bento-subbadge">15m</span></button><button type="button" class="di-bento-subrow" onclick="event.stopPropagation(); app.launchTakeoverTimer(1800,'Screen-Off',{theme:'sky',originEl:this})">Prep <span class="di-bento-subbadge">30m</span></button></div></div>
                            </div>
                        </div>
                    </div>
                `;
            }

            if (tab === 'capture') {
                const isTask = this.diCaptureMode === 'task';
                return `
                    <div class="space-y-2.5">
                        <div class="flex items-center justify-between px-1">
                            <span class="text-sm font-extrabold">${isTask ? 'Add Task' : 'Rapid Log'}</span>
                            ${this.diFlash ? `<span class="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-500/20">${escapeText(this.diFlash)}</span>` : ''}
                        </div>
                        ${!isTask ? `
                            <div class="grid grid-cols-3 gap-1.5 text-xs font-bold">
                                ${['task', 'event', 'note'].map((t) => `<button type="button" onclick="app.diRapidType='${t}'; app.syncDynamicIsland(false);" class="py-1.5 rounded-full ${this.diRapidType === t ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900' : 'bg-white/30'}">${t === 'event' ? '○ Event' : t === 'note' ? '– Note' : '• Task'}</button>`).join('')}
                            </div>
                        ` : ''}
                        <div class="flex items-center gap-2">
                            <input type="text" value="${escapeText(this.diDraft)}" oninput="app.diDraft=this.value" onkeydown="if(event.key==='Enter')app.submitDiCapture?.()" placeholder="${isTask ? 'Task title...' : 'Brain dump for today...'}" class="flex-1 px-3.5 py-2 rounded-2xl text-xs bg-white/30 border border-white/45 focus:outline-none">
                            <button type="button" onclick="app.submitDiCapture?.()" class="px-4 py-2 rounded-2xl bg-slate-900 text-white dark:bg-white dark:text-slate-900 text-xs font-bold">Save</button>
                        </div>
                    </div>
                `;
            }

            if (tab === 'tools') {
                const activeSheet = this.diActiveToolSheet || '';
                const openGroup = this.diSettingsOpenGroup || '';
                const opacityAlpha = clampMenuOpacity(this.state?.menuOpacity ?? DEFAULT_MENU_OPACITY);
                const opacityPct = Math.round(opacityAlpha * 100);

                const apiServices = [
                    { id: 'gemini', label: 'Gemini API', storageKey: 'bujo_gemini_api_key', placeholder: 'AIza...', note: '' },
                    { id: 'tmdb', label: 'TMDB (Film Diary)', storageKey: 'bujo_tmdb_api_key', placeholder: 'TMDB key...', note: '' },
                    { id: 'oauth', label: 'Google OAuth Client ID', storageKey: 'bujo_google_client_id', placeholder: 'xxxx.apps.googleusercontent.com', note: '' },
                    { id: 'hardcover', label: 'Hardcover API (Books)', storageKey: 'bujo_hardcover_api_key', placeholder: 'Bearer token...', note: 'Open Library works keyless as a fallback' },
                ];

                const apiRowsHtml = apiServices.map((svc) => {
                    const existing = localStorage.getItem(svc.storageKey) || '';
                    return `
                        <div class="di-api-row" id="di-api-row-${svc.id}">
                            <div class="di-api-head">
                                <div class="min-w-0">
                                    <span class="block text-xs font-semibold truncate">${svc.label}</span>
                                    <span class="di-api-status block text-[10px] opacity-60">${existing ? 'Saved' : 'Not set'}${svc.note ? ` · ${svc.note}` : ''}</span>
                                </div>
                                <button type="button" onclick="app.toggleDiApiRow('${svc.id}')" class="di-api-plus" aria-label="Configure ${svc.label}">
                                    <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2.4" d="M12 5v14M5 12h14"/></svg>
                                </button>
                            </div>
                            <div class="di-api-body">
                                <div class="di-api-inner flex items-center gap-1.5 pt-1.5">
                                    <input id="di-api-input-${svc.id}" type="password" value="${escapeText(existing)}" placeholder="${svc.placeholder}" class="flex-1 min-w-0 px-2 py-1 rounded-lg bg-white/20 border border-white/25 text-[11px] outline-none" />
                                    <button type="button" onclick="app.saveDiApiKey('${svc.storageKey}', 'di-api-input-${svc.id}')" class="px-2.5 py-1 rounded-lg bg-white/30 text-[11px] font-bold shrink-0">Save</button>
                                </div>
                            </div>
                        </div>
                    `;
                }).join('');

                const subItem = (id, label, bodyHtml, idx) => `
                    <div class="di-accordion-item ${openGroup === id ? 'is-open' : ''} ${idx > 0 ? 'border-t border-white/20 pt-1.5' : ''}" data-group="${id}">
                        <button type="button" onclick="app.toggleDiSettingsGroup('${id}')" class="di-accordion-trigger">
                            <span>${label}</span>
                            <svg class="di-accordion-chevron" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2.2" d="M6 9l6 6 6-6"/></svg>
                        </button>
                        <div class="di-accordion-body">
                            <div class="di-accordion-inner px-2.5 pb-2 pt-1 space-y-2 text-xs">
                                ${bodyHtml}
                            </div>
                        </div>
                    </div>
                `;

                const presetButtons = [
                    { id: 'topo', label: 'Topo', dot: '#0284C7' },
                    { id: 'dotgrid', label: 'Dot Grid', dot: '#0F172A' },
                    { id: 'cloud-mesh', label: 'Cloud Mesh', dot: '#6366F1' },
                    { id: 'warm-paper', label: 'Warm Paper', dot: '#B45309' },
                    { id: 'dusk', label: 'Dusk', dot: '#8B5CF6' },
                ];

                return `
                    <div class="di-tools-stack ${activeSheet ? 'is-sheet-open' : ''}">
                        <div class="di-tools-base di-index-layout">
                            <div class="px-1 pb-2 shrink-0">
                                <span class="block text-[10px] font-bold uppercase tracking-widest opacity-60">BuJo Studio</span>
                                <span class="block text-sm font-extrabold">Quick Tools</span>
                            </div>
                            <div class="di-index-scroll no-scrollbar space-y-1.5">
                                ${rowHtml(ICONS.sun, 'Day Briefing', 'Today', false, 'app.dismissDiOverlay(); app.openDailyBriefingModal?.();')}
                                ${rowHtml(ICONS.moon, 'Evening Sweep', 'Triage', false, 'app.dismissDiOverlay(); app.openEveningSweepModal?.();')}
                                ${rowHtml(ICONS.future, 'Calendar Sync', '.ics', false, 'app.dismissDiOverlay(); app.openGoogleSyncModal?.();')}
                                <div class="border-t border-white/20 pt-1.5 mt-1.5">
                                    ${rowHtml(ICONS.settings, 'Settings', '›', false, "app.openDiToolSheet('settings')")}
                                </div>
                            </div>
                        </div>

                        <div class="di-tool-sheet di-settings-sheet di-index-layout">
                            <div class="px-1 pb-2 shrink-0 flex items-center justify-between">
                                <div>
                                    <span class="block text-[10px] font-bold uppercase tracking-widest opacity-60">Quick Tools</span>
                                    <span class="block text-sm font-extrabold">Settings</span>
                                </div>
                                <button type="button" onclick="app.openDiToolSheet('')" class="di-sheet-close-btn" aria-label="Collapse Settings">
                                    <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2.2" d="M19 9l-7 7-7-7"/></svg>
                                </button>
                            </div>

                            <div class="di-index-scroll no-scrollbar space-y-1.5">
                                ${subItem('appearance', 'Appearance', `
                                    <div class="flex items-center justify-between">
                                        <span class="opacity-80">Auto System Light / Dark</span>
                                        <input type="checkbox" ${this.diTheme === 'auto' ? 'checked' : ''} onchange="app.setDiTheme(this.checked ? 'auto' : (document.documentElement.classList.contains('dark-theme') ? 'dark' : 'light'))" class="accent-white" />
                                    </div>
                                    <div class="pt-1 space-y-1">
                                        <div class="flex items-center justify-between gap-2">
                                            <label for="menu-opacity-slider" class="text-[10px] font-bold uppercase tracking-wider opacity-60">Menu Opacity</label>
                                            <div class="flex items-center gap-1.5">
                                                <span id="menu-opacity-value" class="tabular-nums text-[10px] font-bold opacity-80">${opacityPct}%</span>
                                                <button type="button" onclick="app.resetMenuOpacity()" class="px-2 py-0.5 rounded-full bg-white/25 text-[10px] font-bold">Reset</button>
                                            </div>
                                        </div>
                                        <input
                                            id="menu-opacity-slider"
                                            type="range"
                                            min="45"
                                            max="98"
                                            step="1"
                                            value="${opacityPct}"
                                            class="w-full accent-white cursor-pointer"
                                            aria-label="Menu Opacity"
                                        />
                                    </div>
                                    <div class="pt-1">
                                        <span class="block text-[10px] font-bold uppercase tracking-wider opacity-60 mb-1.5">Theme Preset</span>
                                        <div class="grid grid-cols-2 gap-1.5">
                                            ${presetButtons.map((p) => {
                                                const active = normalizePreset(this.diThemePreset || 'topo') === p.id;
                                                return `
                                                    <button type="button" onclick="app.setDiThemePreset('${p.id}')" class="flex items-center gap-1.5 px-2 py-1.5 rounded-lg ${active ? 'bg-white/35 ring-1 ring-white/50 font-bold' : 'bg-white/15 font-semibold'} text-left min-w-0">
                                                        <span class="w-2.5 h-2.5 rounded-full shrink-0" style="background:${p.dot};"></span>
                                                        <span class="truncate text-[11px]">${p.label}</span>
                                                    </button>
                                                `;
                                            }).join('')}
                                        </div>
                                    </div>
                                `, 0)}

                                ${subItem('preferences', 'Preferences', `
                                    <div class="grid grid-cols-2 gap-1.5">
                                        <label class="block">
                                            <span class="block text-[10px] opacity-60 mb-0.5">Day Start</span>
                                            <input type="time" value="07:30" class="w-full px-2 py-1 rounded-lg bg-white/20 border border-white/25 text-[11px] outline-none" />
                                        </label>
                                        <label class="block">
                                            <span class="block text-[10px] opacity-60 mb-0.5">Evening Sweep</span>
                                            <input type="time" value="21:00" class="w-full px-2 py-1 rounded-lg bg-white/20 border border-white/25 text-[11px] outline-none" />
                                        </label>
                                    </div>
                                    <div class="grid grid-cols-2 gap-1.5">
                                        <label class="block">
                                            <span class="block text-[10px] opacity-60 mb-0.5">Focus Default (m)</span>
                                            <input type="number" value="25" min="5" max="90" class="w-full px-2 py-1 rounded-lg bg-white/20 border border-white/25 text-[11px] outline-none" />
                                        </label>
                                        <label class="block">
                                            <span class="block text-[10px] opacity-60 mb-0.5">Currency</span>
                                            <select class="w-full px-2 py-1 rounded-lg bg-white/20 border border-white/25 text-[11px] outline-none">
                                                <option value="GBP">GBP (£)</option>
                                                <option value="USD">USD ($)</option>
                                                <option value="EUR">EUR (€)</option>
                                            </select>
                                        </label>
                                    </div>
                                    <label class="block">
                                        <span class="block text-[10px] opacity-60 mb-0.5">Home Location</span>
                                        <input type="text" placeholder="City / Region..." class="w-full px-2 py-1 rounded-lg bg-white/20 border border-white/25 text-[11px] outline-none" />
                                    </label>
                                `, 1)}

                                ${subItem('api', 'API Keys', `
                                    <div class="space-y-1.5">${apiRowsHtml}</div>
                                `, 2)}

                                ${subItem('sync', 'Sync', `
                                    <div class="di-api-row" id="di-api-row-gcal">
                                        <div class="di-api-head">
                                            <div class="min-w-0">
                                                <span class="block text-xs font-semibold">Google Calendar &amp; Gmail</span>
                                                <span class="di-api-status block text-[10px] opacity-60">Tap + to configure</span>
                                            </div>
                                            <button type="button" onclick="app.toggleDiApiRow('gcal')" class="di-api-plus" aria-label="Configure Google Calendar and Gmail">
                                                <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2.4" d="M12 5v14M5 12h14"/></svg>
                                            </button>
                                        </div>
                                        <div class="di-api-body">
                                            <div class="di-api-inner pt-1.5 space-y-1.5">
                                                <button type="button" onclick="app.connectGoogleSync?.()" class="w-full py-1.5 rounded-lg bg-white/25 font-bold text-[11px]">Connect / Refresh Token</button>
                                            </div>
                                        </div>
                                    </div>

                                    <div class="di-api-row" id="di-api-row-gist">
                                        <div class="di-api-head">
                                            <div class="min-w-0">
                                                <span class="block text-xs font-semibold">GitHub Gist Cloud Sync</span>
                                                <span class="di-api-status block text-[10px] opacity-60">${localStorage.getItem('bujo_gist_token') ? 'Configured' : 'Not set'}</span>
                                            </div>
                                            <button type="button" onclick="app.toggleDiApiRow('gist')" class="di-api-plus" aria-label="Configure GitHub Gist Sync">
                                                <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2.4" d="M12 5v14M5 12h14"/></svg>
                                            </button>
                                        </div>
                                        <div class="di-api-body">
                                            <div class="di-api-inner pt-1.5 space-y-1.5">
                                                <input id="di-api-input-gist-token" type="password" value="${escapeText(localStorage.getItem('bujo_gist_token') || '')}" placeholder="Personal Access Token (ghp_...)" class="w-full px-2 py-1 rounded-lg bg-white/20 border border-white/25 text-[11px] outline-none" />
                                                <div class="flex items-center gap-1.5">
                                                    <input id="di-api-input-gist-id" type="text" value="${escapeText(localStorage.getItem('bujo_gist_id') || '')}" placeholder="Gist ID (optional)" class="flex-1 min-w-0 px-2 py-1 rounded-lg bg-white/20 border border-white/25 text-[11px] outline-none" />
                                                    <button type="button" onclick="app.saveDiApiKey('bujo_gist_token', 'di-api-input-gist-token'); app.saveDiApiKey('bujo_gist_id', 'di-api-input-gist-id');" class="px-2.5 py-1 rounded-lg bg-white/30 text-[11px] font-bold shrink-0">Save</button>
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                `, 3)}

                                ${subItem('backup', 'Backup, Restore &amp; Reset', `
                                    <div class="grid grid-cols-2 gap-1.5">
                                        <button type="button" onclick="app.exportBackupJson?.()" class="py-1.5 rounded-lg bg-white/25 font-bold">Export JSON</button>
                                        <button type="button" onclick="app.importBackupJson?.()" class="py-1.5 rounded-lg bg-white/20 font-bold">Restore JSON</button>
                                    </div>
                                    <button type="button" onclick="if (confirm('Clear local cache on this device?')) { localStorage.clear(); location.reload(); }" class="w-full py-1.5 rounded-lg bg-red-500/25 border border-red-400/30 font-bold">Reset Local Cache</button>
                                `, 4)}
                            </div>
                        </div>
                    </div>
                `;
            }

            if (tab === 'voice') {
                const v = this.diVoice;
                const drafts = Array.isArray(v.draftItems) ? v.draftItems : [];
                const isLive = Boolean(this.liveSessionActive || v.sessionRunning);
                const stateLabel = v.muted
                    ? 'Muted'
                    : (v.state === 'thinking' ? 'Thinking…' : (v.state === 'speaking' ? 'Speaking' : (isLive ? 'Listening…' : 'Ready')));
                const barCls = (!isLive || v.muted)
                    ? 'is-muted'
                    : (v.state === 'thinking' ? 'is-thinking' : (v.state === 'speaking' ? 'is-speaking' : ''));
                const delays = [0.05, 0.16, 0.28, 0.10, 0.22, 0.08, 0.20];
                const typeGlyph = (t) => (t === 'event' ? '○' : (t === 'note' ? '–' : '•'));

                const draftRowsHtml = drafts.length
                    ? drafts.map((d) => `
                        <div class="flex items-center justify-between gap-1.5 px-2.5 py-1.5 rounded-xl bg-white/25 border border-white/30 text-xs">
                            <button type="button" onclick="app.cycleDiVoiceDraftType('${escapeText(d.tempId)}')" title="Cycle type" class="w-6 h-6 rounded-lg bg-white/30 font-bold shrink-0">
                                ${typeGlyph(d.type)}
                            </button>
                            <input type="text" value="${escapeText(d.title)}"
                                onchange="app.voiceCopilot?.updateDraftItem?.('${escapeText(d.tempId)}', { title: this.value })"
                                class="flex-1 min-w-0 bg-transparent font-semibold outline-none truncate" />
                            <span class="text-[10px] font-mono opacity-75 shrink-0">${Number(d.durationMin) || 30}m</span>
                            <button type="button" onclick="app.splitDiVoiceDraft('${escapeText(d.tempId)}')" title="Split phrase" class="px-1.5 py-0.5 rounded-md bg-white/30 text-[10px] font-bold shrink-0">Split</button>
                            <button type="button" onclick="app.removeDiVoiceDraft('${escapeText(d.tempId)}')" aria-label="Remove item" class="text-xs opacity-70 hover:opacity-100 px-1 shrink-0">✕</button>
                        </div>
                    `).join('')
                    : `<p class="text-[11px] opacity-65 px-1 py-2 text-center">No staged items yet — ramble above or type a quick line.</p>`;

                return `
                    <div class="di-index-layout space-y-2.5 p-1 rounded-2xl ${isLive && v.state === 'thinking' && !v.muted ? 'voice-thinking-shimmer' : ''}">
                        <div class="flex items-center justify-between px-1 shrink-0">
                            <span class="text-[11px] font-extrabold uppercase tracking-widest">${stateLabel}</span>
                            <div class="flex items-center gap-1.5">
                                ${drafts.length ? `<span class="text-[10px] font-bold px-2 py-0.5 rounded-full bg-white/30 tabular-nums">${drafts.length} staged</span>` : ''}
                                <button type="button" onclick="app.dismissDiOverlay()" class="px-2.5 py-1 rounded-full bg-white/30 text-[10px] font-bold">⌄ Min</button>
                            </div>
                        </div>

                        <div onclick="app.bargeInDiVoice()" title="Tap waveform to interrupt" class="h-10 flex items-center justify-center gap-2 cursor-pointer select-none shrink-0">
                            ${delays.map((d) => `<span class="wave-bar ${barCls}" style="animation-delay:${d}s"></span>`).join('')}
                        </div>

                        <div class="space-y-0.5 px-1 text-left shrink-0">
                            <p class="text-sm font-bold leading-snug">${escapeText(v.aiText)}</p>
                            <p class="text-xs opacity-60 italic truncate">“${escapeText(v.userText)}”</p>
                        </div>

                        <div class="di-index-scroll no-scrollbar space-y-1.5 max-h-44 pr-0.5">
                            ${draftRowsHtml}
                        </div>

                        <div class="flex items-center gap-1.5 shrink-0">
                            <input type="text" value="${escapeText(v.draftInput || '')}"
                                oninput="app.diVoice.draftInput = this.value"
                                onkeydown="if(event.key==='Enter'){event.preventDefault();app.stageManualVoiceDraft();}"
                                placeholder="Type or paste a ramble to stage…"
                                class="flex-1 min-w-0 px-3 py-1.5 rounded-xl bg-white/25 border border-white/35 text-xs outline-none" />
                            <button type="button" onclick="app.stageManualVoiceDraft()" class="px-3 py-1.5 rounded-xl bg-white/35 text-xs font-bold shrink-0">Stage</button>
                        </div>

                        <div class="flex items-center gap-1.5 pt-1 shrink-0">
                            <button type="button" onclick="app.commitDiVoiceDraft('today')" ${drafts.length ? '' : 'disabled'}
                                class="flex-1 py-2 px-2.5 rounded-full bg-slate-900 text-white dark:bg-white dark:text-slate-900 text-xs font-bold disabled:opacity-40">
                                Today
                            </button>
                            <button type="button" onclick="app.commitDiVoiceDraft('inbox')" ${drafts.length ? '' : 'disabled'}
                                class="flex-1 py-2 px-2.5 rounded-full bg-sky-600 text-white text-xs font-bold disabled:opacity-40">
                                Inbox
                            </button>
                            <button type="button" onclick="${isLive ? 'app.endDiVoice()' : 'app.startDiVoiceSession()'}"
                                class="py-2 px-3 rounded-full ${isLive ? 'bg-rose-600 text-white' : 'bg-emerald-600 text-white'} text-xs font-bold shrink-0">
                                ${isLive ? 'End Session' : 'Start Voice'}
                            </button>
                            <button type="button" onclick="app.toggleDiVoiceMute()" class="py-2 px-3 rounded-full bg-white/35 text-xs font-bold shrink-0">
                                ${v.muted ? 'Unmute' : 'Mute'}
                            </button>
                        </div>
                    </div>
                `;
            }

            return '';
        },

        renderDiLiveSlotHtml() {
            if (this.diTimer.active && this.diOverlayMode !== 'menu') {
                return `
                    <button type="button" onclick="app.openTakeoverFromDock(this)" class="di-dyn-meta text-left min-w-0 flex-1">
                        <div id="di-live-countdown" class="di-dyn-digits">${fmtMMSS(this.diTimer.sec)}</div>
                        <div class="di-dyn-sub">${escapeText(this.diTimer.title)}</div>
                    </button>
                    <div class="di-dyn-actions">
                        <button type="button" onclick="event.stopPropagation(); app.toggleDiTimerPause()" class="di-dyn-action is-pause">
                            ${this.diTimer.paused ? 'Resume' : 'Pause'}
                        </button>
                        <button type="button" onclick="event.stopPropagation(); app.stopDiTimer()" class="di-dyn-action is-stop">
                            Stop
                        </button>
                    </div>
                `;
            }

            if (this.diUndo?.active) {
                const remaining = Math.max(0, this.diUndo.expiresAt - Date.now());
                const ratio = Math.max(0, Math.min(1, remaining / Math.max(1, this.diUndo.durationMs)));
                return `
                    <div class="di-live-row is-undo" role="status" aria-live="polite">
                        <div class="di-undo-slot">
                            <span id="di-undo-fill" class="di-undo-fill" style="transform:scaleX(${ratio.toFixed(4)});"></span>
                            <span class="di-undo-label">${escapeText(this.diUndo.label)}</span>
                        </div>
                        <button type="button" onclick="app.triggerDiUndo()" class="di-undo-btn shrink-0">Undo</button>
                    </div>
                `;
            }
            if (this.diFlash) {
                return `
                    <div class="di-live-row is-celebrate" role="status" aria-live="polite">
                        <span class="di-celebrate-badge" aria-hidden="true">${ICONS.sparkle}</span>
                        <span class="di-celebrate-label">${escapeText(this.diFlash)}</span>
                    </div>
                `;
            }

            const isSettingsSheetOpen = this.diOverlayMode === 'menu' &&
                (this.diTab === 'settings' || (this.diTab === 'tools' && this.diActiveToolSheet === 'settings'));

            if (isSettingsSheetOpen) {
                const prefersDark = window.matchMedia?.('(prefers-color-scheme: dark)').matches;
                const isDark = this.diTheme === 'dark' || (this.diTheme === 'auto' && prefersDark);
                const isFrosted = this.diSurface === 'frosted';

                return `
                    <div class="di-dock-controls" role="group" aria-label="Theme and surface controls">
                        <div class="di-dock-slider ${isDark ? 'is-second' : ''}" data-count="2">
                            <span class="di-dock-slider-thumb" aria-hidden="true"></span>
                            <button type="button" onclick="app.setDiTheme('light')" class="${!isDark ? 'is-active' : ''}">Light</button>
                            <button type="button" onclick="app.setDiTheme('dark')" class="${isDark ? 'is-active' : ''}">Dark</button>
                        </div>
                        <div class="di-dock-slider ${isFrosted ? 'is-second' : ''}" data-count="2">
                            <span class="di-dock-slider-thumb" aria-hidden="true"></span>
                            <button type="button" onclick="app.setDiSurface('glass')" class="${!isFrosted ? 'is-active' : ''}">Glass</button>
                            <button type="button" onclick="app.setDiSurface('frosted')" class="${isFrosted ? 'is-active' : ''}">Frost</button>
                        </div>
                    </div>
                `;
            }

            if (this.diOverlayMode === 'menu' && this.diTab === 'capture') {
                return `
                    <div class="segmented-slider ${this.diCaptureMode === 'task' ? 'is-second' : ''} shrink-0">
                        <div class="segmented-slider-thumb"></div>
                        <button type="button" onclick="app.diCaptureMode='rapid'; app.syncDynamicIsland(true);">Rapid Log</button>
                        <button type="button" onclick="app.diCaptureMode='task'; app.syncDynamicIsland(true);">Add Task</button>
                    </div>
                `;
            }

            if (this.diVoice.active || (this.diOverlayMode === 'menu' && this.diTab === 'voice')) {
                const v = this.diVoice;
                const barCls = v.muted ? 'is-muted' : (v.state === 'thinking' ? 'is-thinking' : (v.state === 'speaking' ? 'is-speaking' : ''));
                return `
                    <div onclick="app.openDiTab('voice')" class="flex items-center gap-1 h-5 cursor-pointer shrink-0">
                        <span class="wave-bar-sm ${barCls}" style="animation-delay:0.05s"></span>
                        <span class="wave-bar-sm ${barCls}" style="animation-delay:0.18s"></span>
                        <span class="wave-bar-sm ${barCls}" style="animation-delay:0.30s"></span>
                        <span class="wave-bar-sm ${barCls}" style="animation-delay:0.12s"></span>
                    </div>
                    <div class="flex items-center gap-1.5 ml-auto shrink-0">
                        <button type="button" onclick="app.toggleDiVoiceMute()" class="px-3 py-1.5 rounded-full bg-white/35 text-xs font-bold">${v.muted ? 'Unmute' : 'Mute'}</button>
                        <button type="button" onclick="app.endDiVoice()" class="px-3 py-1.5 rounded-full bg-emerald-600 text-white text-xs font-bold">End</button>
                    </div>
                `;
            }

            return '';
        },

        syncDynamicIsland(animate = false) {
            const island = document.getElementById('dynamic-island');
            const panel = document.getElementById('island-panel-body');
            const liveSlot = document.getElementById('island-live-slot');
            const backdrop = document.getElementById('menu-backdrop');
            const hairline = document.getElementById('routine-hairline');
            const hairlineFill = document.getElementById('routine-hairline-fill');
            if (!island || !panel || !liveSlot || !backdrop) return;

            island.dataset.tab = this.diTab || 'index';

            const prevChassis = island.classList.contains('mode-menu')
                ? 'mode-menu'
                : (island.classList.contains('mode-timer-card')
                    ? 'mode-timer-card'
                    : (island.classList.contains('mode-live') ? 'mode-live' : 'mode-rest'));

            const mode = this.diOverlayMode;
            const isSettingsSheetOpen = mode === 'menu' &&
                (this.diTab === 'settings' || (this.diTab === 'tools' && this.diActiveToolSheet === 'settings'));
            const isContext = mode === 'menu' && (isSettingsSheetOpen || this.diTab === 'capture' || this.diTab === 'voice');
            const hasLive =
                this.diTimer.active ||
                this.diVoice.active ||
                Boolean(this.diUndo?.active) ||
                Boolean(this.diFlash);
            const isReopeningFromLive = mode === 'menu' && !isContext && hasLive && this._diReopeningFromLive;

            const chassis = mode === 'menu'
                ? 'mode-menu'
                : (mode === 'timer-card' ? 'mode-timer-card' : (hasLive ? 'mode-live' : 'mode-rest'));

            const voiceGlow = this.diVoice.active || (mode === 'menu' && this.diTab === 'voice');
            const glow = this.diTimer.active
                ? (this.diTimer.done ? 'glow-red-pulse' : 'glow-red')
                : (this.diFlash ? 'glow-emerald' : (voiceGlow ? 'glow-green' : ''));

            const keepMorphClasses = this.diMorph?.active && mode === 'timer-card';
            const isBelowMorph = keepMorphClasses && this.diMorph.orientation === 'below';

            const isTakeover = Boolean(this.diTimer.active && this.diTakeover.open && mode === 'timer-card');
            island.className = [
                'dynamic-island',
                chassis,
                isContext ? 'mode-context-bar' : '',
                isTakeover ? 'is-dynamic-takeover' : '',
                isReopeningFromLive ? 'is-reopening-from-live' : '',
                keepMorphClasses ? 'is-morph-entering' : '',
                isBelowMorph ? 'is-morph-entering-below' : '',
                glow,
                'optical-glass-surface',
                this.diSurface === 'frosted' ? 'surface-frosted' : '',
            ].filter(Boolean).join(' ');
            document.documentElement.style.setProperty('--island-accent', TAB_ACCENTS[this.diTab] || TAB_ACCENTS.index);

            this.applyMenuOpacityTokens(this.state?.menuOpacity ?? DEFAULT_MENU_OPACITY);
            this.applyDiFill();

            let takeoverEl = document.getElementById('di-sheet-takeover');
            if (!takeoverEl) {
                takeoverEl = document.createElement('div');
                takeoverEl.id = 'di-sheet-takeover';
                takeoverEl.className = 'di-sheet-takeover';
                island.appendChild(takeoverEl);
            }
            if (isTakeover) {
                const t = this.diTimer;
                const r = 59;
                const c = 2 * Math.PI * r;
                const ratio = Math.max(0, Math.min(1, t.sec / Math.max(1, t.total)));
                const offset = c * (1 - ratio);
                const themeMap = {
                    amber:  { bg: 'linear-gradient(155deg, #fff5d6, #fde4a6)', chip: 'rgba(245,184,65,0.26)', accent: '#b45309' },
                    violet: { bg: 'linear-gradient(155deg, #f3efff, #dcd0ff)', chip: 'rgba(139,92,246,0.20)', accent: '#6d28d9' },
                    mint:   { bg: 'linear-gradient(155deg, #e7f9f0, #c8eedc)', chip: 'rgba(16,185,129,0.20)', accent: '#047857' },
                    sky:    { bg: 'linear-gradient(155deg, #e6f2ff, #c9e2ff)', chip: 'rgba(59,130,246,0.20)', accent: '#1d4ed8' },
                };
                const th = themeMap[this.diTakeover.theme] || themeMap.violet;
                takeoverEl.style.setProperty('--takeover-bg', th.bg);
                takeoverEl.style.setProperty('--takeover-chip', th.chip);
                takeoverEl.style.setProperty('--takeover-accent', th.accent);
                takeoverEl.style.setProperty('--ox', `${this.diTakeover.originRect?.ox ?? 50}%`);
                takeoverEl.style.setProperty('--oy', `${this.diTakeover.originRect?.oy ?? 85}%`);
                if (takeoverEl.dataset.built !== '3') {
                    takeoverEl.dataset.built = '3';
                    takeoverEl.innerHTML = `
                        <div class="di-takeover-body">
                            <div class="di-takeover-top">
                                <div>
                                    <div class="di-takeover-eyebrow">Focus Tunnel</div>
                                    <div class="di-takeover-label" id="di-to-label"></div>
                                </div>
                                <div class="di-takeover-top-actions">
                                    <span class="di-takeover-pill" id="di-to-pill"></span>
                                    <button type="button" class="di-takeover-min-btn" aria-label="Minimize timer to dock" onclick="event.stopPropagation(); app.hideTakeoverToMenu()">
                                        ${ICONS.collapse}
                                    </button>
                                </div>
                            </div>
                            <div class="di-takeover-stage ${this.diAdjustOpenDir === -1 ? 'is-adjust-reduce' : (this.diAdjustOpenDir === 1 ? 'is-adjust-add' : '')}" id="di-takeover-stage">
                                <div class="di-ring-wrap">
                                    <div class="di-ring-glass"><div class="di-ring-shimmer"></div></div>
                                    <svg class="di-ring-svg" viewBox="0 0 140 140">
                                        <circle class="di-ring-track" cx="70" cy="70" r="${r}"/>
                                        <circle id="di-ring-fill" class="di-ring-fill" cx="70" cy="70" r="${r}" stroke-dasharray="${c.toFixed(2)}" stroke-dashoffset="${offset.toFixed(2)}"/>
                                    </svg>
                                    <div class="di-ring-readout">
                                        <div id="di-ring-digits" class="di-ring-digits">${fmtMMSS(t.sec)}</div>
                                        <div id="di-ring-state" class="di-ring-state">In flow</div>
                                    </div>
                                </div>
                                <div class="di-adjust-slot">
                                    <div class="di-adjust-card is-reduce ${this.diAdjustOpenDir === -1 ? 'is-open' : ''}" id="di-reduce-card" onclick="event.stopPropagation(); app.toggleDiAdjustCard(-1)">
                                        <div class="di-adjust-main">
                                            <span class="di-adjust-sign">&minus;</span>
                                            <div>
                                                <div class="di-adjust-title">Reduce Time</div>
                                                <div class="di-adjust-sub">Trim session</div>
                                            </div>
                                        </div>
                                        <div class="di-adjust-steps">
                                            <div class="di-steps-head">
                                                <span class="di-adjust-sign">&minus;</span>
                                                <span class="di-steps-title">Reduce Time</span>
                                                <span class="di-steps-sub">Trim session</span>
                                                <button type="button" class="di-steps-close" onclick="event.stopPropagation(); app.toggleDiAdjustCard(null)">&times;</button>
                                            </div>
                                            <div class="di-steps-grid" id="di-reduce-steps"></div>
                                        </div>
                                    </div>
                                    <div class="di-adjust-card is-add ${this.diAdjustOpenDir === 1 ? 'is-open' : ''}" id="di-add-card" onclick="event.stopPropagation(); app.toggleDiAdjustCard(1)">
                                        <div class="di-adjust-main">
                                            <span class="di-adjust-sign">+</span>
                                            <div>
                                                <div class="di-adjust-title">Add Time</div>
                                                <div class="di-adjust-sub">Extend session</div>
                                            </div>
                                        </div>
                                        <div class="di-adjust-steps">
                                            <div class="di-steps-head">
                                                <span class="di-adjust-sign">+</span>
                                                <span class="di-steps-title">Add Time</span>
                                                <span class="di-steps-sub">Extend session</span>
                                                <button type="button" class="di-steps-close" onclick="event.stopPropagation(); app.toggleDiAdjustCard(null)">&times;</button>
                                            </div>
                                            <div class="di-steps-grid" id="di-add-steps"></div>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>
                        <div class="di-dynamic-dock">
                            <div id="di-dynamic-liquid" class="di-dynamic-liquid" style="transform:scaleX(${ratio.toFixed(4)})"></div>
                            <button type="button" id="di-dyn-menu-orb" class="menu-orb is-hidden-for-glide" aria-label="Return to menu" onclick="event.stopPropagation(); app.hideTakeoverToMenu()">${ICONS.menu}</button>
                            <div class="di-dyn-meta">
                                <div id="di-dyn-digits" class="di-dyn-digits">${fmtMMSS(t.sec)}</div>
                                <div id="di-dyn-sub" class="di-dyn-sub">${escapeText(t.title)}</div>
                            </div>
                            <div class="di-dyn-actions">
                                <button type="button" class="di-dyn-action is-pause" onclick="event.stopPropagation(); app.toggleDiTimerPause()">${t.paused ? 'Resume' : 'Pause'}</button>
                                <button type="button" class="di-dyn-action is-stop" onclick="event.stopPropagation(); app.stopDiTimer()">Stop</button>
                            </div>
                        </div>
                    `;
                }
                const lbl = document.getElementById('di-to-label');
                const pill = document.getElementById('di-to-pill');
                const sub = document.getElementById('di-dyn-sub');
                if (lbl) lbl.textContent = t.title;
                if (pill) pill.textContent = `${Math.max(1, Math.round(t.total / 60))}m`;
                if (sub) sub.textContent = t.title;
                this.renderAdjustStepButtons();
                this.updateDiTimerDom();
                takeoverEl.classList.add('is-open');
            } else {
                takeoverEl.classList.remove('is-open', 'is-running');
            }

            const leftBtn = island.querySelector('.island-left-menu-btn');
            if (leftBtn) {
                leftBtn.classList.toggle('is-selected', mode !== 'menu' && hasLive);
            }

            island.querySelectorAll('.dock-tab-btn').forEach((btn) => {
                btn.classList.toggle('is-active', mode === 'menu' && btn.dataset.tab === this.diTab);
            });

            if (mode === 'menu' || mode === 'timer-card') {
                panel.style.opacity = isTakeover ? '0' : '1';
                panel.style.pointerEvents = isTakeover ? 'none' : '';
                if (!isTakeover) {
                    panel.innerHTML = this.renderDiPanelHtml();
                    if (animate) {
                        panel.classList.remove('is-animating');
                        void panel.offsetWidth;
                        panel.classList.add('is-animating');
                    }
                }
                backdrop.classList.remove('is-hidden');
            } else {
                panel.style.opacity = '';
                panel.style.pointerEvents = '';
                backdrop.classList.add('is-hidden');
            }

            liveSlot.innerHTML = this.renderDiLiveSlotHtml();
            this.applyDiFill();

            if (animate && prevChassis === 'mode-rest' && chassis !== 'mode-rest') {
                this.runHorizontalThenVerticalExtend(island, {
                    isMenuOrCard: chassis === 'mode-menu' || chassis === 'mode-timer-card',
                    isDockBar: chassis === 'mode-live',
                });
            }

            if (hairline && hairlineFill) {
                const show = this.diTimer.active && this.diTimer.isRoutine && mode !== 'timer-card';
                hairline.classList.toggle('hidden', !show);
                if (show) {
                    const pct = Math.max(6, Math.min(100, (1 - this.diTimer.sec / Math.max(1, this.diTimer.total)) * 100));
                    hairlineFill.style.width = `${pct.toFixed(1)}%`;
                }
            }
        },
    });

    window.applyMenuOpacity = (value, persist = false) => app.applyMenuOpacity(value, persist);

    if (!window._diEscapeBound) {
        window._diEscapeBound = true;
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape' && app.diOverlayMode !== 'none') app.dismissDiOverlay();
        });
    }

    if (!window._diMounted) {
        window._diMounted = true;
        if (document.readyState === 'loading') {
            document.addEventListener('DOMContentLoaded', () => app.mountDynamicIsland(), { once: true });
        } else {
            app.mountDynamicIsland();
        }
    }
})();
