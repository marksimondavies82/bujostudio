import { hub } from '../core/hub.js';
import { THEME_PRESETS, readThemeSettings, applyThemeSettings, setDarkMode } from '../core/themes.js';
import { SPREAD_META } from '../core/router.js';

const UNDO_DURATION_MS = 4000;
const FEATHER_PX = 24;

// SVG paths: curved crescent (at rest & Stage 1) vs flat top band (Stage 2)
const PATH_CRESCENT_BAR = 'M 0 0 L 412 0 L 412 46 A 214 46 0 0 0 0 46 Z';
const PATH_CRESCENT_GLOW = 'M 0 46 A 214 46 0 0 1 412 46 L 412 112 L 0 112 Z';
const PATH_FLAT_BAR = 'M 0 0 L 412 0 L 412 12 L 0 12 Z';
const PATH_FLAT_GLOW = 'M 0 12 L 412 12 L 412 112 L 0 112 Z';
const PATH_STAGE1_BAR = 'M 0 0 L 412 0 L 412 62 A 214 62 0 0 0 0 62 Z';
const PATH_STAGE1_GLOW = 'M 0 62 A 214 62 0 0 1 412 62 L 412 112 L 0 112 Z';

const ICONS = {
    focus: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4.5"/><circle cx="12" cy="12" r="1.4" fill="currentColor" stroke="none"/></svg>',
    plus:  '<svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>',
    menu:  '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><rect x="4" y="4" width="6" height="6" rx="1.5"/><rect x="14" y="4" width="6" height="6" rx="1.5"/><rect x="4" y="14" width="6" height="6" rx="1.5"/><rect x="14" y="14" width="6" height="6" rx="1.5"/></svg>',
    tools: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l1.7 5.3L19 10l-5.3 1.7L12 17l-1.7-5.3L5 10l5.3-1.7L12 3z"/></svg>',
    voice: '<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3M9 21h6"/></svg>',
    lockClosed: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/></svg>',
    lockOpen: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 7.6-1.7"/></svg>',
};

const ORB_COLORS = ['#0284c7', '#6d28d9', '#0d9488', '#d97706'];

const fmtMMSS = (s) => {
    const safe = Math.max(0, Math.floor(Number(s) || 0));
    return `${String(Math.floor(safe / 60)).padStart(2, '0')}:${String(safe % 60).padStart(2, '0')}`;
};

const escapeText = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
}[c]));

function buildOrbMenus() {
    const findSpread = (needle, fallback) => {
        const hit = SPREAD_META.find((s) => `${s.id} ${s.label}`.toLowerCase().includes(needle));
        return hit ? hit.id : fallback;
    };

    const index = [
        {
            key: 'daily',
            label: 'Daily view',
            color: ORB_COLORS[0],
            icon: '<svg viewBox="0 0 24 24"><rect x="3" y="4" width="18" height="17" rx="3"/><path d="M8 2v4M16 2v4M3 10h18"/></svg>',
            items: [
                { title: 'Today', sub: 'Tasks, time blocks, and routines', view: findSpread('daily', 'daily') },
                { title: 'Timeline overview', sub: 'Full-day hourly schedule', view: findSpread('daily', 'daily') },
                { title: 'Evening review', sub: 'Wrap up and migrate open items', view: findSpread('daily', 'daily') },
            ],
        },
        {
            key: 'planning',
            label: 'Planning',
            color: ORB_COLORS[1],
            icon: '<svg viewBox="0 0 24 24"><path d="M4 6h16M4 12h10M4 18h14"/><circle cx="19" cy="12" r="2"/></svg>',
            items: [
                { title: 'Future Log', sub: 'Upcoming months and key dates', view: findSpread('future', 'future') },
                { title: 'Projects', sub: 'Active multi-step goals', view: findSpread('project', 'projects') },
                { title: 'Inbox & Triage', sub: 'Sort captured tasks and ideas', view: findSpread('inbox', 'inbox') },
            ],
        },
        {
            key: 'collections',
            label: 'Collections',
            color: ORB_COLORS[2],
            icon: '<svg viewBox="0 0 24 24"><path d="M3 7a2 2 0 0 1 2-2h5l2 2h7a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/></svg>',
            items: [
                { title: 'Lists', sub: 'Reusable checklists and references', view: findSpread('list', 'collections') },
                { title: 'Notes', sub: 'Pinned spreads and quick notes', view: findSpread('note', 'collections') },
                { title: 'Archive', sub: 'Completed collections and logs', view: findSpread('archive', 'collections') },
            ],
        },
        {
            key: 'habits',
            label: 'Habit & Mood',
            color: ORB_COLORS[3],
            icon: '<svg viewBox="0 0 24 24"><path d="M12 21s-7-4.5-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 11c0 5.5-7 10-7 10z"/></svg>',
            items: [
                { title: 'Habit Tracker', sub: 'Daily streaks and monthly grid', view: findSpread('habit', 'habits') },
                { title: 'Mood Log', sub: 'Quick check-ins and patterns', view: findSpread('mood', 'mood') },
                { title: 'Reflections', sub: 'Weekly energy and notes', view: findSpread('reflect', 'habits') },
            ],
        },
    ];

    const focus = [
        { key: 't1', label: 'Timer 1', color: ORB_COLORS[0], secs: 600,  icon: '<svg viewBox="0 0 24 24"><circle cx="12" cy="13" r="7"/><path d="M10 3h4M12 6V3M12 10v3l2 2"/></svg>', items: [{ title: 'Start 10 min', sub: 'Quick starter sprint', action: 'timer-start' }] },
        { key: 't2', label: 'Timer 2', color: ORB_COLORS[1], secs: 1500, icon: '<svg viewBox="0 0 24 24"><circle cx="12" cy="13" r="7"/><path d="M10 3h4M12 6V3M12 10v3l2 2"/></svg>', items: [{ title: 'Start 25 min', sub: 'Classic focus block', action: 'timer-start' }] },
        { key: 't3', label: 'Timer 3', color: ORB_COLORS[2], secs: 2700, icon: '<svg viewBox="0 0 24 24"><circle cx="12" cy="13" r="7"/><path d="M10 3h4M12 6V3M12 10v3l2 2"/></svg>', items: [{ title: 'Start 45 min', sub: 'Deep work session', action: 'timer-start' }] },
        { key: 't4', label: 'Timer 4', color: ORB_COLORS[3], secs: 3600, icon: '<svg viewBox="0 0 24 24"><circle cx="12" cy="13" r="7"/><path d="M10 3h4M12 6V3M12 10v3l2 2"/></svg>', items: [{ title: 'Start 60 min', sub: 'Extended focus', action: 'timer-start' }] },
    ];

    const tools = THEME_PRESETS.slice(0, 4).map((p, idx) => ({
        key: p.id,
        label: p.label,
        color: ORB_COLORS[idx % ORB_COLORS.length],
        icon: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="8"/></svg>',
        items: [
            { title: `Apply ${p.label}`, sub: 'Switch theme preset', action: 'preset', preset: p.id },
            { title: 'Light Mode', sub: 'Switch to light appearance', action: 'mode', mode: 'light' },
            { title: 'Dark Mode', sub: 'Switch to dark appearance', action: 'mode', mode: 'dark' },
        ],
    }));

    return { index, focus, tools };
}

export function mountBottomArchShell() {
    const ORB_MENUS = buildOrbMenus();

    const state = {
        stage: 0,            // 0 = rest, 1 = curved with orbs, 2 = straight edge with sub-menu
        activeTab: null,     // 'index' | 'focus' | 'tools'
        activeOrb: null,
        menuLocked: false,   // Stage 1 lock: unblurs backdrop & keeps app interactive
        overlayMode: 'none', // 'none' | 'menu' | 'timer-card'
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

        <div class="arch-top-grad-wash" aria-hidden="true"></div>
        <div id="archSheetPane" class="arch-sheet-pane"></div>
        <div id="archOrbArc" class="arch-orb-arc" role="tablist" aria-label="Menu sections"></div>
    `;

    // Sibling readout: stays anchored above center dock button & below orbs across rest + Stage 1/2
    const miniTimer = document.createElement('div');
    miniTimer.id = 'archMiniTimer';
    miniTimer.className = 'arch-mini-timer';
    miniTimer.setAttribute('role', 'button');
    miniTimer.tabIndex = 0;
    miniTimer.setAttribute('aria-label', 'Expand active timer');
    miniTimer.innerHTML = `
        <span id="miniTimerTitle" class="mini-timer-title">Focus Sprint</span>
        <span id="miniTimerTime" class="mini-timer-time">25:00</span>
        <button id="archDoneDismissBtn" type="button" class="arch-done-dismiss">Done</button>
    `;

    // Padlock toggle: sits just above the left shoulder of the Stage 1 orb menu
    const lockBtn = document.createElement('button');
    lockBtn.id = 'archLockBtn';
    lockBtn.type = 'button';
    lockBtn.className = 'arch-lock-btn';
    lockBtn.setAttribute('aria-label', 'Lock menu in place');
    lockBtn.setAttribute('aria-pressed', 'false');
    lockBtn.innerHTML = ICONS.lockOpen;

    // Inline Undo / Flash bar inside the main sheet (never clashes with top timer bar)
    const inlineUndo = document.createElement('div');
    inlineUndo.id = 'archInlineUndo';
    inlineUndo.className = 'arch-inline-undo';
    inlineUndo.setAttribute('role', 'status');
    inlineUndo.setAttribute('aria-live', 'polite');
inlineUndo.innerHTML = `
    <span id="archStackedMsg" class="arch-inline-undo-msg">Saved</span>
    <div class="arch-inline-undo-ring-wrap" aria-hidden="true">
        <svg class="arch-inline-undo-ring" viewBox="0 0 24 24">
            <circle class="track" cx="12" cy="12" r="9"/>
            <circle class="progress" cx="12" cy="12" r="9"/>
        </svg>
    </div>
    <div class="arch-complete-orb" aria-hidden="true">
  <svg class="arch-complete-tick" viewBox="0 0 24 24">
    <path d="M5 12.5l4.5 4.5L19 7.5" pathLength="28"/>
</svg>
    </div>
    <button id="stackedUndoBtn" type="button" class="arch-undo-btn" hidden>Undo</button>
`;

    const nav = document.createElement('nav');
    nav.id = 'archBarNav';
    nav.className = 'arch-bar-nav';
    nav.setAttribute('aria-label', 'Bottom Navigation');
    nav.innerHTML = `
        <button type="button" data-arch-tab="focus" aria-label="Focus">${ICONS.focus}</button>
        <button type="button" data-arch-tab="capture" aria-label="Quick Add">${ICONS.plus}</button>
        <button type="button" data-arch-tab="index" class="is-center" aria-label="Menu & Index">${ICONS.menu}</button>
        <button type="button" data-arch-tab="tools" aria-label="Tools">${ICONS.tools}</button>
        <button type="button" data-arch-tab="voice" aria-label="Voice">${ICONS.voice}</button>
    `;

    document.body.append(backdrop, sheet, miniTimer, lockBtn, inlineUndo, nav);
    const pane = sheet.querySelector('#archSheetPane');
    const orbArc = sheet.querySelector('#archOrbArc');

    function dismiss() {
        state.overlayMode = 'none';
        state.stage = 0;
        state.activeOrb = null;
        state.activeTab = null;
        state.menuLocked = false;
        sync(false);
    }

    function openTab(tab = 'index') {
        if (!ORB_MENUS[tab]) {
            // 2nd-from-left (capture) and bottom-right (voice) reserved for separate functionality
            return;
        }
        if (state.overlayMode === 'menu' && state.stage > 0 && state.activeTab === tab) {
            return dismiss();
        }
        state.activeTab = tab;
        state.activeOrb = null;
        state.overlayMode = 'menu';
        state.stage = 1;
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
inlineUndo.style.setProperty('--undo-duration', `${durationMs}ms`);
inlineUndo.classList.remove('is-active');
void inlineUndo.offsetWidth;
sync(false);
    }

    function showFlash(label, durationMs = UNDO_DURATION_MS) {
   clearTimeout(state.flashTimer);
state.flash = label || '';
inlineUndo.classList.remove('is-complete-flash');
void inlineUndo.offsetWidth;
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
                state.stage = 0;
                state.menuLocked = false;
                sync(false);
            }
        }, 1000);
    }

    function startTimer(secs, title = 'Focus Sprint') {
        clearInterval(state.timer.handle);
        const total = Math.max(1, Number(secs) || 600);
        state.timer = { active: true, paused: false, done: false, sec: total, total, title, handle: null };
        state.overlayMode = 'none';
        state.stage = 0;
        state.menuLocked = false;
        runTimerLoop();
        sync(false);
    }

    function stopTimer() {
        clearInterval(state.timer.handle);
        state.timer.active = false;
        state.timer.done = false;
        state.overlayMode = 'none';
        state.stage = 0;
        state.menuLocked = false;
        sync(false);
    }

    function updateTimerDom() {
        const t = state.timer;
const isFlat = state.stage === 2 || state.overlayMode === 'timer-card';
const isStage1 = state.stage === 1 && state.overlayMode !== 'timer-card';
const targetBar = isFlat
    ? PATH_FLAT_BAR
    : (isStage1 ? PATH_STAGE1_BAR : PATH_CRESCENT_BAR);
const targetGlow = isFlat
    ? PATH_FLAT_GLOW
    : (isStage1 ? PATH_STAGE1_GLOW : PATH_CRESCENT_GLOW);
        sheet.querySelector('#archTrackPath')?.setAttribute('d', targetBar);
        sheet.querySelector('#archBarPath')?.setAttribute('d', targetBar);
        sheet.querySelector('#archGlowPath')?.setAttribute('d', targetGlow);

        const ratio = t.active ? (t.done ? 1 : Math.max(0, Math.min(1, t.sec / Math.max(1, t.total)))) : 0;
        const x = 412 * ratio;
        sheet.querySelector('#archProgressClipRect')?.setAttribute('width', x.toFixed(2));
        sheet.querySelector('#archProgressClipRect')?.setAttribute('height', '112');

        const holdOffset = Math.max(0, (x - FEATHER_PX) / 412);
        const midOffset = Math.max(holdOffset, (x - FEATHER_PX * 0.45) / 412);
        const endOffset = Math.max(midOffset, Math.min(1, (x + 6) / 412));
        sheet.querySelector('#archGlowMaskHold')?.setAttribute('offset', holdOffset.toFixed(4));
        sheet.querySelector('#archGlowMaskMid')?.setAttribute('offset', midOffset.toFixed(4));
        sheet.querySelector('#archGlowMaskEnd')?.setAttribute('offset', endOffset.toFixed(4));

        const titleEl = miniTimer.querySelector('#miniTimerTitle');
        const timeEl = miniTimer.querySelector('#miniTimerTime');
        if (titleEl) titleEl.textContent = t.done ? `${t.title} · Complete` : t.title;
        if (timeEl) timeEl.textContent = t.done ? '00:00' : fmtMMSS(t.sec);

        const expTime = sheet.querySelector('#expandedTimerTime');
        if (expTime) expTime.textContent = t.done ? '00:00' : fmtMMSS(t.sec);
    }

    function renderOrbs() {
        const orbs = ORB_MENUS[state.activeTab] || [];
        orbArc.innerHTML = orbs
            .map((o) => `
                <button type="button"
                        class="arch-orb-btn ${state.stage === 2 && state.activeOrb === o.key ? 'is-selected' : ''}"
                        data-orb="${o.key}"
                        style="--orb-color:${o.color};"
                        role="tab"
                        aria-selected="${state.stage === 2 && state.activeOrb === o.key}">
                    ${o.icon}
                    <span>${escapeText(o.label)}</span>
                </button>
            `)
            .join('');
    }

    function renderSubmenu() {
        const orbs = ORB_MENUS[state.activeTab] || [];
        const orb = orbs.find((o) => o.key === state.activeOrb);
        if (!orb) return;
        sheet.style.setProperty('--active-orb-color', orb.color);
        pane.innerHTML = `
            <div class="arch-section-title">${escapeText(orb.label)}</div>
            <div style="display:grid;gap:8px;">
                ${orb.items
                    .map((item) => {
                        const attrs = item.action === 'timer-start'
                            ? `data-act="timer-start" data-sec="${orb.secs}" data-title="${escapeText(orb.label)}"`
                            : item.action === 'preset'
                                ? `data-act="preset" data-preset="${escapeText(item.preset)}"`
                                : item.action === 'mode'
                                    ? `data-act="mode" data-mode="${escapeText(item.mode)}"`
                                    : `data-act="go" data-view="${escapeText(item.view || 'daily')}"`;
                        return `
                            <button type="button" class="arch-submenu-item" ${attrs}>
                                <div>
                                    <strong style="display:block;font-size:13px;">${escapeText(item.title)}</strong>
                                    <span style="display:block;font-size:11.5px;color:var(--arch-muted);margin-top:2px;">${escapeText(item.sub)}</span>
                                </div>
                                <span style="color:${orb.color};font-size:16px;">›</span>
                            </button>
                        `;
                    })
                    .join('')}
            </div>
        `;
    }

    function sync(animate = false) {
        const isTimerOpen = state.overlayMode === 'timer-card' && state.timer.active;
        const isStage1 = state.overlayMode === 'menu' && state.stage === 1;
        const isStage2 = state.overlayMode === 'menu' && state.stage === 2;
        const isAnyOpen = isTimerOpen || isStage1 || isStage2;
        const hasMini = Boolean(state.timer.active && !isTimerOpen);
    const isLockedStage1 = state.overlayMode === 'menu' && state.stage === 1 && state.menuLocked;
const hasInlineUndo = Boolean((!isAnyOpen || isLockedStage1) && (state.undo.active || state.flash));
        const showLock = isStage1;
        const passthroughBackdrop = showLock && state.menuLocked;

        sheet.dataset.sheetMode = isTimerOpen ? 'timer' : (state.activeTab || 'index');
        sheet.classList.toggle('is-open', isTimerOpen);
        sheet.classList.toggle('is-stage-1', isStage1);
        sheet.classList.toggle('is-stage-2', isStage2);
        sheet.classList.toggle('has-mini-timer', hasMini && !isStage1 && !isStage2);
        sheet.classList.toggle('has-active-timer', Boolean(state.timer.active));
        sheet.classList.toggle('is-timer-done', Boolean(state.timer.active && state.timer.done));
        sheet.classList.toggle('has-inline-undo', hasInlineUndo);

        miniTimer.classList.toggle('is-visible', Boolean(state.timer.active && !isTimerOpen));

        lockBtn.classList.toggle('is-visible', showLock);
        lockBtn.classList.toggle('is-locked', state.menuLocked);
        lockBtn.setAttribute('aria-pressed', String(state.menuLocked));
        lockBtn.setAttribute('aria-label', state.menuLocked ? 'Unlock menu' : 'Lock menu in place');
        lockBtn.innerHTML = state.menuLocked ? ICONS.lockClosed : ICONS.lockOpen;

        backdrop.classList.toggle('is-hidden', !isAnyOpen || passthroughBackdrop);
        backdrop.classList.toggle('is-unlocked-passthrough', passthroughBackdrop);

        nav.querySelectorAll('[data-arch-tab]').forEach((btn) => {
            btn.classList.toggle('is-active', isAnyOpen && !isTimerOpen && btn.dataset.archTab === state.activeTab);
        });

        if (isTimerOpen) {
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
        } else if (isStage1 || isStage2) {
            renderOrbs();
            if (isStage2) {
                renderSubmenu();
                if (animate) {
                    pane.classList.remove('is-animating');
                    void pane.offsetWidth;
                    pane.classList.add('is-animating');
                }
            }
        }

const msgEl = inlineUndo.querySelector('#archStackedMsg');
const undoBtn = inlineUndo.querySelector('#stackedUndoBtn');
const ringWrap = inlineUndo.querySelector('.arch-inline-undo-ring-wrap');
const flashText = state.flash || '';
    const isCompleteFlash = Boolean(
        !state.undo.active &&
        /complete|completed|cleared|all tasks handled/i.test(flashText)
    );

if (state.undo.active) {
    if (msgEl) msgEl.textContent = state.undo.label;
    if (undoBtn) undoBtn.hidden = false;
    if (ringWrap) ringWrap.hidden = false;
} else if (state.flash) {
    if (msgEl) msgEl.textContent = state.flash;
    if (undoBtn) undoBtn.hidden = true;
    if (ringWrap) ringWrap.hidden = true;
}

inlineUndo.classList.toggle('is-complete-flash', isCompleteFlash);
inlineUndo.classList.toggle('is-active', hasInlineUndo);
updateTimerDom();
    }

    // Event bindings
    backdrop.addEventListener('click', () => {
        if (state.stage === 1 && state.menuLocked) return;
        dismiss();
    });

    lockBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        if (state.stage !== 1) return;
        state.menuLocked = !state.menuLocked;
        sync(false);
    });

    nav.querySelectorAll('[data-arch-tab]').forEach((btn) => {
        btn.addEventListener('click', () => openTab(btn.dataset.archTab));
    });

    orbArc.addEventListener('click', (e) => {
        const btn = e.target.closest('[data-orb]');
        if (!btn) return;
        const key = btn.dataset.orb;
        if (state.stage === 2 && state.activeOrb === key) {
            state.stage = 1;
            state.activeOrb = null;
        } else {
            state.activeOrb = key;
            state.stage = 2;
        }
        sync(true);
    });

    sheet.addEventListener('click', (e) => {
        // Clicking the raised minimized timer strip maximizes the timer card
        if (state.timer.active && state.stage === 0 && state.overlayMode === 'none') {
            if (!e.target.closest('button')) {
                state.overlayMode = 'timer-card';
                sync(true);
            }
        }
    });

    miniTimer.querySelector('#archDoneDismissBtn')?.addEventListener('click', (e) => {
        e.stopPropagation();
        stopTimer();
    });
    miniTimer.addEventListener('click', () => {
        if (!state.timer.active) return;
        state.overlayMode = 'timer-card';
        sync(true);
    });
    inlineUndo.querySelector('#stackedUndoBtn')?.addEventListener('click', (e) => {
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
        miniTimer.remove();
        lockBtn.remove();
        inlineUndo.remove();
        nav.remove();
    };
}
