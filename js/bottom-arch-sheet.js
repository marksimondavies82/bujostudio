/* ==========================================================================
   js/shell/bottom-arch.js
   Multi-Stage Bottom Arch Sheet & Static 5-Icon Dock (ES Module)
   ========================================================================== */

const UNDO_DURATION_MS = 4000;
const FEATHER_PX = 24;

// SVG paths: curved crescent (at rest & Stage 1) vs flat top band (Stage 2)
const PATH_CRESCENT_BAR = 'M 0 0 L 412 0 L 412 46 A 214 46 0 0 0 0 46 Z';
const PATH_CRESCENT_GLOW = 'M 0 46 A 214 46 0 0 1 412 46 L 412 112 L 0 112 Z';
const PATH_FLAT_BAR = 'M 0 0 L 412 0 L 412 12 L 0 12 Z';
const PATH_FLAT_GLOW = 'M 0 12 L 412 12 L 412 112 L 0 112 Z';

const fmtMMSS = (s) => {
    const safe = Math.max(0, Math.floor(Number(s) || 0));
    return `${String(Math.floor(safe / 60)).padStart(2, '0')}:${String(safe % 60).padStart(2, '0')}`;
};

const DOCK_ICONS = {
    focus: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4.5"/><circle cx="12" cy="12" r="1.4" fill="currentColor" stroke="none"/></svg>',
    capture: '<svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>',
    index: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><rect x="4" y="4" width="6" height="6" rx="1.5"/><rect x="14" y="4" width="6" height="6" rx="1.5"/><rect x="4" y="14" width="6" height="6" rx="1.5"/><rect x="14" y="14" width="6" height="6" rx="1.5"/></svg>',
    tools: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l1.7 5.3L19 10l-5.3 1.7L12 17l-1.7-5.3L5 10l5.3-1.7L12 3z"/></svg>',
    voice: '<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3M9 21h6"/></svg>',
};

const ORB_MENUS = {
    index: [
        {
            key: 'daily',
            label: 'Daily view',
            color: '#0284c7',
            icon: '<svg viewBox="0 0 24 24"><rect x="3" y="4" width="18" height="17" rx="3"/><path d="M8 2v4M16 2v4M3 10h18"/></svg>',
            items: [
                { title: 'Today', sub: 'Tasks, time blocks, and routines' },
                { title: 'Timeline overview', sub: 'Full-day hourly schedule' },
                { title: 'Evening review', sub: 'Wrap up and migrate open items' },
            ],
        },
        {
            key: 'planning',
            label: 'Planning',
            color: '#6d28d9',
            icon: '<svg viewBox="0 0 24 24"><path d="M4 6h16M4 12h10M4 18h14"/><circle cx="19" cy="12" r="2"/></svg>',
            items: [
                { title: 'Future Log', sub: 'Upcoming months and key dates' },
                { title: 'Projects', sub: 'Active multi-step goals' },
                { title: 'Inbox & Triage', sub: 'Sort captured tasks and ideas' },
            ],
        },
        {
            key: 'collections',
            label: 'Collections',
            color: '#0d9488',
            icon: '<svg viewBox="0 0 24 24"><path d="M3 7a2 2 0 0 1 2-2h5l2 2h7a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/></svg>',
            items: [
                { title: 'Lists', sub: 'Reusable checklists and references' },
                { title: 'Notes', sub: 'Pinned spreads and quick notes' },
                { title: 'Archive', sub: 'Completed collections and logs' },
            ],
        },
        {
            key: 'habits',
            label: 'Habit & Mood',
            color: '#d97706',
            icon: '<svg viewBox="0 0 24 24"><path d="M12 21s-7-4.5-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 11c0 5.5-7 10-7 10z"/></svg>',
            items: [
                { title: 'Habit Tracker', sub: 'Daily streaks and monthly grid' },
                { title: 'Mood Log', sub: 'Quick check-ins and patterns' },
                { title: 'Reflections', sub: 'Weekly energy and notes' },
            ],
        },
    ],
    focus: [
        { key: 't1', label: 'Timer 1', color: '#0284c7', secs: 600,  icon: '<svg viewBox="0 0 24 24"><circle cx="12" cy="13" r="7"/><path d="M10 3h4M12 6V3M12 10v3l2 2"/></svg>', items: [{ title: 'Start 10 min', sub: 'Quick starter sprint', action: 'timer' }] },
        { key: 't2', label: 'Timer 2', color: '#6d28d9', secs: 1500, icon: '<svg viewBox="0 0 24 24"><circle cx="12" cy="13" r="7"/><path d="M10 3h4M12 6V3M12 10v3l2 2"/></svg>', items: [{ title: 'Start 25 min', sub: 'Classic focus block', action: 'timer' }] },
        { key: 't3', label: 'Timer 3', color: '#0d9488', secs: 2700, icon: '<svg viewBox="0 0 24 24"><circle cx="12" cy="13" r="7"/><path d="M10 3h4M12 6V3M12 10v3l2 2"/></svg>', items: [{ title: 'Start 45 min', sub: 'Deep work session', action: 'timer' }] },
        { key: 't4', label: 'Timer 4', color: '#d97706', secs: 3600, icon: '<svg viewBox="0 0 24 24"><circle cx="12" cy="13" r="7"/><path d="M10 3h4M12 6V3M12 10v3l2 2"/></svg>', items: [{ title: 'Start 60 min', sub: 'Extended focus', action: 'timer' }] },
    ],
    tools: [
        { key: 'topo', label: 'Topo', color: '#0284c7', icon: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="8"/></svg>', items: [{ title: 'Apply Topo', sub: 'Light topographic preset', preset: 'topo' }] },
        { key: 'dotgrid', label: 'Dot Grid', color: '#0d9488', icon: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="8"/></svg>', items: [{ title: 'Apply Dot Grid', sub: 'Crisp studio grid', preset: 'dotgrid' }] },
        { key: 'cloud-mesh', label: 'Cloud Mesh', color: '#6d28d9', icon: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="8"/></svg>', items: [{ title: 'Apply Cloud Mesh', sub: 'Soft aurora wash', preset: 'cloud-mesh' }] },
        { key: 'dusk', label: 'Dusk', color: '#d97706', icon: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="8"/></svg>', items: [{ title: 'Apply Dusk', sub: 'Dark mode preset', preset: 'dusk' }] },
    ],
};

export function mountBottomArchShell() {
    const state = {
        stage: 0,       // 0 = rest, 1 = curved ~20%+ with orbs, 2 = straight edge with sub-menu
        activeTab: null, // 'index' | 'focus' | 'tools'
        activeOrb: null,
        timer: { active: false, paused: false, done: false, sec: 1500, total: 1500, title: 'Focus Sprint', handle: null },
        undo: { active: false, label: '', expiresAt: 0, handle: null, callback: null },
    };

    const backdrop = document.createElement('div');
    backdrop.id = 'menu-backdrop';
    backdrop.className = 'is-hidden';
    document.body.appendChild(backdrop);

    const sheet = document.createElement('section');
    sheet.id = 'bottomArchSheet';
    sheet.className = 'bottom-arch-sheet';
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
    document.body.appendChild(sheet);

    // Sibling readout: stays anchored above the center dock button & below the orbs
    const miniTimer = document.createElement('div');
    miniTimer.id = 'archMiniTimer';
    miniTimer.className = 'arch-mini-timer';
    miniTimer.innerHTML = `
        <span id="miniTimerTitle" class="mini-timer-title">Focus Sprint</span>
        <span id="miniTimerTime" class="mini-timer-time">25:00</span>
        <button id="archDoneDismissBtn" type="button" class="arch-done-dismiss">Done</button>
    `;
    document.body.appendChild(miniTimer);

    const nav = document.createElement('nav');
    nav.id = 'archBarNav';
    nav.className = 'arch-bar-nav';
    nav.setAttribute('aria-label', 'Bottom Navigation');
    nav.innerHTML = `
        <button type="button" data-arch-tab="focus" aria-label="Focus">${DOCK_ICONS.focus}</button>
        <button type="button" data-arch-tab="capture" aria-label="Quick Add">${DOCK_ICONS.capture}</button>
        <button type="button" data-arch-tab="index" class="is-center" aria-label="Menu & Index">${DOCK_ICONS.index}</button>
        <button type="button" data-arch-tab="tools" aria-label="Tools">${DOCK_ICONS.tools}</button>
        <button type="button" data-arch-tab="voice" aria-label="Voice">${DOCK_ICONS.voice}</button>
    `;
    document.body.appendChild(nav);

    const orbArc = sheet.querySelector('#archOrbArc');
    const pane = sheet.querySelector('#archSheetPane');

    function updateTimerDom() {
        const t = state.timer;
        const isFlat = state.stage === 2;
        const barPath = isFlat ? PATH_FLAT_BAR : PATH_CRESCENT_BAR;
        const glowPath = isFlat ? PATH_FLAT_GLOW : PATH_CRESCENT_GLOW;
        sheet.querySelector('#archTrackPath')?.setAttribute('d', barPath);
        sheet.querySelector('#archBarPath')?.setAttribute('d', barPath);
        sheet.querySelector('#archGlowPath')?.setAttribute('d', glowPath);

        const ratio = t.active ? (t.done ? 1 : Math.max(0, Math.min(1, t.sec / Math.max(1, t.total)))) : 0;
        const x = 412 * ratio;
        sheet.querySelector('#archProgressClipRect')?.setAttribute('width', x.toFixed(2));
        const hold = Math.max(0, (x - FEATHER_PX) / 412);
        const mid = Math.max(hold, (x - FEATHER_PX * 0.45) / 412);
        const end = Math.max(mid, Math.min(1, (x + 6) / 412));
        sheet.querySelector('#archGlowMaskHold')?.setAttribute('offset', hold.toFixed(4));
        sheet.querySelector('#archGlowMaskMid')?.setAttribute('offset', mid.toFixed(4));
        sheet.querySelector('#archGlowMaskEnd')?.setAttribute('offset', end.toFixed(4));

        miniTimer.querySelector('#miniTimerTitle').textContent = t.done ? `${t.title} · Complete` : t.title;
        miniTimer.querySelector('#miniTimerTime').textContent = t.done ? '00:00' : fmtMMSS(t.sec);
    }

    function renderOrbs() {
        const orbs = ORB_MENUS[state.activeTab] || [];
        orbArc.innerHTML = orbs
            .map((o) => `
                <button type="button" class="arch-orb-btn ${state.stage === 2 && state.activeOrb === o.key ? 'is-selected' : ''}"
                        data-orb="${o.key}" style="--orb-color:${o.color};" role="tab"
                        aria-selected="${state.stage === 2 && state.activeOrb === o.key}">
                    ${o.icon}
                    <span>${o.label}</span>
                </button>
            `)
            .join('');

        orbArc.querySelectorAll('.arch-orb-btn').forEach((btn) => {
            btn.addEventListener('click', () => {
                const key = btn.dataset.orb;
                if (state.stage === 2 && state.activeOrb === key) {
                    state.stage = 1;
                    state.activeOrb = null;
                } else {
                    state.activeOrb = key;
                    state.stage = 2;
                    renderSubmenu();
                }
                sync();
            });
        });
    }

    function renderSubmenu() {
        const orbs = ORB_MENUS[state.activeTab] || [];
        const orb = orbs.find((o) => o.key === state.activeOrb);
        if (!orb) return;
        sheet.style.setProperty('--active-orb-color', orb.color);
        pane.innerHTML = `
            <div class="arch-section-title">${orb.label}</div>
            <div style="display:grid;gap:8px;">
                ${orb.items
                    .map((item, idx) => `
                        <button type="button" class="arch-submenu-item" data-sub-idx="${idx}">
                            <div>
                                <strong style="display:block;font-size:13px;">${item.title}</strong>
                                <span style="display:block;font-size:11.5px;color:var(--arch-muted);margin-top:2px;">${item.sub}</span>
                            </div>
                            <span style="color:${orb.color};font-size:16px;">›</span>
                        </button>
                    `)
                    .join('')}
            </div>
        `;
        pane.querySelectorAll('.arch-submenu-item').forEach((el) => {
            el.addEventListener('click', () => {
                const item = orb.items[Number(el.dataset.subIdx)];
                if (item?.action === 'timer' && orb.secs) {
                    startTimer(orb.secs, orb.label);
                    dismiss();
                } else if (item?.preset) {
                    document.documentElement.dataset.themePreset = item.preset;
                    const isDark = item.preset === 'dusk';
                    document.documentElement.setAttribute('data-theme', isDark ? 'dark' : 'light');
                    document.documentElement.classList.toggle('dark-theme', isDark);
                }
            });
        });
    }

    function sync() {
        sheet.classList.toggle('is-stage-1', state.stage === 1);
        sheet.classList.toggle('is-stage-2', state.stage === 2);
        sheet.classList.toggle('has-mini-timer', state.timer.active && state.stage === 0);
        sheet.classList.toggle('has-active-timer', state.timer.active);
        sheet.classList.toggle('is-timer-done', state.timer.active && state.timer.done);
        miniTimer.classList.toggle('is-visible', state.timer.active);
        backdrop.classList.toggle('is-hidden', state.stage === 0);

        nav.querySelectorAll('[data-arch-tab]').forEach((btn) => {
            btn.classList.toggle('is-active', state.stage > 0 && btn.dataset.archTab === state.activeTab);
        });

        if (state.stage > 0) renderOrbs();
        updateTimerDom();
    }

    function dismiss() {
        state.stage = 0;
        state.activeOrb = null;
        state.activeTab = null;
        sync();
    }

    function openTab(tab) {
        if (!ORB_MENUS[tab]) return; // capture & voice reserved for separate functionality
        if (state.stage > 0 && state.activeTab === tab) {
            dismiss();
            return;
        }
        state.activeTab = tab;
        state.activeOrb = null;
        state.stage = 1;
        sync();
    }

    function startTimer(secs, title) {
        clearInterval(state.timer.handle);
        const total = Math.max(1, Number(secs) || 600);
        state.timer = { active: true, paused: false, done: false, sec: total, total, title, handle: null };
        state.timer.handle = setInterval(() => {
            if (state.timer.sec > 0) {
                state.timer.sec--;
                updateTimerDom();
            } else {
                state.timer.done = true;
                clearInterval(state.timer.handle);
                sync();
            }
        }, 1000);
        sync();
    }

    backdrop.addEventListener('click', dismiss);
    miniTimer.querySelector('#archDoneDismissBtn').addEventListener('click', (e) => {
        e.stopPropagation();
        clearInterval(state.timer.handle);
        state.timer.active = false;
        state.timer.done = false;
        sync();
    });
    nav.querySelectorAll('[data-arch-tab]').forEach((btn) => {
        btn.addEventListener('click', () => openTab(btn.dataset.archTab));
    });

    sync();
    return { dismiss, openTab, startTimer };
}
