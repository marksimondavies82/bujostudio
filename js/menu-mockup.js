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
    };

    const TAB_ACCENTS = {
        index: 'rgba(14, 165, 233, 0.14)',
        focus: 'rgba(244, 63, 94, 0.16)',
        capture: 'rgba(15, 23, 42, 0.10)',
        tools: 'rgba(168, 85, 247, 0.15)',
        voice: 'rgba(16, 185, 129, 0.16)',
        settings: 'rgba(99, 102, 241, 0.15)',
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
                    <span class="text-xs sm:text-[13px] ${isActive ? 'font-bold' : 'font-medium'} truncate">${app.escapeHtml(label)}</span>
                </div>
                ${badge ? `<span class="text-[10px] font-bold px-2 py-0.5 rounded-full bg-white/35 tabular-nums shrink-0">${app.escapeHtml(badge)}</span>` : ''}
            </button>
        `;
    }

    Object.assign(app, {
        menuMockupOpen: false,
        diTab: 'index',
        diSurface: 'glass',

        mountDynamicIsland() {
            if (!document.getElementById('menu-backdrop')) {
                const bd = document.createElement('div');
                bd.id = 'menu-backdrop';
                bd.className = 'is-hidden';
                bd.onclick = () => app.toggleMenuMockup(false);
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
                    </div>
                `;
                document.body.appendChild(nav);
            }

            // Temporarily hide the legacy dock bar so only the Dynamic Island shows
            const legacyDock = document.getElementById('bottom-dock-bar');
            if (legacyDock) legacyDock.style.display = 'none';
            const legacyTrigger = document.getElementById('menu-mockup-trigger');
            if (legacyTrigger) legacyTrigger.remove();

            this.syncDynamicIsland();
        },

        toggleMenuMockup(forceState) {
            const next = typeof forceState === 'boolean' ? forceState : !this.menuMockupOpen;
            this.menuMockupOpen = next;
            if (next) {
                this.closeFloatingMenu?.();
                this.closeAllDockPopups?.();
            }
            this.syncDynamicIsland();
        },

        handleDiMenuBtn() {
            if (this.menuMockupOpen && this.diTab === 'index') {
                this.toggleMenuMockup(false);
            } else {
                this.diTab = 'index';
                this.toggleMenuMockup(true);
            }
        },

        openDiTab(tab) {
            if (this.menuMockupOpen && this.diTab === tab) {
                this.toggleMenuMockup(false);
                return;
            }
            this.diTab = tab || 'index';
            this.toggleMenuMockup(true);
        },

        setDiSurface(mode) {
            this.diSurface = mode === 'frosted' ? 'frosted' : 'glass';
            this.syncDynamicIsland();
        },

        renderDiPanelHtml() {
            const tab = this.diTab || 'index';

            if (tab === 'index') {
                const registry = typeof SPREAD_REGISTRY === 'object' && SPREAD_REGISTRY ? Object.values(SPREAD_REGISTRY) : [];
                const rows = registry.map(item => {
                    const badge = typeof item.getBadge === 'function' ? item.getBadge(this) : '';
                    const active = item.id === this.state?.currentView;
                    return rowHtml(pickSpreadIcon(item), item.label, badge, active, `app.toggleMenuMockup(false); app.setView('${item.id}');`);
                }).join('');

                return `
                    <div class="space-y-2.5">
                        <div class="px-1">
                            <span class="block text-[10px] font-bold uppercase tracking-widest opacity-60">BuJo Studio</span>
                            <span class="block text-sm font-extrabold">Index &amp; Spreads</span>
                        </div>
                        <div class="space-y-1">${rows || '<p class="text-xs opacity-70 px-1">No spreads registered.</p>'}</div>
                        <div class="border-t border-white/20 pt-1.5">
                            ${rowHtml(ICONS.settings, 'Settings', '›', false, "app.openDiTab('settings')")}
                        </div>
                    </div>
                `;
            }

            if (tab === 'focus') {
                return `
                    <div class="space-y-2">
                        <div class="px-1 text-sm font-extrabold">Focus Tunnel</div>
                        ${rowHtml(ICONS.timer, '10m Quick Start', '10m', false, 'app.toggleMenuMockup(false); app.openFocusTunnel(600);')}
                        ${rowHtml(ICONS.timer, '15m Momentum Sprint', '15m', false, 'app.toggleMenuMockup(false); app.openFocusTunnel(900);')}
                        ${rowHtml(ICONS.timer, '25m Deep Focus', '25m', true, 'app.toggleMenuMockup(false); app.openFocusTunnel(1500);')}
                        ${rowHtml(ICONS.timer, '45m Flow Block', '45m', false, 'app.toggleMenuMockup(false); app.openFocusTunnel(2700);')}
                    </div>
                `;
            }

            if (tab === 'capture') {
                return `
                    <div class="space-y-2">
                        <div class="px-1 text-sm font-extrabold">Quick Add</div>
                        ${rowHtml(ICONS.plus, 'Quick Entry', 'New', false, 'app.toggleMenuMockup(false); app.openCreateEntryModal();')}
                        ${rowHtml(ICONS.note, 'Brain Dump', 'Split', false, "app.toggleMenuMockup(false); app.createModalMode='dump'; app.openCreateEntryModal();")}
                        ${rowHtml(ICONS.sparkle, 'Moment Log', 'Joy', false, 'app.toggleMenuMockup(false); app.openMomentLogModal();')}
                    </div>
                `;
            }

            if (tab === 'tools') {
                return `
                    <div class="space-y-2">
                        <div class="px-1 text-sm font-extrabold">Quick Tools</div>
                        ${rowHtml(ICONS.sun, 'Day Briefing', 'Today', false, 'app.toggleMenuMockup(false); app.openDailyBriefingModal();')}
                        ${rowHtml(ICONS.moon, 'Evening Sweep', 'Triage', false, 'app.toggleMenuMockup(false); app.openEveningSweepModal();')}
                        ${rowHtml(ICONS.future, 'Calendar Sync', '.ics', false, 'app.toggleMenuMockup(false); app.openGoogleSyncModal();')}
                    </div>
                `;
            }

            if (tab === 'voice') {
                return `
                    <div class="space-y-2">
                        <div class="px-1 text-sm font-extrabold">Voice</div>
                        ${rowHtml(ICONS.voice, 'Open Voice Assistant', 'Live', false, 'app.toggleMenuMockup(false); app.openVoiceModal?.();')}
                    </div>
                `;
            }

            if (tab === 'settings') {
                return `
                    <div class="space-y-2.5">
                        <div class="flex items-center justify-between px-1">
                            <button type="button" onclick="app.openDiTab('index')" class="text-xs font-bold">‹ Back</button>
                            <span class="text-sm font-extrabold">Settings</span>
                            <span class="w-10"></span>
                        </div>
                        ${rowHtml(ICONS.settings, 'Settings Hub', 'Open', false, 'app.toggleMenuMockup(false); app.openSettingsHubModal();')}
                    </div>
                `;
            }

            return '';
        },

        renderDiLiveSlotHtml() {
            if (this.menuMockupOpen && this.diTab === 'settings') {
                return `
                    <div class="segmented-slider ${this.diSurface === 'frosted' ? 'is-second' : ''} shrink-0">
                        <div class="segmented-slider-thumb"></div>
                        <button type="button" onclick="app.setDiSurface('glass')">Glass</button>
                        <button type="button" onclick="app.setDiSurface('frosted')">Frost</button>
                    </div>
                `;
            }
            return '';
        },

        syncDynamicIsland() {
            const island = document.getElementById('dynamic-island');
            const panel = document.getElementById('island-panel-body');
            const liveSlot = document.getElementById('island-live-slot');
            const backdrop = document.getElementById('menu-backdrop');
            if (!island || !panel || !liveSlot || !backdrop) return;

            const isMenu = !!this.menuMockupOpen;
            const isContext = isMenu && this.diTab === 'settings';
            const glow = isMenu && this.diTab === 'voice' ? 'glow-green' : (isMenu && this.diTab === 'focus' ? 'glow-red' : '');

            island.className = [
                'dynamic-island',
                isMenu ? 'mode-menu' : 'mode-rest',
                isContext ? 'mode-context-bar' : '',
                glow,
                'optical-glass-surface',
                this.diSurface === 'frosted' ? 'surface-frosted' : '',
            ].filter(Boolean).join(' ');

            document.documentElement.style.setProperty('--island-accent', TAB_ACCENTS[this.diTab] || TAB_ACCENTS.index);

            island.querySelectorAll('.dock-tab-btn').forEach(btn => {
                btn.classList.toggle('is-active', isMenu && btn.dataset.tab === this.diTab);
            });

            if (isMenu) {
                panel.innerHTML = this.renderDiPanelHtml();
                backdrop.classList.remove('is-hidden');
                document.body.classList.add('overflow-hidden');
            } else {
                backdrop.classList.add('is-hidden');
                document.body.classList.remove('overflow-hidden');
            }

            liveSlot.innerHTML = this.renderDiLiveSlotHtml();
        },
    });

    if (!window._diEscapeBound) {
        window._diEscapeBound = true;
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape' && app.menuMockupOpen) {
                app.toggleMenuMockup(false);
            }
        });
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', () => app.mountDynamicIsland());
    } else {
        app.mountDynamicIsland();
    }
})();
