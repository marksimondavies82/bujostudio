import { hub } from '../core/hub.js';
import { THEME_PRESETS, readThemeSettings, applyThemeSettings, setDarkMode } from '../core/themes.js';
import { SPREAD_META } from '../core/router.js';

const UNDO_DURATION_MS = 4000;
const FEATHER_PX = 24;

const PATH_CRESCENT_BAR = 'M 0 0 L 412 0 L 412 46 A 214 46 0 0 0 0 46 Z';
const PATH_CRESCENT_GLOW = 'M 0 46 A 214 46 0 0 1 412 46 L 412 112 L 0 112 Z';
const PATH_FLAT_BAR = 'M 0 0 L 412 0 L 412 56 L 0 56 Z';
const PATH_FLAT_GLOW = 'M 0 56 L 412 56 L 412 112 L 0 112 Z';

const ICONS = {
    focus: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4.5"/><circle cx="12" cy="12" r="1.4" fill="currentColor" stroke="none"/></svg>',
    plus:  '<svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>',
    menu:  '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><rect x="4" y="4" width="6" height="6" rx="1.5"/><rect x="14" y="4" width="6" height="6" rx="1.5"/><rect x="4" y="14" width="6" height="6" rx="1.5"/><rect x="14" y="14" width="6" height="6" rx="1.5"/></svg>',
    tools: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l1.7 5.3L19 10l-5.3 1.7L12 17l-1.7-5.3L5 10l5.3-1.7L12 3z"/></svg>',
    voice: '<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3M9 21h6"/></svg>',
};

const fmtMMSS = (s) => {
    const safe = Math.max(0, Math.floor(Number(s) || 0));
    return `${String(Math.floor(safe / 60)).padStart(2, '0')}:${String(safe % 60).padStart(2, '0')}`;
};

const escapeText = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
}[c]));

export function mountBottomArchShell() {
    const state = {
        overlayMode: 'none', // 'none' | 'menu' | 'timer-card'
        tab: 'index',
        draft: '',
        flash: '',
        flashTimer: null,
        timer: { active: false, paused: false, done: false, sec: 1500, total: 1500, title: 'Focus Sprint', handle: null },
        undo: { active: false, label: '', expiresAt: 0, durationMs: UNDO_DURATION_MS, callback: null, handle: null },
    };

    const backdrop = document.createElement('div');
    backdrop.id = 'menu-backdrop';
    backdrop.className = 'is-hidden';

    const sheet = document.createElement('section');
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

    const toast = document.createElement('div');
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

    const nav = document.createElement('nav');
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

    document.body.append(backdrop, sheet, toast, nav);
    const pane = sheet.querySelector('#archSheetPane');

    function dismiss() {
        state.overlayMode = 'none';
        sync(false);
    }

    function openTab(tab = 'index') {
        if (state.overlayMode === 'menu' && state.tab === tab) return dismiss();
        state.tab = tab;
        state.overlayMode = 'menu';
        sync(true);
    }

    function clearUndo() {
        clearInterval(state.undo.handle);
        state.undo = { active: false, label: '', expiresAt: 0, durationMs: UNDO_DURATION_MS, callback: null, handle: null };
        sync(false);
    }

    function showUndo({ label = 'Action completed', durationMs = UNDO_DURATION_MS, onUndo = null } = {}) {
        clearInterval(state.undo.handle);
        state.undo = {
            active: true,
            label,
            durationMs,
            expiresAt: Date.now() + durationMs,
            callback: typeof onUndo === 'function' ? onUndo : null,
            handle: setInterval(() => {
                if (Date.now() >= state.undo.expiresAt) clearUndo();
            }, 120),
        };
        toast.style.setProperty('--undo-duration', `${durationMs}ms`);
        toast.classList.remove('is-active');
        void toast.offsetWidth;
        sync(false);
    }

    function showFlash(label, durationMs = UNDO_DURATION_MS) {
        clearTimeout(state.flashTimer);
        state.flash = label || '';
        sync(false);
        if (!state.flash) return;
        state.flashTimer = setTimeout(() => {
            state.flash = '';
            sync(false);
        }, durationMs);
    }

    function runTimerLoop() {
        clearInterval(state.timer.handle);
        if (!state.timer.active || state.timer.paused || state.timer.done) return;
        state.timer.handle = setInterval(() => {
            if (state.timer.sec > 0) {
                state.timer.sec--;
                updateTimerDom();
            } else {
                state.timer.sec = 0;
                state.timer.done = true;
                state.timer.paused = false;
                clearInterval(state.timer.handle);
                state.overlayMode = 'none';
                sync(false);
            }
        }, 1000);
    }

    function startTimer(secs, title = 'Focus Sprint') {
        clearInterval(state.timer.handle);
        const total = Math.max(1, Number(secs) || 600);
        state.timer = { active: true, paused: false, done: false, sec: total, total, title, handle: null };
        state.overlayMode = 'timer-card';
        runTimerLoop();
        sync(true);
    }

    function stopTimer() {
        clearInterval(state.timer.handle);
        state.timer.active = false;
        state.timer.done = false;
        state.overlayMode = 'none';
        sync(false);
    }

    function updateTimerDom() {
        const t = state.timer;
        const isOpen = sheet.classList.contains('is-open');
        const targetBar = isOpen ? PATH_FLAT_BAR : PATH_CRESCENT_BAR;
        const targetGlow = isOpen ? PATH_FLAT_GLOW : PATH_CRESCENT_GLOW;
        sheet.querySelector('#archTrackPath')?.setAttribute('d', targetBar);
        sheet.querySelector('#archBarPath')?.setAttribute('d', targetBar);
        sheet.querySelector('#archGlowPath')?.setAttribute('d', targetGlow);

        const ratio = t.active ? (t.done ? 1 : Math.max(0, Math.min(1, t.sec / Math.max(1, t.total)))) : 0;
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
    }

    function renderPane() {
        if (state.overlayMode === 'timer-card' && state.timer.active) {
            const t = state.timer;
            pane.innerHTML = `
                <div class="arch-timer-expanded">
                    <div class="arch-timer-expanded-title">${escapeText(t.done ? `${t.title} · Complete` : t.title)}</div>
                    <div id="expandedTimerTime" class="arch-timer-expanded-time">${t.done ? '00:00' : fmtMMSS(t.sec)}</div>
                    <div class="arch-pill-row">
                        <button type="button" class="arch-pill" data-act="timer-add" data-mins="-1">−1m</button>
                        <button type="button" class="arch-pill" data-act="timer-add" data-mins="5">+5m</button>
                        ${t.done
                            ? '<button type="button" class="arch-pill is-danger" data-act="timer-stop">Done</button>'
                            : `<button type="button" class="arch-pill is-primary" data-act="timer-toggle">${t.paused ? 'Resume' : 'Pause'}</button>
                               <button type="button" class="arch-pill is-danger" data-act="timer-stop">Stop</button>`}
                    </div>
                    <button type="button" class="arch-pill" style="margin-top:4px;" data-act="dismiss">Minimize</button>
                </div>
            `;
            return;
        }

        if (state.tab === 'capture') {
            pane.innerHTML = `
                <div class="arch-section-title">Quick Add</div>
                <div style="display:flex;gap:8px;align-items:center;">
                    <input id="archCaptureInput" type="text" class="arch-input" value="${escapeText(state.draft)}" placeholder="Add to today…"/>
                    <button type="button" class="arch-pill is-primary" data-act="capture-save">Save</button>
                </div>
            `;
            const inp = pane.querySelector('#archCaptureInput');
            inp?.addEventListener('input', (e) => { state.draft = e.target.value; });
            inp?.addEventListener('keydown', (e) => { if (e.key === 'Enter') saveCapture(); });
            return;
        }

        if (state.tab === 'focus') {
            pane.innerHTML = `
                <div class="arch-section-title">Focus Tunnel</div>
                <div class="arch-bento-grid">
                    <button type="button" class="arch-card-btn" data-act="timer-start" data-sec="600" data-title="Starter Sprint">10 min<span class="sub">Starter sprint</span></button>
                    <button type="button" class="arch-card-btn" data-act="timer-start" data-sec="1500" data-title="Pomodoro">25 min<span class="sub">Classic block</span></button>
                    <button type="button" class="arch-card-btn" data-act="timer-start" data-sec="2700" data-title="Deep Work">45 min<span class="sub">Deep session</span></button>
                    <button type="button" class="arch-card-btn" data-act="timer-start" data-sec="3" data-title="Test Sprint">3 sec<span class="sub">Test completion</span></button>
                </div>
            `;
            return;
        }

        if (state.tab === 'tools') {
            const { preset, dark } = readThemeSettings();
            pane.innerHTML = `
                <div class="arch-section-title">Appearance & Themes</div>
                <div style="display:flex;flex-direction:column;gap:8px;">
                    <div class="arch-row-btn" style="cursor:default;">
                        <span>Mode</span>
                        <div style="display:flex;gap:6px;">
                            <button type="button" class="arch-pill ${!dark ? 'is-active' : ''}" data-act="mode" data-mode="light">Light</button>
                            <button type="button" class="arch-pill ${dark ? 'is-active' : ''}" data-act="mode" data-mode="dark">Dark</button>
                        </div>
                    </div>
                    <div class="arch-bento-grid">
                        ${THEME_PRESETS.map((p) => `
                            <button type="button" class="arch-card-btn" data-act="preset" data-preset="${p.id}" style="${preset === p.id ? 'border-color:var(--arch-focus);' : ''}">
                                <span style="display:inline-flex;align-items:center;gap:6px;">
                                    <span style="width:10px;height:10px;border-radius:999px;background:linear-gradient(135deg,${p.swatch},${p.accent});border:1px solid rgba(0,0,0,0.2);"></span>
                                    ${escapeText(p.label)}
                                </span>
                            </button>
                        `).join('')}
                    </div>
                </div>
            `;
            return;
        }

        if (state.tab === 'voice') {
            pane.innerHTML = `
                <div class="arch-section-title">Voice Copilot</div>
                <p style="font-size:12px;color:var(--arch-muted);margin:0 0 12px;">Voice module will connect here once migrated.</p>
                <button type="button" class="arch-pill is-primary" data-act="dismiss">Close</button>
            `;
            return;
        }

        // Default: Index from SPREAD_META
        const activeView = hub.ports.nav.current();
        pane.innerHTML = `
            <div class="arch-section-title">Index</div>
            <div class="arch-bento-grid">
                ${SPREAD_META.map((sp) => `
                    <button type="button" class="arch-card-btn" data-act="go" data-view="${sp.id}" style="${sp.id === activeView ? 'border-color:var(--arch-focus);' : ''}">
                        ${escapeText(sp.label)}
                        <span class="sub">${escapeText(sp.group)}</span>
                    </button>
                `).join('')}
            </div>
        `;
    }

    function saveCapture() {
        const text = state.draft.trim();
        if (!text) return;
        hub.emit('capture:submit', { text, type: 'task' });
        state.draft = '';
        dismiss();
        showFlash(`Captured: ${text}`);
    }

    function sync(animate = false) {
        const isMenuOpen = state.overlayMode === 'menu';
        const isTimerOpen = state.overlayMode === 'timer-card' && state.timer.active;
        const isOpen = isMenuOpen || isTimerOpen;
        const hasMini = Boolean(state.timer.active && !isOpen);
        const hasToast = Boolean(!isOpen && (state.undo.active || state.flash));

        sheet.dataset.sheetMode = isTimerOpen ? 'timer' : state.tab;
        sheet.classList.toggle('is-open', isOpen);
        sheet.classList.toggle('has-mini-timer', hasMini);
        sheet.classList.toggle('has-active-timer', Boolean(state.timer.active));
        sheet.classList.toggle('is-timer-done', Boolean(state.timer.active && state.timer.done));
        sheet.classList.toggle('has-stacked-toast', hasToast && hasMini);
        backdrop.classList.toggle('is-hidden', !isOpen);

        nav.querySelectorAll('[data-arch-tab]').forEach((btn) => {
            btn.classList.toggle('is-active', isMenuOpen && btn.dataset.archTab === state.tab);
        });

        if (isOpen) {
            renderPane();
            if (animate) {
                pane.classList.remove('is-animating');
                void pane.offsetWidth;
                pane.classList.add('is-animating');
            }
        }

        const msgEl = toast.querySelector('#archStackedMsg');
        const undoBtn = toast.querySelector('#stackedUndoBtn');
        if (state.undo.active) {
            if (msgEl) msgEl.textContent = state.undo.label;
            if (undoBtn) undoBtn.hidden = false;
        } else if (state.flash) {
            if (msgEl) msgEl.textContent = state.flash;
            if (undoBtn) undoBtn.hidden = true;
        }
        toast.classList.toggle('is-active', hasToast);
        updateTimerDom();
    }

    // Event bindings
    backdrop.addEventListener('click', dismiss);
    nav.querySelector('[data-arch-tab="focus"]').onclick = () => openTab('focus');
    nav.querySelector('[data-arch-tab="capture"]').onclick = () => openTab('capture');
    nav.querySelector('[data-arch-tab="index"]').onclick = () => openTab('index');
    nav.querySelector('[data-arch-tab="tools"]').onclick = () => openTab('tools');
    nav.querySelector('[data-arch-tab="voice"]').onclick = () => openTab('voice');

    sheet.querySelector('#archDoneDismissBtn')?.addEventListener('click', (e) => {
        e.stopPropagation();
        stopTimer();
    });
    sheet.querySelector('#archMiniTimer')?.addEventListener('click', () => {
        if (!state.timer.active) return;
        state.overlayMode = 'timer-card';
        sync(true);
    });
    toast.querySelector('#stackedUndoBtn')?.addEventListener('click', (e) => {
        e.stopPropagation();
        const cb = state.undo.callback;
        clearUndo();
        cb?.();
    });

    pane.addEventListener('click', (e) => {
        const btn = e.target.closest('[data-act]');
        if (!btn) return;
        const act = btn.dataset.act;
        if (act === 'go') {
            dismiss();
            hub.ports.nav.go(btn.dataset.view);
        } else if (act === 'timer-start') {
            startTimer(Number(btn.dataset.sec), btn.dataset.title);
        } else if (act === 'timer-toggle') {
            if (state.timer.active && !state.timer.done) {
                state.timer.paused = !state.timer.paused;
                runTimerLoop();
                sync(false);
            }
        } else if (act === 'timer-add') {
            state.timer.done = false;
            state.timer.sec = Math.max(60, state.timer.sec + Number(btn.dataset.mins) * 60);
            state.timer.total = Math.max(state.timer.total, state.timer.sec);
            runTimerLoop();
            sync(false);
        } else if (act === 'timer-stop') {
            stopTimer();
        } else if (act === 'capture-save') {
            saveCapture();
        } else if (act === 'mode') {
            setDarkMode(btn.dataset.mode === 'dark');
            sync(false);
        } else if (act === 'preset') {
            const { dark } = readThemeSettings();
            applyThemeSettings({ preset: btn.dataset.preset, dark: btn.dataset.preset === 'dusk' ? true : dark });
            sync(false);
        } else if (act === 'dismiss') {
            dismiss();
        }
    });

    // Register shell capabilities on the Call Hub
    hub.register('toast', { show: showFlash, undo: showUndo, clearUndo });
    hub.register('timer', { start: startTimer, stop: stopTimer });
    hub.register('shell', { openTab, dismiss });

    sync(false);

    return () => {
        clearInterval(state.timer.handle);
        clearInterval(state.undo.handle);
        clearTimeout(state.flashTimer);
        backdrop.remove();
        sheet.remove();
        toast.remove();
        nav.remove();
    };
}
