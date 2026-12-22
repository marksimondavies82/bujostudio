(() => {
    if (typeof app === 'undefined') return;

    Object.assign(app, {
        menuMockupOpen: false,
        menuMockupTab: 'quick',
        renderMenuMockupOverlay() {
            let root = document.getElementById('menu-mockup-portal');
            if (!this.menuMockupOpen) {
                if (root) root.remove();
                return;
            }
            if (!root) {
                root = document.createElement('div');
                root.id = 'menu-mockup-portal';
                document.body.appendChild(root);
            }
            const tab = this.menuMockupTab || 'quick';
            root.innerHTML = `
                <div onclick="app.toggleMenuMockup(false)"
                    style="position:fixed;inset:0;z-index:2147482800;background:rgba(15,23,42,0.18);backdrop-filter:blur(6px);-webkit-backdrop-filter:blur(6px);display:flex;align-items:flex-end;justify-content:center;padding:16px 12px 92px;box-sizing:border-box;">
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
                        <div class="text-xs text-slate-700 px-1 py-2">
                            ${tab === 'quick' ? 'Quick actions slot ready.' : 'Spreads launcher slot ready.'}
                        </div>
                    </div>
                </div>
            `;
        },

        toggleMenuMockup(forceState) {
            const next = typeof forceState === 'boolean' ? forceState : !this.menuMockupOpen;
            this.menuMockupOpen = next;
            if (next) {
                this.closeFloatingMenu?.();
                this.closeAllDockPopups?.();
            }
            this.renderMenuMockupOverlay?.();
        },

        setMenuMockupTab(tab) {
            this.menuMockupTab = tab || 'quick';
            this.renderMenuMockupOverlay?.();
        },
    });
})();
