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

import { mountDailyLogSpread } from './spreads/daily-log.js';

router.registerSpread('daily', {
    mount: (el, ctx) => mountDailyLogSpread(el, ctx),
});

window.bujoHub = hub;
router.go(store.getState().currentView || 'daily');
