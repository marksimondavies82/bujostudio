(() => {
    if (typeof app === 'undefined') return;

    Object.assign(app, {
        menuMockupOpen: false,
        menuMockupTab: 'quick',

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
