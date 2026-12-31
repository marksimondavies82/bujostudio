/* ==========================================================================
   Bottom Arch Sheet & Static 5-Icon Dock Controller
   Replaces js/menu-mockup.js
   ========================================================================== */
(() => {
    if (typeof window.app === 'undefined') return;
    const app = window.app;

    const THEME_KEY = 'bujo_studio_theme_v2';
    const UNDO_DURATION_MS = 4000;
    const FEATHER_PX = 24;

    // SVG paths: curved crescent (minimized) vs flat 56px top band (expanded/menu)
    const PATH_CRESCENT_BAR = 'M 0 0 L 412 0 L 412 46 A 214 46 0 0 0 0 46 Z';
    const PATH_CRESCENT_GLOW = 'M 0 46 A 214 46 0 0 1 412 46 L 412 112 L 0 112 Z';
    const PATH_FLAT_BAR = 'M 0 0 L 412 0 L 412 56 L 0 56 Z';
    const PATH_FLAT_GLOW = 'M 0 56 L 412 56 L 412 112 L 0 112 Z';

    const fmtMMSS = (s) => {
        const safe = Math.max(0, Math.floor(Number(s) || 0));
        return `${String(Math.floor(safe / 60)).padStart(2, '0')}:${String(safe % 60).padStart(2, '0')}`;
    };

    const escapeText = (v) => (typeof app.escapeHtml === 'function'
        ? app.escapeHtml(v)
        : String(v ?? '').replace(/[&<>"']/g, (c) => ({
            '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
        }[c])));

    const ICONS = {
        focus: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4.5"/><circle cx="12" cy="12" r="1.4" fill="currentColor" stroke="none"/></svg>',
        plus:  '<svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>',
        menu:  '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><rect x="4" y="4" width="6" height="6" rx="1.5"/><rect x="14" y="4" width="6" height="6" rx="1.5"/><rect x="4" y="14" width="6" height="6" rx="1.5"/><rect x="14" y="14" width="6" height="6" rx="1.5"/></svg>',
        tools: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l1.7 5.3L19 10l-5.3 1.7L12 17l-1.7-5.3L5 10l5.3-1.7L12 3z"/></svg>',
        voice: '<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3M9 21h6"/></svg>',
    };

    function getCurrentTheme() {
        return document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';
    }

    function applyTheme(mode) {
        const isDark = mode === 'dark';
        document.documentElement.setAttribute('data-theme', isDark ? 'dark' : 'light');
        document.documentElement.classList.toggle('dark-theme', isDark);
        try { localStorage.setItem(THEME_KEY, isDark ? 'dark' : 'light'); } catch {}
    }

    function ensureDom() {
        let backdrop = document.getElementById('menu-backdrop');
        if (!backdrop) {
            backdrop = document.createElement('div');
            backdrop.id = 'menu-backdrop';
            backdrop.className = 'is-hidden';
            backdrop.addEventListener('click', () => app.dismissDiOverlay());
            document.body.appendChild(backdrop);
        }

        let sheet = document.getElementById('bottomArchSheet');
        if (!sheet) {
            sheet = document.createElement('section');
            sheet.id = 'bottomArchSheet';
            sheet.className = 'bottom-arch-sheet';
            sheet.dataset.sheetMode = 'index';
            sheet.innerHTML = `
                <svg class="arch-progress-svg" viewBox="0 0 412 112" preserveAspectRatio="none" aria-hidden="true">
                    <defs>
                        <linearGradient id="archGlowGrad" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="0%" stop-color="var(--arch-focus, #6d28d9)" stop-opacity="0.46"/>
                            <stop offset="32%" stop-color="var(--arch-focus, #6d28d9)" stop-opacity="0.24"/>
                            <stop offset="68%" stop-color="var(--arch-focus, #6d28d9)" stop-opacity="0.08"/>
                            <stop offset="100%" stop-color="var(--arch-focus, #6d28d9)" stop-opacity="0"/>
                        </linearGradient>
                        <clipPath id="archProgressClip">
                            <rect id="archProgressClipRect" x="0" y="0" width="412" height="112"/>
                        </clipPath>
                        <linearGradient id="archGlowEdgeGrad" x1="0" y1="0" x2="412" y2="0" gradientUnits="userSpaceOnUse">
                            <stop id="archGlowMaskHold" offset="0" stop-color="#ffffff" stop-opacity="1"/>
                            <stop id="archGlowMaskMid" offset="0" stop-color="#ffffff" stop-opacity="0.55"/>
                            <stop id="archGlowMaskEnd" offset="0" stop-color="#ffffff" stop-opacity="0"/>
                        </linearGradient>
                        <mask id="archGlowFadeMask" maskUnits="userSpaceOnUse" x="0" y="0" width="412" height="112">
                            <rect x="0" y="0" width="412" height="112" fill="url(#archGlowEdgeGrad)"/>
                        </mask>
                    </defs>
                    <path id="archTrackPath" d="${PATH_CRESCENT_BAR}" fill="var(--arch-focus, #6d28d9)" fill-opacity="0.16"/>
                    <g class="arch-progress-glow-group" mask="url(#archGlowFadeMask)">
                        <path id="archGlowPath" d="${PATH_CRESCENT_GLOW}" fill="url(#archGlowGrad)"/>
                    </g>
                    <g class="arch-progress-bar-group" clip-path="url(#archProgressClip)">
                        <path id="archBarPath" d="${PATH_CRESCENT_BAR}" fill="var(--arch-focus, #6d28d9)"/>
                    </g>
                </svg>

                <div id="archMiniTimer" class="arch-mini-timer" role="button" tabindex="0" aria-label="Expand active timer">
                    <span id="miniTimerTitle" class="mini-timer-title">Focus Sprint</span>
                    <span id="miniTimerTime" class="mini-timer-time">25:00</span>
                    <button id="archDoneDismissBtn" type="button" class="arch-done-dismiss">Done</button>
                </div>

                <div id="archSheetPane" class="arch-sheet-pane"></div>
            `;
            document.body.appendChild(sheet);

            sheet.querySelector('#archDoneDismissBtn')?.addEventListener('click', (e) => {
                e.stopPropagation();
                app.stopDiTimer();
            });
            sheet.querySelector('#archMiniTimer')?.addEventListener('click', () => {
                if (!app.diTimer?.active) return;
                app.diOverlayMode = 'timer-card';
                app.syncDynamicIsland(true);
            });
        }

        let toast = document.getElementById('archStackedToast');
        if (!toast) {
            toast = document.createElement('div');
            toast.id = 'archStackedToast';
            toast.className = 'arch-stacked-toast';
            toast.setAttribute('role', 'status');
            toast.setAttribute('aria-live', 'polite');
            toast.innerHTML = `
                <span id="archStackedMsg" class="arch-stacked-msg">Saved</span>
                <button id="stackedUndoBtn" type="button" class="arch-undo-btn" hidden>
                    <svg class="arch-undo-ring" viewBox="0 0 16 16" aria-hidden="true">
                        <circle class="track" cx="8" cy="8" r="6"/>
                        <circle class="progress" cx="8" cy="8" r="6"/>
                    </svg>
                    <span>Undo</span>
                </button>
            `;
            document.body.appendChild(toast);
            toast.querySelector('#stackedUndoBtn')?.addEventListener('click', (e) => {
                e.stopPropagation();
                app.triggerDiUndo();
            });
        }

        let nav = document.getElementById('archBarNav');
        if (!nav) {
            nav = document.createElement('nav');
            nav.id = 'archBarNav';
            nav.className = 'arch-bar-nav';
            nav.setAttribute('aria-label', 'Bottom Navigation');
            nav.innerHTML = `
                <button type="button" data-arch-tab="focus" aria-label="Focus">${ICONS.focus}</button>
                <button type="button" data-arch-tab="capture" aria-label="Quick Add">${ICONS.plus}</button>
                <button type="button" data-arch-tab="index" class="is-center" aria-label="Menu & Index">${ICONS.menu}</button>
                <button type="button" data-arch-tab="tools" aria-label="Quick Tools">${ICONS.tools}</button>
                <button type="button" data-arch-tab="voice" aria-label="Voice">${ICONS.voice}</button>
            `;
            nav.querySelector('[data-arch-tab="focus"]').onclick = () => app.openDiTab('focus');
            nav.querySelector('[data-arch-tab="capture"]').onclick = () => app.openDiTab('capture');
            nav.querySelector('[data-arch-tab="index"]').onclick = () => app.handleDiMenuBtn();
            nav.querySelector('[data-arch-tab="tools"]').onclick = () => app.openDiTab('tools');
            nav.querySelector('[data-arch-tab="voice"]').onclick = () => app.openDiTab('voice');
            document.body.appendChild(nav);
        }

        return {
            backdrop,
            sheet,
            toast,
            nav,
            pane: sheet.querySelector('#archSheetPane'),
        };
    }

    Object.assign(app, {
        diOverlayMode: 'none',
        diTab: 'index',
        diCaptureMode: app.diCaptureMode || 'rapid',
        diRapidType: app.diRapidType || 'task',
        diDraft: app.diDraft || '',
        diFlash: '',
        diTimer: app.diTimer || {
            active: false, paused: false, done: false,
            sec: 1500, total: 1500, title: 'Focus Sprint', handle: null
        },
        diUndo: app.diUndo || {
            active: false, label: '', expiresAt: 0,
            durationMs: UNDO_DURATION_MS, callback: null, handle: null
        },
        diVoice: app.diVoice || { active: false, state: 'listening', aiText: 'Tap Start to begin.', draftInput: '' },

        mountDynamicIsland() {
            const saved = (() => { try { return localStorage.getItem(THEME_KEY); } catch { return null; } })();
            applyTheme(saved === 'dark' ? 'dark' : 'light');
            ensureDom();
            this.syncDynamicIsland(false);
        },

        toggleMenuMockup(force) {
            this.diOverlayMode = (typeof force === 'boolean' ? force : this.diOverlayMode !== 'menu') ? 'menu' : 'none';
            this.syncDynamicIsland(true);
        },

        dismissDiOverlay() {
            this.diOverlayMode = 'none';
            this.syncDynamicIsland(false);
        },

        handleDiMenuBtn() {
            const isClosing = this.diOverlayMode === 'menu' && this.diTab === 'index';
            this.diOverlayMode = isClosing ? 'none' : 'menu';
            this.diTab = 'index';
            this.syncDynamicIsland(true);
        },

        openDiTab(tab) {
            const next = tab || 'index';
            if (this.diOverlayMode === 'menu' && this.diTab === next) {
                return this.dismissDiOverlay();
            }
            this.diTab = next;
            this.diOverlayMode = 'menu';
            this.syncDynamicIsland(true);
        },

        setDiTheme(mode) {
            applyTheme(mode === 'dark' ? 'dark' : 'light');
            this.syncDynamicIsland(false);
        },

        setDiUndo({ label = 'Action completed', durationMs = UNDO_DURATION_MS, onUndo = null } = {}) {
            clearInterval(this.diUndo.handle);
            this.diUndo = {
                active: true,
                label,
                durationMs,
                expiresAt: Date.now() + durationMs,
                callback: typeof onUndo === 'function' ? onUndo : null,
                handle: setInterval(() => {
                    if (Date.now() >= this.diUndo.expiresAt) this.clearDiUndo();
                }, 120),
            };
            const { toast } = ensureDom();
            if (toast) {
                toast.style.setProperty('--undo-duration', `${durationMs}ms`);
                toast.classList.remove('is-active');
                void toast.offsetWidth;
            }
            this.syncDynamicIsland(false);
        },

        triggerDiUndo() {
            const cb = this.diUndo.callback;
            this.clearDiUndo();
            cb?.();
        },

        clearDiUndo() {
            clearInterval(this.diUndo.handle);
            this.diUndo = {
                active: false, label: '', expiresAt: 0,
                durationMs: UNDO_DURATION_MS, callback: null, handle: null
            };
            this.syncDynamicIsland(false);
        },

        setDiFlash(label, durationMs = UNDO_DURATION_MS) {
            clearTimeout(this._flashTimer);
            this.diFlash = label || '';
            this.syncDynamicIsland(false);
            if (!this.diFlash) return;
            this._flashTimer = setTimeout(() => {
                this.diFlash = '';
                this.syncDynamicIsland(false);
            }, durationMs);
        },

        startDiTimer(secs, title) {
            clearInterval(this.diTimer.handle);
            const total = Math.max(1, Number(secs) || 600);
            this.diTimer = {
                active: true,
                paused: false,
                done: false,
                sec: total,
                total,
                title: title || 'Focus Sprint',
                handle: null,
            };
            this.diOverlayMode = 'timer-card';
            this.runDiTimerLoop();
            this.syncDynamicIsland(true);
        },

        startTaskFocusTimer({ title = 'Focus Sprint', durationMin = 30 } = {}) {
            this.startDiTimer(Math.max(1, Number(durationMin) || 30) * 60, title);
        },

        runDiTimerLoop() {
            clearInterval(this.diTimer.handle);
            if (!this.diTimer.active || this.diTimer.paused || this.diTimer.done) return;
            this.diTimer.handle = setInterval(() => {
                if (this.diTimer.sec > 0) {
                    this.diTimer.sec--;
                    this.updateDiTimerDom();
                } else {
                    this.diTimer.sec = 0;
                    this.diTimer.done = true;
                    this.diTimer.paused = false;
                    clearInterval(this.diTimer.handle);
                    // Stay persistent in the extended dock until dismissed
                    this.diOverlayMode = 'none';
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
            this.diTimer.done = false;
            this.diTimer.sec = Math.max(60, this.diTimer.sec + mins * 60);
            this.diTimer.total = Math.max(this.diTimer.total, this.diTimer.sec);
            this.runDiTimerLoop();
            this.syncDynamicIsland(false);
        },

        stopDiTimer() {
            clearInterval(this.diTimer.handle);
            this.diTimer.active = false;
            this.diTimer.done = false;
            this.diOverlayMode = 'none';
            this.syncDynamicIsland(false);
        },

        updateDiTimerDom() {
            const sheet = document.getElementById('bottomArchSheet');
            if (!sheet) return;
            const t = this.diTimer;
            const isOpen = sheet.classList.contains('is-open');

            const trackPath = sheet.querySelector('#archTrackPath');
            const barPath = sheet.querySelector('#archBarPath');
            const glowPath = sheet.querySelector('#archGlowPath');
            const targetBar = isOpen ? PATH_FLAT_BAR : PATH_CRESCENT_BAR;
            const targetGlow = isOpen ? PATH_FLAT_GLOW : PATH_CRESCENT_GLOW;
            trackPath?.setAttribute('d', targetBar);
            barPath?.setAttribute('d', targetBar);
            glowPath?.setAttribute('d', targetGlow);

            const ratio = t.active
                ? (t.done ? 1 : Math.max(0, Math.min(1, t.sec / Math.max(1, t.total))))
                : 0;
            const x = 412 * ratio;

            const clipRect = sheet.querySelector('#archProgressClipRect');
            clipRect?.setAttribute('width', x.toFixed(2));
            clipRect?.setAttribute('height', '112');

            const holdOffset = Math.max(0, (x - FEATHER_PX) / 412);
            const midOffset = Math.max(holdOffset, (x - FEATHER_PX * 0.45) / 412);
            const endOffset = Math.max(midOffset, Math.min(1, (x + 6) / 412));
            sheet.querySelector('#archGlowMaskHold')?.setAttribute('offset', holdOffset.toFixed(4));
            sheet.querySelector('#archGlowMaskMid')?.setAttribute('offset', midOffset.toFixed(4));
            sheet.querySelector('#archGlowMaskEnd')?.setAttribute('offset', endOffset.toFixed(4));

            const titleEl = sheet.querySelector('#miniTimerTitle');
            const timeEl = sheet.querySelector('#miniTimerTime');
            if (titleEl) titleEl.textContent = t.done ? `${t.title} · Complete` : t.title;
            if (timeEl) timeEl.textContent = t.done ? '00:00' : fmtMMSS(t.sec);

            const expTime = sheet.querySelector('#expandedTimerTime');
            if (expTime) expTime.textContent = t.done ? '00:00' : fmtMMSS(t.sec);
        },

        renderPanelHtml() {
            if (this.diOverlayMode === 'timer-card' && this.diTimer.active) {
                const t = this.diTimer;
                return `
                    <div class="arch-timer-expanded">
                        <div class="arch-timer-expanded-title">${escapeText(t.done ? `${t.title} · Complete` : t.title)}</div>
                        <div id="expandedTimerTime" class="arch-timer-expanded-time">${t.done ? '00:00' : fmtMMSS(t.sec)}</div>
                        <div class="arch-pill-row">
                            <button type="button" class="arch-pill" onclick="app.addDiTimerMinutes(-1)">−1m</button>
                            <button type="button" class="arch-pill" onclick="app.addDiTimerMinutes(5)">+5m</button>
                            ${t.done
                                ? `<button type="button" class="arch-pill is-danger" onclick="app.stopDiTimer()">Done</button>`
                                : `<button type="button" class="arch-pill is-primary" onclick="app.toggleDiTimerPause()">${t.paused ? 'Resume' : 'Pause'}</button>
                                   <button type="button" class="arch-pill is-danger" onclick="app.stopDiTimer()">Stop</button>`}
                        </div>
                        <button type="button" class="arch-pill" style="margin-top:4px;" onclick="app.dismissDiOverlay()">Minimize</button>
                    </div>
                `;
            }

            if (this.diTab === 'capture') {
                return `
                    <div class="arch-section-title">Quick Add</div>
                    <div style="display:flex;gap:8px;align-items:center;">
                        <input id="archCaptureInput" type="text" class="arch-input" value="${escapeText(this.diDraft)}"
                               oninput="app.diDraft=this.value"
                               onkeydown="if(event.key==='Enter')app.submitDiCapture?.()"
                               placeholder="Add to today…"/>
                        <button type="button" class="arch-pill is-primary" onclick="app.submitDiCapture?.()">Save</button>
                    </div>
                `;
            }

            if (this.diTab === 'focus') {
                return `
                    <div class="arch-section-title">Focus Tunnel</div>
                    <div class="arch-bento-grid">
                        <button type="button" class="arch-card-btn" onclick="app.startDiTimer(600,'Starter Sprint')">10 min<span class="sub">Starter sprint</span></button>
                        <button type="button" class="arch-card-btn" onclick="app.startDiTimer(1500,'Pomodoro')">25 min<span class="sub">Classic block</span></button>
                        <button type="button" class="arch-card-btn" onclick="app.startDiTimer(2700,'Deep Work')">45 min<span class="sub">Deep session</span></button>
                        <button type="button" class="arch-card-btn" onclick="app.startDiTimer(3,'Test Sprint')">3 sec<span class="sub">Test completion</span></button>
                    </div>
                `;
            }

            if (this.diTab === 'tools') {
                const isDark = getCurrentTheme() === 'dark';
                return `
                    <div class="arch-section-title">Quick Tools & Settings</div>
                    <div style="display:flex;flex-direction:column;gap:8px;">
                        <button type="button" class="arch-row-btn" onclick="app.dismissDiOverlay();app.openDailyBriefingModal?.();">Day Briefing<span>→</span></button>
                        <button type="button" class="arch-row-btn" onclick="app.dismissDiOverlay();app.openEveningSweepModal?.();">Evening Sweep<span>→</span></button>
                        <button type="button" class="arch-row-btn" onclick="app.dismissDiOverlay();app.openGoogleSyncModal?.();">Google Sync<span>→</span></button>
                        <div class="arch-row-btn" style="cursor:default;">
                            <span>Theme</span>
                            <div style="display:flex;gap:6px;">
                                <button type="button" class="arch-pill ${!isDark ? 'is-active' : ''}" onclick="app.setDiTheme('light')">Light</button>
                                <button type="button" class="arch-pill ${isDark ? 'is-active' : ''}" onclick="app.setDiTheme('dark')">Dark</button>
                            </div>
                        </div>
                    </div>
                `;
            }

            if (this.diTab === 'voice') {
                return `
                    <div class="arch-section-title">Voice Copilot</div>
                    <p style="font-size:12px;color:var(--arch-muted);margin:0 0 12px;">${escapeText(this.diVoice?.aiText || 'Tap Start to begin.')}</p>
                    <button type="button" class="arch-pill is-primary" onclick="app.voiceCopilot?.start?.()">Start Voice</button>
                `;
            }

            const list = typeof SPREAD_REGISTRY === 'object' && SPREAD_REGISTRY ? Object.values(SPREAD_REGISTRY) : [];
            const daily = list.find((x) => `${x.id || ''} ${x.label || ''}`.toLowerCase().includes('daily'));
            return `
                <div class="arch-section-title">Index</div>
                <div class="arch-bento-grid">
                    <button type="button" class="arch-card-btn" onclick="app.dismissDiOverlay();app.setView?.('${daily?.id || 'daily'}');">Daily Log<span class="sub">Today's spread</span></button>
                    <button type="button" class="arch-card-btn" onclick="app.openDiTab('focus')">Focus Tunnel<span class="sub">Start a sprint</span></button>
                    <button type="button" class="arch-card-btn" onclick="app.openDiTab('tools')">Quick Tools<span class="sub">Briefing & theme</span></button>
                    <button type="button" class="arch-card-btn" onclick="app.openDiTab('voice')">Voice Copilot<span class="sub">Hands-free capture</span></button>
                </div>
            `;
        },

        syncDynamicIsland(animate = false) {
            const { backdrop, sheet, toast, nav, pane } = ensureDom();
            const isMenuOpen = this.diOverlayMode === 'menu';
            const isTimerOpen = this.diOverlayMode === 'timer-card' && this.diTimer.active;
            const isOpen = isMenuOpen || isTimerOpen;
            const hasMini = Boolean(this.diTimer.active && !isOpen);
            const hasToast = Boolean(!isOpen && (this.diUndo?.active || this.diFlash));

            sheet.dataset.sheetMode = isTimerOpen ? 'timer' : this.diTab;
            sheet.classList.toggle('is-open', isOpen);
            sheet.classList.toggle('has-mini-timer', hasMini);
            sheet.classList.toggle('has-active-timer', Boolean(this.diTimer.active));
            sheet.classList.toggle('is-timer-done', Boolean(this.diTimer.active && this.diTimer.done));
            sheet.classList.toggle('has-stacked-toast', hasToast && hasMini);
            backdrop.classList.toggle('is-hidden', !isOpen);

            nav.querySelectorAll('[data-arch-tab]').forEach((btn) => {
                btn.classList.toggle('is-active', isMenuOpen && btn.dataset.archTab === this.diTab);
            });

            if (isOpen && pane) {
                pane.innerHTML = this.renderPanelHtml();
                if (animate) {
                    pane.classList.remove('is-animating');
                    void pane.offsetWidth;
                    pane.classList.add('is-animating');
                }
            }

            if (toast) {
                const msgEl = toast.querySelector('#archStackedMsg');
                const undoBtn = toast.querySelector('#stackedUndoBtn');
                if (this.diUndo?.active) {
                    if (msgEl) msgEl.textContent = this.diUndo.label;
                    if (undoBtn) undoBtn.hidden = false;
                } else if (this.diFlash) {
                    if (msgEl) msgEl.textContent = this.diFlash;
                    if (undoBtn) undoBtn.hidden = true;
                }
                toast.classList.toggle('is-active', hasToast);
            }

            this.updateDiTimerDom();
        },
    });

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', () => app.mountDynamicIsland(), { once: true });
    } else {
        app.mountDynamicIsland();
    }
})();
