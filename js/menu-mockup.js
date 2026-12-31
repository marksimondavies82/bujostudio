(() => {
    if (typeof app === 'undefined') return;

    const ARCH_THEME_KEY = 'bujo_studio_theme_v2';
    const UNDO_DURATION_MS = 3000;
    const CELEBRATE_DURATION_MS = 3500;
    const MORPH_EASE = 'cubic-bezier(0.22, 1, 0.36, 1)';
    const DEFAULT_MENU_OPACITY = 0.78;

    const ICONS = {
        daily:    '<svg class="bare-icon-sm" fill="none" stroke="currentColor" viewBox="0 0 24 24"><circle cx="12" cy="12" r="4"/><path stroke-linecap="round" d="M12 2.5v2.2m0 14.6v2.2M5.28 5.28l1.55 1.55m10.34 10.34l1.55 1.55M2.5 12h2.2m14.6 0h2.2"/></svg>',
        projects: '<svg class="bare-icon-sm" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M3 7a2 2 0 012-2h4l2 2h8a2 2 0 012 2v8a2 2 0 01-2 2H5a2 2 0 01-2-2V7z"/></svg>',
        future:   '<svg class="bare-icon-sm" fill="none" stroke="currentColor" viewBox="0 0 24 24"><rect x="3.5" y="5" width="17" height="15.5" rx="3"/><path stroke-linecap="round" d="M8 3v4M16 3v4M3.5 9.5h17"/></svg>',
        habits:   '<svg class="bare-icon-sm" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"/></svg>',
        films:    '<svg class="bare-icon-sm" fill="none" stroke="currentColor" viewBox="0 0 24 24"><rect x="3.5" y="5" width="17" height="14" rx="2.5"/><path stroke-linecap="round" d="M7.5 5v14M16.5 5v14M3.5 12h17"/></svg>',
        timer:    '<svg class="bare-icon-sm" fill="none" stroke="currentColor" viewBox="0 0 24 24"><circle cx="12" cy="13" r="8"/><path stroke-linecap="round" d="M12 9v4l2.5 1.5M9.5 2.5h5"/></svg>',
        focus:    '<svg class="bare-icon-sm" fill="none" stroke="currentColor" viewBox="0 0 24 24"><circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4.5"/><circle cx="12" cy="12" r="1.4" fill="currentColor" stroke="none"/></svg>',
        sun:      '<svg class="bare-icon-sm" fill="none" stroke="currentColor" viewBox="0 0 24 24"><circle cx="12" cy="12" r="4"/><path stroke-linecap="round" d="M12 3v2m0 14v2M4.93 4.93l1.41 1.41m11.32 11.32l1.41 1.41M3 12h2m14 0h2"/></svg>',
        moon:     '<svg class="bare-icon-sm" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M21 12.79A9 9 0 1111.21 3 7 7 0 0021 12.79z"/></svg>',
        settings: '<svg class="bare-icon-sm" fill="none" stroke="currentColor" viewBox="0 0 24 24"><circle cx="12" cy="12" r="3"/><path stroke-linecap="round" stroke-linejoin="round" d="M19.4 15a1.65 1.65 0 00.33 1.82l.06.06a2 2 0 11-2.83 2.83l-.06-.06a1.65 1.65 0 00-1.82-.33 1.65 1.65 0 00-1 1.51V21a2 2 0 11-4 0v-.09a1.65 1.65 0 00-1-1.51 1.65 1.65 0 00-1.82.33l-.06.06a2 2 0 11-2.83-2.83l.06-.06a1.65 1.65 0 00.33-1.82 1.65 1.65 0 00-1.51-1H3a2 2 0 110-4h.09a1.65 1.65 0 001.51-1 1.65 1.65 0 00-.33-1.82l-.06-.06a2 2 0 112.83-2.83l.06.06a1.65 1.65 0 001.82.33H9a1.65 1.65 0 001-1.51V3a2 2 0 114 0v.09a1.65 1.65 0 001 1.51 1.65 1.65 0 001.82-.33l.06-.06a2 2 0 112.83 2.83l-.06.06a1.65 1.65 0 00-.33 1.82V9c.26.604.852.997 1.51 1H21a2 2 0 110 4h-.09a1.65 1.65 0 00-1.51 1z"/></svg>',
        sparkle:  '<svg class="bare-icon-sm" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M12 3l1.7 5.3L19 10l-5.3 1.7L12 17l-1.7-5.3L5 10l5.3-1.7L12 3z"/></svg>',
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
        return VALID_PRESETS.includes(raw) ? raw : (LEGACY_PRESET_MAP[raw] || 'topo');
    };

    const fmtMMSS = (s) => `${String(Math.floor(Math.max(0, s) / 60)).padStart(2, '0')}:${String(Math.max(0, s) % 60).padStart(2, '0')}`;
    const clampMenuOpacity = (val) => {
        const num = Number(val);
        if (!Number.isFinite(num)) return DEFAULT_MENU_OPACITY;
        const alpha = num > 1 ? num / 100 : num;
        return Math.min(0.98, Math.max(0.45, alpha));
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
        const sheet = document.getElementById('bottomArchSheet');
        const rect = sheet?.getBoundingClientRect();
        const estimatedHeight = rect && rect.height > 120 ? rect.height : 320;
        const bottom = window.innerHeight - 18;
        return { left, width, bottom, top: Math.max(72, bottom - estimatedHeight), height: estimatedHeight };
    }

    function applyThemeMode(isDark, persist = true) {
        const mode = isDark ? 'dark' : 'light';
        document.documentElement.setAttribute('data-theme', mode);
        document.documentElement.classList.toggle('dark-theme', isDark);
        if (persist) {
            try { localStorage.setItem(ARCH_THEME_KEY, mode); } catch {}
        }
    }

    function readInitialTheme() {
        try {
            const saved = localStorage.getItem(ARCH_THEME_KEY);
            if (saved === 'dark') return 'dark';
            if (saved === 'light') return 'light';
        } catch {}
        return 'light';
    }

    const initialPreset = (() => {
        try {
            return normalizePreset(localStorage.getItem('bujo_theme_preset_v1') || 'topo');
        } catch {
            return 'topo';
        }
    })();

    function ensureBottomArchSheet(appRef) {
        if (document.getElementById('bottomArchSheet')) return;
        const sheet = document.createElement('section');
        sheet.id = 'bottomArchSheet';
        sheet.className = 'bottom-arch-sheet';
        sheet.dataset.sheetMode = 'index';
        sheet.innerHTML = `
            <svg class="arch-progress-svg" viewBox="0 0 412 82" preserveAspectRatio="none" aria-hidden="true">
                <defs>
                    <linearGradient id="archGlowGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stop-color="var(--focus, #6d28d9)" stop-opacity="0.34"/>
                        <stop offset="55%" stop-color="var(--focus, #6d28d9)" stop-opacity="0.11"/>
                        <stop offset="100%" stop-color="var(--focus, #6d28d9)" stop-opacity="0"/>
                    </linearGradient>
                    <clipPath id="archProgressClip">
                        <rect id="archProgressClipRect" x="0" y="0" width="412" height="82"/>
                    </clipPath>
                </defs>
                <path d="M 0 46 Q 206 -2 412 46" fill="none" stroke="rgba(109, 40, 217, 0.16)" stroke-width="4"/>
                <g clip-path="url(#archProgressClip)">
                    <path d="M 0 46 Q 206 -2 412 46 L 412 82 L 0 82 Z" fill="url(#archGlowGrad)"/>
                    <path d="M 0 46 Q 206 -2 412 46" fill="none" stroke="var(--focus, #6d28d9)" stroke-width="4.5" stroke-linecap="round"/>
                </g>
            </svg>
            <div id="archMiniTimer" class="arch-mini-timer" role="button" tabindex="0" aria-label="Expand active timer">
                <span id="miniTimerTitle" class="mini-timer-title">Focus Sprint</span>
                <span id="miniTimerTime" class="mini-timer-time">25:00</span>
            </div>
            <div id="archPeekToast" class="arch-peek-toast" role="status" aria-live="polite">
                <span id="peekMsg" class="peek-msg">Saved</span>
                <button id="peekUndoBtn" type="button" class="peek-undo-btn" hidden>Undo</button>
            </div>
            <div class="arch-sheet-pane is-index"><div id="archIndexBody"></div></div>
            <div class="arch-sheet-pane is-timer"><div id="archTimerBody"></div></div>
        `;
        document.body.appendChild(sheet);

        let peekTimer = null;
        sheet.querySelector('#peekUndoBtn')?.addEventListener('click', (e) => {
            e.stopPropagation();
            clearTimeout(peekTimer);
            sheet.classList.remove('is-peek');
            appRef.triggerDiUndo();
        });
        sheet.querySelector('#archMiniTimer')?.addEventListener('click', () => {
            if (!appRef.diTimer?.active) return;
            appRef.diOverlayMode = 'timer-card';
            appRef.menuMockupOpen = false;
            appRef.syncDynamicIsland(true);
        });

        appRef.showArchPeek = (msg, hasUndo = false, durationMs = UNDO_DURATION_MS) => {
            clearTimeout(peekTimer);
            const msgEl = sheet.querySelector('#peekMsg');
            const undoBtn = sheet.querySelector('#peekUndoBtn');
            if (msgEl) msgEl.textContent = msg;
            if (undoBtn) undoBtn.hidden = !hasUndo;
            sheet.classList.add('is-peek');
            peekTimer = setTimeout(() => sheet.classList.remove('is-peek'), durationMs);
        };

        appRef.togglePersistedTheme = () => {
            const nextDark = document.documentElement.getAttribute('data-theme') !== 'dark';
            appRef.setDiTheme(nextDark ? 'dark' : 'light');
        };
    }

    function getArchSheetEls() {
        const sheet = document.getElementById('bottomArchSheet');
        const nav = document.getElementById('archBarNav');
        const backdrop = document.getElementById('menu-backdrop');
        const mode = sheet?.dataset.sheetMode || 'index';
        const pane = mode === 'timer'
            ? (sheet?.querySelector('.arch-sheet-pane.is-timer') || sheet?.querySelector('.arch-sheet-pane.is-index'))
            : sheet?.querySelector('.arch-sheet-pane.is-index');
        return {
            sheet,
            nav,
            backdrop,
            pane: pane || null,
            miniTitle: sheet?.querySelector('#miniTimerTitle') || null,
            miniTime: sheet?.querySelector('#miniTimerTime') || null,
            clipRect: sheet?.querySelector('#archProgressClipRect') || null,
            peekMsg: sheet?.querySelector('#peekMsg') || null,
            peekUndoBtn: sheet?.querySelector('#peekUndoBtn') || null,
        };
    }

    Object.assign(app, {
        menuMockupOpen: false,
        diOverlayMode: 'none', // 'none' | 'menu' | 'timer-card'
        diTab: 'index',
        diIndexOpenGroup: 'Core Planning',
        diActiveToolSheet: '',
        diSettingsOpenGroup: '',
        diSurface: 'glass',
        diTheme: readInitialTheme(),
        diBentoActive: { index: null, focus: null },
        diAdjustOpenDir: null,
        diThemePreset: initialPreset,
        diCaptureMode: 'rapid',
        diRapidType: 'task',
        diDraft: '',
        diFlash: '',
        _diFlashTimer: null,
        _diMorphTimers: new Set(),
        _diFillRaf: null,
        _diFillMode: null,
        _diFillPct: 0,
        diTimer: {
            active: false,
            paused: false,
            done: false,
            sec: 1500,
            total: 1500,
            title: 'Focus Sprint',
            isRoutine: false,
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
        diVoice: {
            active: false,
            sessionRunning: false,
            state: 'listening',
            muted: false,
            userText: 'Listening for your note or task…',
            aiText: 'Tap Start Voice to begin, or tap the waveform to interrupt.',
            draftItems: [],
            draftInput: '',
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
            this._diMorphTimers.forEach((id) => clearTimeout(id));
            this._diMorphTimers.clear();
            document.querySelectorAll('.di-task-morph-shell, .dl-dock-morph').forEach((node) => {
                try { node.remove(); } catch {}
            });
        },

        applyMenuOpacity(value, persist = false) {
            const alpha = clampMenuOpacity(value);
            const pct = Math.round(alpha * 100);
            document.documentElement.style.setProperty('--menu-opacity', String(alpha));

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
            if (this.state) this.state.menuOpacity = DEFAULT_MENU_OPACITY;
            this.applyMenuOpacity(DEFAULT_MENU_OPACITY, true);
            this.showToast?.('Menu opacity reset to 78%');
        },

        stopDiFillRaf() {
            if (this._diFillRaf) {
                cancelAnimationFrame(this._diFillRaf);
                this._diFillRaf = null;
            }
        },

        setDiUndo({ label = 'Action completed', durationMs = UNDO_DURATION_MS, onUndo = null } = {}) {
            clearInterval(this.diUndo.handle);
            this.stopDiFillRaf();

            const dur = Math.max(800, Number(durationMs) || UNDO_DURATION_MS);
            this.diUndo = {
                active: true,
                label,
                durationMs: dur,
                expiresAt: Date.now() + dur,
                callback: typeof onUndo === 'function' ? onUndo : null,
                handle: setInterval(() => {
                    if (Date.now() >= this.diUndo.expiresAt) this.clearDiUndo();
                }, 120),
            };
            this._diFillMode = 'undo';
            this.syncDynamicIsland(false);
        },

        triggerDiUndo() {
            const cb = this.diUndo.callback;
            this.clearDiUndo();
            cb?.();
        },

        clearDiUndo() {
            clearInterval(this.diUndo.handle);
            this.stopDiFillRaf();
            if (this._diFillMode === 'undo') this._diFillMode = null;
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
            this._diFillMode = this.diFlash ? 'celebrate' : null;
            this.syncDynamicIsland(false);
            if (!this.diFlash) return;
            this._diFlashTimer = setTimeout(() => {
                this.diFlash = '';
                if (this._diFillMode === 'celebrate') this._diFillMode = null;
                this.syncDynamicIsland(false);
            }, durationMs);
        },

        mountDynamicIsland() {
            if (!document.getElementById('menu-backdrop')) {
                const bd = document.createElement('div');
                bd.id = 'menu-backdrop';
                bd.className = 'is-hidden';
                bd.onclick = () => app.dismissDiOverlay();
                document.body.appendChild(bd);
            }

            // Retire legacy floating island & dock wrappers
            document.getElementById('di-nav-wrapper')?.remove();
            document.getElementById('menu-mockup-trigger')?.remove();
            const legacyDock = document.getElementById('bottom-dock-wrapper');
            if (legacyDock) legacyDock.style.display = 'none';

            ensureBottomArchSheet(this);
            applyThemeMode(this.diTheme === 'dark', false);
            document.documentElement.dataset.themePreset = normalizePreset(this.diThemePreset || 'topo');

            const initialAlpha = typeof this.state?.menuOpacity === 'number'
                ? this.state.menuOpacity
                : DEFAULT_MENU_OPACITY;
            this.applyMenuOpacity(initialAlpha, false);

            this.bindDiVoiceHooks();
            this.syncDynamicIsland(false);
        },

        toggleMenuMockup(forceState) {
            const next = typeof forceState === 'boolean' ? forceState : this.diOverlayMode !== 'menu';
            this.diOverlayMode = next ? 'menu' : 'none';
            this.menuMockupOpen = next;
            this.syncDynamicIsland(true);
        },

        dismissDiOverlay() {
            this.clearDiMorph();
            this.diAdjustOpenDir = null;
            this.diActiveToolSheet = '';
            this.diSettingsOpenGroup = '';
            this.diOverlayMode = 'none';
            this.menuMockupOpen = false;
            this.syncDynamicIsland(false);
        },

        handleDiMenuBtn() {
            if (this.diOverlayMode === 'menu' && this.diTab === 'index') {
                this.dismissDiOverlay();
                return;
            }
            this.diTab = 'index';
            this.diOverlayMode = 'menu';
            this.menuMockupOpen = true;
            this.syncDynamicIsland(true);
        },

        openDiTab(tab) {
            const nextTab = tab || 'index';
            if (this.diOverlayMode === 'menu' && this.diTab === nextTab) {
                this.dismissDiOverlay();
                return;
            }
            this.diTab = nextTab;
            if (nextTab === 'tools') {
                this.diActiveToolSheet = '';
                this.diSettingsOpenGroup = '';
            }
            this.diOverlayMode = 'menu';
            this.menuMockupOpen = true;
            this.syncDynamicIsland(true);
        },

        openDiToolSheet(sheetName) {
            this.diActiveToolSheet = sheetName || '';
            if (!this.diActiveToolSheet) this.diSettingsOpenGroup = '';
            this.syncDynamicIsland(false);
        },

        toggleDiSettingsGroup(group) {
            this.diSettingsOpenGroup = this.diSettingsOpenGroup === group ? '' : group;
            document.querySelectorAll('#bottomArchSheet .di-settings-sheet .di-accordion-item').forEach((el) => {
                el.classList.toggle('is-open', el.dataset.group === this.diSettingsOpenGroup);
            });
        },

        toggleDiApiRow(rowId) {
            const row = document.getElementById(`di-api-row-${rowId}`);
            if (!row) return;
            const willOpen = !row.classList.contains('is-open');
            document.querySelectorAll('#bottomArchSheet .di-api-row').forEach((el) => el.classList.remove('is-open'));
            if (willOpen) row.classList.add('is-open');
        },

        saveDiApiKey(storageKey, inputId) {
            const input = document.getElementById(inputId);
            if (!input) return;
            const val = input.value.trim();
            if (val) localStorage.setItem(storageKey, val);
            else localStorage.removeItem(storageKey);
            const badge = input.closest('.di-api-row')?.querySelector('.di-api-status');
            if (badge) badge.textContent = val ? 'Saved' : 'Not set';
        },

        setDiSurface(mode) {
            this.diSurface = mode === 'frosted' ? 'frosted' : 'glass';
            this.syncDynamicIsland(false);
        },

        setDiTheme(mode) {
            const isDark = mode === 'dark';
            this.diTheme = isDark ? 'dark' : 'light';
            applyThemeMode(isDark, true);
            this.syncDynamicIsland(false);
        },

        setDiThemePreset(preset) {
            const next = normalizePreset(preset);
            this.diThemePreset = next;
            document.documentElement.dataset.themePreset = next;
            try { localStorage.setItem('bujo_theme_preset_v1', next); } catch {}
            if (window.BuJoTheme?.applyThemeSettings) {
                window.BuJoTheme.applyThemeSettings({ preset: next, dark: this.diTheme === 'dark' });
            }
            this.syncDynamicIsland(false);
        },

        toggleDiBentoCard(tabKey, pos) {
            const cur = this.diBentoActive[tabKey] || null;
            this.diBentoActive[tabKey] = cur === pos ? null : pos;
            this.syncDynamicIsland(false);
        },

        startDiTimer(secs, title, isRoutine = false, { deferCard = false } = {}) {
            clearInterval(this.diTimer.handle);
            this.diTimer = {
                active: true,
                paused: false,
                done: false,
                sec: Math.max(1, Number(secs) || 600),
                total: Math.max(1, Number(secs) || 600),
                title: title || 'Focus Sprint',
                isRoutine: Boolean(isRoutine),
                handle: null,
            };
            this.diOverlayMode = deferCard ? 'none' : 'timer-card';
            this.menuMockupOpen = false;
            this.runDiTimerLoop();
            this.syncDynamicIsland(!deferCard);
        },

        startTaskFocusTimer({ title = 'Focus Sprint', durationMin = 30, sourceRect = null, isRoutine = false } = {}) {
            const secs = Math.max(1, Number(durationMin) || 30) * 60;
            this.startDiTimer(secs, title, isRoutine, { deferCard: false });
            if (sourceRect) {
                const target = getTimerCardTargetRect();
                const shell = document.createElement('div');
                shell.className = 'di-task-morph-shell';
                shell.style.cssText = `left:${sourceRect.left}px;top:${sourceRect.top}px;width:${sourceRect.width}px;height:${sourceRect.height}px;`;
                shell.innerHTML = `<span class="di-task-morph-title">${escapeText(title)}</span>`;
                document.body.appendChild(shell);
                const anim = shell.animate([
                    { transform: 'translate3d(0,0,0) scale(1)', opacity: 0.9 },
                    { transform: `translate3d(${target.left - sourceRect.left}px,${target.top - sourceRect.top}px,0) scale(0.92)`, opacity: 0 },
                ], { duration: 280, easing: MORPH_EASE, fill: 'forwards' });
                const timer = this._scheduleMorphTimer(() => { anim.cancel(); shell.remove(); }, 340);
                anim.onfinish = () => { clearTimeout(timer); shell.remove(); };
            }
        },

        updateDiTimerDom() {
            const t = this.diTimer;
            const { clipRect, miniTitle, miniTime } = getArchSheetEls();
            const ratio = Math.max(0, Math.min(1, t.sec / Math.max(1, t.total)));
            clipRect?.setAttribute('width', String((412 * ratio).toFixed(2)));
            if (miniTitle) miniTitle.textContent = t.title;
            if (miniTime) miniTime.textContent = fmtMMSS(t.sec);

            const clockEl = document.getElementById('archFocusClockText');
            const ringEl = document.getElementById('archFocusRingProgress');
            if (clockEl) clockEl.textContent = fmtMMSS(t.sec);
            if (ringEl) ringEl.style.strokeDashoffset = String(326.73 * (1 - ratio));
        },

        runDiTimerLoop() {
            clearInterval(this.diTimer.handle);
            if (!this.diTimer.active || this.diTimer.paused || this.diTimer.done) return;
            this.diTimer.handle = setInterval(() => {
                if (this.diTimer.sec > 0) {
                    this.diTimer.sec--;
                    this.updateDiTimerDom();
                } else {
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
            this.syncDynamicIsland(false);
        },

        addDiTimerMinutes(mins) {
            if (!this.diTimer.active) return;
            this.diTimer.sec = Math.max(60, this.diTimer.sec + mins * 60);
            this.diTimer.total = Math.max(this.diTimer.total, this.diTimer.sec);
            this.diTimer.done = false;
            this.updateDiTimerDom();
        },

        stopDiTimer() {
            clearInterval(this.diTimer.handle);
            this.diTimer.active = false;
            this.diTimer.paused = false;
            this.diTimer.done = false;
            if (this.diOverlayMode === 'timer-card') this.diOverlayMode = 'none';
            this.syncDynamicIsland(false);
        },

        bindDiVoiceHooks() {
            this.syncDiVoiceFromSession = (patch = {}) => {
                Object.assign(this.diVoice, patch);
                this.syncDynamicIsland(false);
            };
        },

        renderDiPanelHtml() {
            if (this.diOverlayMode === 'timer-card' && this.diTimer.active) {
                const t = this.diTimer;
                const ratio = Math.max(0, Math.min(1, t.sec / Math.max(1, t.total)));
                return `
                    <div class="space-y-3">
                        <div class="flex items-center justify-between">
                            <div>
                                <div class="text-[10px] font-bold uppercase tracking-widest opacity-60">Focus Tunnel</div>
                                <div class="text-base font-extrabold">${escapeText(t.title)}</div>
                            </div>
                            <button type="button" onclick="app.dismissDiOverlay()" class="px-2.5 py-1 rounded-full bg-white/25 text-xs font-bold">⌄ Min</button>
                        </div>
                        <div class="flex justify-center py-1">
                            <div class="relative w-32 h-32 flex items-center justify-center">
                                <svg viewBox="0 0 120 120" class="w-full h-full -rotate-90">
                                    <circle cx="60" cy="60" r="52" fill="none" stroke="rgba(109,40,217,0.18)" stroke-width="8"/>
                                    <circle id="archFocusRingProgress" cx="60" cy="60" r="52" fill="none" stroke="var(--focus, #6d28d9)" stroke-width="8" stroke-linecap="round" stroke-dasharray="326.73" stroke-dashoffset="${(326.73 * (1 - ratio)).toFixed(2)}"/>
                                </svg>
                                <span id="archFocusClockText" class="absolute text-2xl font-extrabold tabular-nums">${fmtMMSS(t.sec)}</span>
                            </div>
                        </div>
                        <div class="grid grid-cols-2 gap-2">
                            <button type="button" onclick="app.addDiTimerMinutes(-1)" class="py-2 rounded-xl bg-white/20 text-xs font-bold">−1 min</button>
                            <button type="button" onclick="app.addDiTimerMinutes(5)" class="py-2 rounded-xl bg-white/20 text-xs font-bold">+5 min</button>
                        </div>
                        <div class="flex justify-end gap-2">
                            <button type="button" onclick="app.toggleDiTimerPause()" class="px-3.5 py-1.5 rounded-full bg-amber-400/30 text-xs font-bold">${t.paused ? 'Resume' : 'Pause'}</button>
                            <button type="button" onclick="app.stopDiTimer()" class="px-3.5 py-1.5 rounded-full bg-rose-500/30 text-xs font-bold">Stop</button>
                        </div>
                    </div>
                `;
            }

            if (this.diTab === 'focus') {
                return `
                    <div class="space-y-2.5">
                        <div class="text-sm font-extrabold">Focus Tunnel</div>
                        <div class="grid grid-cols-2 gap-2">
                            <button type="button" onclick="app.startDiTimer(600, 'Starter Sprint')" class="p-3 rounded-2xl bg-white/20 text-left text-xs font-bold">Starter · 10m</button>
                            <button type="button" onclick="app.startDiTimer(1500, 'Pomodoro')" class="p-3 rounded-2xl bg-white/20 text-left text-xs font-bold">Pomodoro · 25m</button>
                            <button type="button" onclick="app.startDiTimer(2700, 'Flow Block')" class="p-3 rounded-2xl bg-white/20 text-left text-xs font-bold">Flow · 45m</button>
                            <button type="button" onclick="app.startDiTimer(3600, 'Deep Work')" class="p-3 rounded-2xl bg-white/20 text-left text-xs font-bold">Deep · 60m</button>
                        </div>
                    </div>
                `;
            }

            if (this.diTab === 'capture') {
                return `
                    <div class="space-y-2.5">
                        <div class="flex items-center justify-between">
                            <span class="text-sm font-extrabold">${this.diCaptureMode === 'task' ? 'Add Task' : 'Rapid Log'}</span>
                            <div class="flex gap-1">
                                <button type="button" onclick="app.diCaptureMode='rapid';app.syncDynamicIsland(false);" class="px-2.5 py-1 rounded-full text-[11px] font-bold ${this.diCaptureMode === 'rapid' ? 'bg-slate-900 text-white' : 'bg-white/20'}">Rapid</button>
                                <button type="button" onclick="app.diCaptureMode='task';app.syncDynamicIsland(false);" class="px-2.5 py-1 rounded-full text-[11px] font-bold ${this.diCaptureMode === 'task' ? 'bg-slate-900 text-white' : 'bg-white/20'}">Task</button>
                            </div>
                        </div>
                        <div class="flex gap-2">
                            <input type="text" value="${escapeText(this.diDraft)}" oninput="app.diDraft=this.value" onkeydown="if(event.key==='Enter')app.submitDiCapture?.()" placeholder="Add to today…" class="flex-1 px-3 py-2 rounded-xl bg-white/25 text-xs outline-none"/>
                            <button type="button" onclick="app.submitDiCapture?.()" class="px-4 py-2 rounded-xl bg-slate-900 text-white text-xs font-bold">Save</button>
                        </div>
                    </div>
                `;
            }

            if (this.diTab === 'tools') {
                const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
                const opacityPct = Math.round(clampMenuOpacity(this.state?.menuOpacity ?? DEFAULT_MENU_OPACITY) * 100);
                return `
                    <div class="space-y-2">
                        <div class="text-sm font-extrabold">Quick Tools</div>
                        ${rowHtml(ICONS.sun, 'Day Briefing', 'Today', false, 'app.dismissDiOverlay();app.openDailyBriefingModal?.();')}
                        ${rowHtml(ICONS.moon, 'Evening Sweep', 'Triage', false, 'app.dismissDiOverlay();app.openEveningSweepModal?.();')}
                        ${rowHtml(ICONS.future, 'Calendar Sync', '.ics', false, 'app.dismissDiOverlay();app.openGoogleSyncModal?.();')}
                        <div class="pt-2 border-t border-white/15 space-y-2">
                            <div class="flex items-center justify-between text-xs font-bold">
                                <span>Dark Mode</span>
                                <button type="button" onclick="app.togglePersistedTheme()" class="px-3 py-1 rounded-full bg-white/25">${isDark ? 'Dark' : 'Light'}</button>
                            </div>
                            <div class="flex items-center justify-between gap-3 text-xs font-bold">
                                <span>Opacity (${opacityPct}%)</span>
                                <input type="range" min="45" max="98" value="${opacityPct}" oninput="app.applyMenuOpacity(this.value,true)" class="w-36"/>
                            </div>
                        </div>
                    </div>
                `;
            }

            if (this.diTab === 'voice') {
                const v = this.diVoice;
                return `
                    <div class="space-y-2.5">
                        <div class="flex items-center justify-between">
                            <span class="text-sm font-extrabold">Voice Copilot</span>
                            <button type="button" onclick="app.dismissDiOverlay()" class="px-2.5 py-1 rounded-full bg-white/20 text-[11px] font-bold">⌄ Min</button>
                        </div>
                        <p class="text-xs font-semibold">${escapeText(v.aiText)}</p>
                        <div class="flex gap-2">
                            <input type="text" value="${escapeText(v.draftInput)}" oninput="app.diVoice.draftInput=this.value" placeholder="Type or paste a ramble…" class="flex-1 px-3 py-1.5 rounded-xl bg-white/25 text-xs outline-none"/>
                            <button type="button" onclick="app.voiceCopilot?.start?.()" class="px-3 py-1.5 rounded-xl bg-emerald-600 text-white text-xs font-bold">Start</button>
                        </div>
                    </div>
                `;
            }

            const list = typeof SPREAD_REGISTRY === 'object' && SPREAD_REGISTRY ? Object.values(SPREAD_REGISTRY) : [];
            const dailyItem = list.find((item) => `${item.id || ''} ${item.label || ''}`.toLowerCase().includes('daily'));
            return `
                <div class="space-y-2.5">
                    <div class="text-sm font-extrabold">Index &amp; Spreads</div>
                    <div class="grid grid-cols-2 gap-2">
                        <button type="button" onclick="app.dismissDiOverlay();app.setView?.('${dailyItem?.id || 'daily'}');" class="p-3 rounded-2xl bg-sky-500/15 text-left">
                            <div class="flex items-center justify-between">${ICONS.daily}<span class="text-[10px] font-bold">Today</span></div>
                            <div class="text-xs font-bold mt-2">Daily Log</div>
                        </button>
                        <button type="button" onclick="app.openDiTab('focus')" class="p-3 rounded-2xl bg-violet-500/15 text-left">
                            <div class="flex items-center justify-between">${ICONS.focus}<span class="text-[10px] font-bold">Timer</span></div>
                            <div class="text-xs font-bold mt-2">Focus Tunnel</div>
                        </button>
                        <button type="button" onclick="app.openDiTab('tools')" class="p-3 rounded-2xl bg-emerald-500/15 text-left">
                            <div class="flex items-center justify-between">${ICONS.settings}<span class="text-[10px] font-bold">Prefs</span></div>
                            <div class="text-xs font-bold mt-2">Tools &amp; Theme</div>
                        </button>
                        <button type="button" onclick="app.openDiTab('voice')" class="p-3 rounded-2xl bg-amber-500/15 text-left">
                            <div class="flex items-center justify-between">${ICONS.timer}<span class="text-[10px] font-bold">Live</span></div>
                            <div class="text-xs font-bold mt-2">Voice Copilot</div>
                        </button>
                    </div>
                </div>
            `;
        },

        syncDynamicIsland(animate = false) {
            const { sheet, nav, backdrop, pane, peekMsg, peekUndoBtn } = getArchSheetEls();
            if (!sheet || !backdrop) return;

            const isMenuOpen = this.diOverlayMode === 'menu';
            const isTimerOpen = this.diOverlayMode === 'timer-card' && this.diTimer.active;
            const isOpen = isMenuOpen || isTimerOpen;
            const hasMiniTimer = Boolean(this.diTimer.active && !isOpen);
            const hasPeek = Boolean(!isOpen && (this.diUndo?.active || this.diFlash));

            sheet.dataset.sheetMode = isTimerOpen ? 'timer' : (this.diTab || 'index');
            sheet.classList.toggle('is-open', isOpen);
            sheet.classList.toggle('has-mini-timer', hasMiniTimer);
            sheet.classList.toggle('is-peek', hasPeek);
            nav?.classList.toggle('is-sheet-open', isOpen);
            backdrop.classList.toggle('is-hidden', !isOpen);

            nav?.querySelectorAll('[data-arch-tab]').forEach((btn) => {
                btn.classList.toggle('is-active', isMenuOpen && btn.dataset.archTab === this.diTab);
            });

            if (pane && isOpen) {
                pane.innerHTML = this.renderDiPanelHtml();
                if (animate) {
                    pane.classList.remove('is-animating');
                    void pane.offsetWidth;
                    pane.classList.add('is-animating');
                }
            }

            if (this.diTimer.active) this.updateDiTimerDom();

            if (peekMsg && peekUndoBtn) {
                if (this.diUndo?.active) {
                    peekMsg.textContent = this.diUndo.label;
                    peekUndoBtn.hidden = false;
                } else if (this.diFlash) {
                    peekMsg.textContent = this.diFlash;
                    peekUndoBtn.hidden = true;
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
