import { hub } from './core/hub.js';
import { store } from './core/store.js';
import { readThemeSettings, applyThemeSettings } from './core/themes.js';
import { createRouter } from './core/router.js';
import { mountBottomArchShell } from './shell/bottom-arch.js';

// ...after createRouter(mainView) and router.registerSpread(...)
mountBottomArchShell();

store.load();
applyThemeSettings(readThemeSettings());

const mainView = document.getElementById('main-view');
const router = createRouter(mainView);

// Slice 1 placeholder until your Daily Log spread module is wired in
router.registerSpread('daily', {
    mount(el, { store: st }) {
        const s = st.getState();
        el.innerHTML = `
            <section class="liquid-glass rounded-3xl p-6 space-y-2">
                <h1 class="text-xl font-bold">BuJo Studio — Clean Core Ready</h1>
                <p class="text-sm opacity-75">Active view: <code>${s.currentView}</code> · Date: <code>${s.selectedDate}</code></p>
            </section>
        `;
    },
});

window.bujoHub = hub;
router.go(store.getState().currentView || 'daily');
