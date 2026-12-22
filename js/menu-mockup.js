(() => {
    if (typeof app === 'undefined') return;

    const QUICK_ACTIONS = [
        { label: '+ Quick Entry', badge: 'Log', action: 'app.openCreateEntryModal()' },
        { label: '🧠 Brain Dump', badge: 'Split', action: "app.createModalMode='dump'; app.openCreateEntryModal();" },
        { label: '🎯 Focus Tunnel', badge: '25m', action: 'app.openFocusTunnel(1500)' },
        { label: '😊 Moment Log', badge: 'Joy Jar', action: 'app.openMomentLogModal()' },
        { label: '🧭 Day Briefing', badge: 'Plan', action: 'app.openDailyBriefingModal()' },
        { label: '🌙 Evening Sweep', badge: 'Reflect', action: 'app.openEveningSweepModal()' },
        { label: '📅 Calendar Sync', badge: '.ics', action: 'app.openGoogleSyncModal()' },
        { label: '⚙️ Settings', badge: 'Sync', action: 'app.openSettingsHubModal()' },
    ];

    Object.assign(app, {
        menuMockupOpen: false,
        menuMockupTab: 'quick',

        mountMenuMockupTrigger() {
            if (document.getElementById('menu-mockup-trigger')) return;
            const dockWrapper = document.getElementById('bottom-dock-wrapper');
            const bar = document.getElementById('bottom-dock-bar');
            if (!dockWrapper || !bar || !bar.parentNode) return;

            const btn = document.createElement('button');
            btn.id = 'menu-mockup-trigger';
            btn.type = 'button';
            btn.setAttribute('aria-label', 'Open New Menu Mockup');
            btn.title = 'New Menu (Mockup)';
            btn.className = 'bujo-menu-pill pointer-events-auto text-xs font-bold text-slate-900 mt-2';
            btn.innerHTML = '<span>✦</span><span>Menu</span>';
            btn.onclick = (e) => {
                e.stopPropagation();
                app.toggleMenuMockup();
            };

            bar.parentNode.appendChild(btn);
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
                <div class="grid grid-cols-2 gap-2 py-1">
                    ${QUICK_ACTIONS.map(item => `
                        <button type="button"
                            onclick="app.toggleMenuMockup(false); ${item.action};"
                            class="bujo-menu-pill w-full justify-between text-left text-xs font-semibold text-slate-900">
                            <span class="truncate">${this.escapeHtml(item.label)}</span>
                            <span class="text-[10px] font-bold px-2 py-0.5 rounded-full bg-white/80 text-slate-700 shrink-0">${this.escapeHtml(item.badge)}</span>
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
                <div class="space-y-2.5 max-h-[52vh] overflow-y-auto pr-0.5 py-1">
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
                                            class="bujo-menu-pill w-full justify-between text-left text-xs ${isActive ? 'is-active font-bold' : 'font-medium text-slate-900'}">
                                            <span class="truncate">${this.escapeHtml(item.label)}</span>
                                            <span class="text-[10px] font-bold px-2 py-0.5 rounded-full shrink-0 ${isActive ? 'bg-white/20 text-white' : 'bg-white/80 text-slate-800'}">${this.escapeHtml(badgeVal)}</span>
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
                                class="w-8 h-8 rounded-full liquid-pill text-slate-700 text-xs font-bold flex items-center justify-center">✕</button>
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
