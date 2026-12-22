(() => {
    if (typeof app === 'undefined') return;

    const INDEX_ICON_SVG = `
        <svg class="orb-icon-glyph w-4 h-4" fill="none" stroke="currentColor" stroke-width="2.2" viewBox="0 0 24 24">
            <rect x="4" y="4" width="6.5" height="6.5" rx="1.8"/>
            <rect x="13.5" y="4" width="6.5" height="6.5" rx="1.8"/>
            <rect x="4" y="13.5" width="6.5" height="6.5" rx="1.8"/>
            <rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1.8"/>
        </svg>
    `;

    const QUICK_ACTIONS = [
        { label: 'Quick Entry', sub: 'Add task, event or note', action: 'app.openCreateEntryModal()', icon: 'plus' },
        { label: 'Brain Dump', sub: 'Split rough notes into items', action: "app.createModalMode='dump'; app.openCreateEntryModal();", icon: 'dump' },
        { label: 'Focus Tunnel', sub: '25m deep work timer', action: 'app.openFocusTunnel(1500)', icon: 'focus' },
        { label: 'Moment Log', sub: 'Capture happy/sad & Joy Jar', action: 'app.openMomentLogModal()', icon: 'moment' },
        { label: 'Day Briefing', sub: 'Weather & energy schedule', action: 'app.openDailyBriefingModal()', icon: 'briefing' },
        { label: 'Evening Sweep', sub: 'Triage open tasks & reflect', action: 'app.openEveningSweepModal()', icon: 'sweep' },
        { label: 'Calendar Sync', sub: 'Import or export .ics', action: 'app.openGoogleSyncModal()', icon: 'sync' },
        { label: 'Settings', sub: 'Theme, API keys & backup', action: 'app.openSettingsHubModal()', icon: 'settings' },
    ];

    const SPREAD_ICONS = {
        daily: `<svg class="orb-icon-glyph w-4 h-4 shrink-0" fill="none" stroke="currentColor" stroke-width="2.2" viewBox="0 0 24 24"><rect x="3" y="5" width="18" height="16" rx="2.5"/><path stroke-linecap="round" d="M16 3v4M8 3v4M3 10h18"/><circle cx="12" cy="15" r="1.5" fill="currentColor"/></svg>`,
        inbox: `<svg class="orb-icon-glyph w-4 h-4 shrink-0" fill="none" stroke="currentColor" stroke-width="2.2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M20 13V6a2 2 0 00-2-2H6a2 2 0 00-2 2v7m16 0l-3.2 4.8a2 2 0 01-1.66.9H8.86a2 2 0 01-1.66-.9L4 13m16 0h-4.5l-1.5 2.5h-4L8.5 13H4"/></svg>`,
        projects: `<svg class="orb-icon-glyph w-4 h-4 shrink-0" fill="none" stroke="currentColor" stroke-width="2.2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M3 7a2 2 0 012-2h5l2 2h7a2 2 0 012 2v8a2 2 0 01-2 2H5a2 2 0 01-2-2V7z"/></svg>`,
        future: `<svg class="orb-icon-glyph w-4 h-4 shrink-0" fill="none" stroke="currentColor" stroke-width="2.2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M13 5l7 7-7 7M5 5l7 7-7 7"/></svg>`,
        weekly: `<svg class="orb-icon-glyph w-4 h-4 shrink-0" fill="none" stroke="currentColor" stroke-width="2.2" viewBox="0 0 24 24"><rect x="3" y="5" width="18" height="16" rx="2.5"/><path stroke-linecap="round" d="M16 3v4M8 3v4M3 10h18M7 14h10"/></svg>`,
        monthly: `<svg class="orb-icon-glyph w-4 h-4 shrink-0" fill="none" stroke="currentColor" stroke-width="2.2" viewBox="0 0 24 24"><rect x="3" y="5" width="18" height="16" rx="2.5"/><path stroke-linecap="round" d="M16 3v4M8 3v4M3 10h18M8 14h.01M12 14h.01M16 14h.01M8 18h.01M12 18h.01"/></svg>`,
        habits: `<svg class="orb-icon-glyph w-4 h-4 shrink-0" fill="none" stroke="currentColor" stroke-width="2.2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"/></svg>`,
        moments: `<svg class="orb-icon-glyph w-4 h-4 shrink-0" fill="none" stroke="currentColor" stroke-width="2.2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M12 21l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.18L12 21z"/></svg>`,
        film: `<svg class="orb-icon-glyph w-4 h-4 shrink-0" fill="none" stroke="currentColor" stroke-width="2.2" viewBox="0 0 24 24"><rect x="3" y="5" width="18" height="14" rx="2"/><path stroke-linecap="round" d="M7 5v14M17 5v14M3 12h18"/></svg>`,
        review: `<svg class="orb-icon-glyph w-4 h-4 shrink-0" fill="none" stroke="currentColor" stroke-width="2.2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2"/></svg>`,
    };

    function renderActionGlyph(key) {
        switch (key) {
            case 'plus':
                return `<svg class="orb-icon-glyph w-4 h-4 shrink-0" fill="none" stroke="currentColor" stroke-width="2.4" viewBox="0 0 24 24"><path stroke-linecap="round" d="M12 5v14M5 12h14"/></svg>`;
            case 'dump':
                return `<svg class="orb-icon-glyph w-4 h-4 shrink-0" fill="none" stroke="currentColor" stroke-width="2.2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M9 18h6m-5 3h4M12 3a6 6 0 00-3.5 10.85c.55.4.95 1.05 1.05 1.65h4.9c.1-.6.5-1.25 1.05-1.65A6 6 0 0012 3z"/></svg>`;
            case 'focus':
                return `<svg class="orb-icon-glyph w-4 h-4 shrink-0" fill="none" stroke="currentColor" stroke-width="2.2" viewBox="0 0 24 24"><circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="3"/></svg>`;
            case 'moment':
                return `<svg class="orb-icon-glyph w-4 h-4 shrink-0" fill="none" stroke="currentColor" stroke-width="2.2" viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path stroke-linecap="round" d="M8.5 14.5c.9 1.2 2.1 1.8 3.5 1.8s2.6-.6 3.5-1.8"/><circle cx="9.2" cy="10" r="1" fill="currentColor"/><circle cx="14.8" cy="10" r="1" fill="currentColor"/></svg>`;
            case 'briefing':
                return `<svg class="orb-icon-glyph w-4 h-4 shrink-0" fill="none" stroke="currentColor" stroke-width="2.2" viewBox="0 0 24 24"><circle cx="12" cy="12" r="4"/><path stroke-linecap="round" d="M12 2v2m0 16v2M4.93 4.93l1.41 1.41m11.32 11.32l1.41 1.41M2 12h2m16 0h2M4.93 19.07l1.41-1.41M17.66 6.34l1.41-1.41"/></svg>`;
            case 'sweep':
                return `<svg class="orb-icon-glyph w-4 h-4 shrink-0" fill="none" stroke="currentColor" stroke-width="2.2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M20.354 15.354A9 9 0 018.646 3.646 9.003 9.003 0 0012 21a9.003 9.003 0 008.354-5.646z"/></svg>`;
            case 'sync':
                return `<svg class="orb-icon-glyph w-4 h-4 shrink-0" fill="none" stroke="currentColor" stroke-width="2.2" viewBox="0 0 24 24"><rect x="3" y="5" width="18" height="16" rx="2.5"/><path stroke-linecap="round" d="M16 3v4M8 3v4M3 10h18"/></svg>`;
            case 'settings':
                return `<svg class="orb-icon-glyph w-4 h-4 shrink-0" fill="none" stroke="currentColor" stroke-width="2.2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z"/><circle cx="12" cy="12" r="3"/></svg>`;
            default:
                return INDEX_ICON_SVG;
        }
    }

    function renderSpreadGlyph(item) {
        if (item.iconSvg) {
            return item.iconSvg.replace(/round-glass-orb[^"]*/g, '');
        }
        if (typeof item.icon === 'string' && item.icon.trim().startsWith('<svg')) {
            return item.icon;
        }
        const key = `${item.id || ''} ${item.label || ''}`.toLowerCase();
        for (const [token, svg] of Object.entries(SPREAD_ICONS)) {
            if (key.includes(token)) return svg;
        }
        if (key.includes('diary') || key.includes('journal') || key.includes('movie')) {
            return SPREAD_ICONS.film;
        }
        if (key.includes('goal') || key.includes('track')) {
            return SPREAD_ICONS.habits;
        }
        return `<svg class="orb-icon-glyph w-4 h-4 shrink-0" fill="none" stroke="currentColor" stroke-width="2.2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M4 6h16M4 12h16M4 18h10"/></svg>`;
    }

    Object.assign(app, {
        menuMockupOpen: false,
        menuMockupTab: 'quick',

        mountMenuMockupTrigger(retries = 12) {
            if (document.getElementById('menu-mockup-trigger')) {
                this.syncMenuMockupTriggerState();
                return;
            }
            const btn = document.createElement('button');
            btn.id = 'menu-mockup-trigger';
            btn.type = 'button';
            btn.setAttribute('aria-label', 'Open Menu');
            btn.title = 'Menu';
            btn.className = 'round-glass-orb w-12 h-12 flex items-center justify-center bg-white/90 shadow-lg border border-white';
            btn.style.cssText = 'position:fixed;right:18px;bottom:86px;z-index:2147482799;';
            btn.innerHTML = INDEX_ICON_SVG;
            btn.onclick = (e) => {
                e.stopPropagation();
                app.toggleMenuMockup();
            };

            document.body.appendChild(btn);
            this.syncMenuMockupTriggerState();
        },

        syncMenuMockupTriggerState() {
            const btn = document.getElementById('menu-mockup-trigger');
            if (!btn) return;
            btn.classList.toggle('is-active', !!this.menuMockupOpen);
        },

        toggleMenuMockup(forceState) {
            const next = typeof forceState === 'boolean' ? forceState : !this.menuMockupOpen;
            this.menuMockupOpen = next;
            if (next) {
                this.closeFloatingMenu?.();
                this.closeAllDockPopups?.();
            }
            this.syncMenuMockupTriggerState?.();
            this.renderMenuMockupOverlay?.();
        },

        setMenuMockupTab(tab) {
            this.menuMockupTab = tab || 'quick';
            this.renderMenuMockupOverlay?.();
        },

        renderMenuMockupQuickTab() {
            return `
                <div class="grid grid-cols-1 sm:grid-cols-2 gap-2 py-1">
                    ${QUICK_ACTIONS.map(item => `
                        <button type="button"
                            onclick="app.toggleMenuMockup(false); ${item.action};"
                            class="spread-pill-row w-full px-3 py-2.5 flex items-center gap-3 text-left focus:outline-none">
                            ${renderActionGlyph(item.icon)}
                            <div class="min-w-0 flex-1">
                                <span class="block text-xs font-bold text-slate-900 truncate">${this.escapeHtml(item.label)}</span>
                                <span class="block text-[10px] text-slate-600 truncate">${this.escapeHtml(item.sub)}</span>
                            </div>
                        </button>
                    `).join('')}
                </div>
            `;
        },

        renderMenuMockupSpreadsTab() {
            const registry = typeof SPREAD_REGISTRY === 'object' && SPREAD_REGISTRY ? Object.values(SPREAD_REGISTRY) : [];
            if (!registry.length) {
                return `<p class="text-xs text-slate-600 px-1 py-2">No spreads registered yet.</p>`;
            }

            const groupOrder = ['Core Planning', 'Reflection & Habits', 'Media & Collections'];
            const groups = groupOrder
                .map(title => ({ title, items: registry.filter(sp => sp.group === title) }))
                .filter(g => g.items.length > 0);

            const ungrouped = registry.filter(sp => !groupOrder.includes(sp.group));
            if (ungrouped.length) groups.push({ title: 'More', items: ungrouped });

            return `
                <div class="space-y-2.5 max-h-[52vh] overflow-y-auto no-scrollbar pr-0.5 py-1">
                    ${groups.map(group => `
                        <div class="space-y-1">
                            <div class="px-1 text-[10px] font-bold uppercase tracking-wider text-slate-500">${this.escapeHtml(group.title)}</div>
                            <div class="space-y-1">
                                ${group.items.map(item => {
                                    const isActive = item.id === this.state?.currentView;
                                    const badgeVal = typeof item.getBadge === 'function' ? item.getBadge(this) : '';
                                    return `
                                        <button type="button"
                                            onclick="app.toggleMenuMockup(false); app.setView('${item.id}');"
                                            class="spread-pill-row w-full px-3 py-2 flex items-center justify-between gap-2.5 text-left focus:outline-none ${isActive ? 'ring-1 ring-slate-900/20 bg-white/90' : ''}">
                                            <div class="flex items-center gap-3 min-w-0">
                                                ${renderSpreadGlyph(item)}
                                                <span class="text-xs font-bold text-slate-900 truncate">${this.escapeHtml(item.label)}</span>
                                            </div>
                                            ${badgeVal ? `<span class="text-[10px] font-bold px-2 py-0.5 rounded-full bg-white/75 text-slate-700 shrink-0">${this.escapeHtml(badgeVal)}</span>` : ''}
                                        </button>
                                    `;
                                }).join('')}
                            </div>
                        </div>
                    `).join('')}
                </div>
            `;
        },

        renderMenuMockupOverlay() {
            let root = document.getElementById('menu-mockup-portal');
            if (!this.menuMockupOpen) {
                if (root) root.remove();
                document.body.classList.remove('overflow-hidden');
                return;
            }
            if (!root) {
                root = document.createElement('div');
                root.id = 'menu-mockup-portal';
                document.body.appendChild(root);
            }
            document.body.classList.add('overflow-hidden');

            const tab = this.menuMockupTab || 'quick';
            const bodyHtml = tab === 'spreads'
                ? this.renderMenuMockupSpreadsTab()
                : this.renderMenuMockupQuickTab();

            root.innerHTML = `
                <div onclick="app.toggleMenuMockup(false)"
                    style="position:fixed;inset:0;z-index:2147482800;background:rgba(15,23,42,0.18);backdrop-filter:blur(6px);-webkit-backdrop-filter:blur(6px);display:flex;align-items:flex-end;justify-content:center;padding:16px 12px 116px;box-sizing:border-box;">
                    <div onclick="event.stopPropagation()"
                        class="liquid-modal rounded-3xl p-4 w-full max-w-md space-y-3 border border-white shadow-2xl">
                        <div class="flex items-center justify-between gap-2">
                            <div class="flex items-center gap-1.5">
                                <button type="button" onclick="app.setMenuMockupTab('quick')"
                                    class="bujo-menu-pill text-xs font-bold ${tab === 'quick' ? 'is-active' : 'text-slate-800'}">Quick</button>
                                <button type="button" onclick="app.setMenuMockupTab('spreads')"
                                    class="bujo-menu-pill text-xs font-bold ${tab === 'spreads' ? 'is-active' : 'text-slate-800'}">Spreads</button>
                            </div>
                            <button type="button" onclick="app.toggleMenuMockup(false)" aria-label="Close menu"
                                class="round-glass-orb w-8 h-8 bg-white/85 flex items-center justify-center shrink-0">
                                <svg class="orb-icon-glyph w-3.5 h-3.5" fill="none" stroke="currentColor" stroke-width="2.6" viewBox="0 0 24 24">
                                    <path stroke-linecap="round" d="M6 18L18 6M6 6l12 12"/>
                                </svg>
                            </button>
                        </div>
                        ${bodyHtml}
                    </div>
                </div>
            `;
        },
    });

    if (!window._menuMockupEscapeBound) {
        window._menuMockupEscapeBound = true;
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape' && app.menuMockupOpen) {
                app.toggleMenuMockup(false);
            }
        });
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', () => app.mountMenuMockupTrigger());
    } else {
        app.mountMenuMockupTrigger();
    }
})();
