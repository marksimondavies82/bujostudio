import { hub } from './hub.js';
import { store } from './store.js';

export const SPREAD_META = [
    { id: 'daily', label: 'Daily Log', group: 'Core Planning' },
    { id: 'triage', label: 'Inbox Triage & Scan', group: 'Core Planning' },
    { id: 'projects', label: 'Projects', group: 'Core Planning' },
    { id: 'future', label: 'Future Log & Someday', group: 'Core Planning' },
    { id: 'habits', label: 'Habit & Mood', group: 'Reflection & Habits' },
    { id: 'insights', label: 'Review & Insights', group: 'Reflection & Habits' },
    { id: 'journal', label: 'Private Journal', group: 'Reflection & Habits' },
    { id: 'films', label: 'Film Diary', group: 'Media & Collections' },
    { id: 'books', label: 'Reading List', group: 'Media & Collections' },
    { id: 'collections', label: 'Collections', group: 'Media & Collections' },
];[cite: 1]

export function createRouter(container) {
    const modules = new Map();
    let activeId = null;
    let activeUnmount = null;

    function registerSpread(id, mod) {
        modules.set(id, mod);
    }

    function unmountCurrent() {
        if (typeof activeUnmount === 'function') {
            try { activeUnmount(); } catch {}
        }
        activeUnmount = null;
        activeId = null;
    }

    async function go(viewId, { date = null, force = false } = {}) {
        const targetId = modules.has(viewId) ? viewId : 'daily';
        const mod = modules.get(targetId);
        if (!container || !mod) return;

        const st = store.getState();
        const sameView = activeId === targetId && !force;
        if (date) st.selectedDate = date;
        st.currentView = targetId;
        store.save({ emit: false });

        if (!sameView) {
            unmountCurrent();
            container.innerHTML = '';
            activeId = targetId;
            const cleanup = await mod.mount?.(container, { store, hub, viewId: targetId });
            if (typeof cleanup === 'function') activeUnmount = cleanup;
        }

        hub.emit('route:change', { viewId: targetId, date: st.selectedDate });
    }

    hub.register('nav', {
        go: (viewId, opts) => go(viewId, opts),
        current: () => activeId || store.getState().currentView || 'daily',
    });

    return { registerSpread, go, unmountCurrent, meta: SPREAD_META };
}
