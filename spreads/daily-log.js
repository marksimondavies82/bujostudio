import { mount as mountLegacyDailyLog } from '../../spreads/daily-log-spread.js';

export function mountDailyLogSpread(el, { store, hub } = {}) {
    const offCapture = hub?.on?.('capture:submit', ({ text, type = 'task', durationMin = 30 } = {}) => {
        const clean = String(text || '').trim();
        if (!clean) return;

        // Keep bujo_studio_v4_state in sync while letting the spread own its day bucket
        const st = store?.getState?.();
        if (st) {
            st.bullets = Array.isArray(st.bullets) ? st.bullets : [];
            st.bullets.unshift({
                id: `b_${Date.now()}`,
                date: st.selectedDate,
                type,
                status: 'open',
                text: clean,
                duration: durationMin,
            });
            store.save?.();
        }
    });

    const dockAdapter = {
        showUndo(label, onUndo, durationMs = 3000) {
            hub?.ports?.toast?.undo?.({ label, durationMs, onUndo });
        },
        showCelebrate(label) {
            hub?.ports?.toast?.show?.(label, 3000);
        },
        startTimer({ title, durationMin }) {
            hub?.ports?.timer?.start?.((Number(durationMin) || 30) * 60, title);
        },
    };

    const unmountInner = mountLegacyDailyLog(el, {
        hub,
        store,
        dock: dockAdapter,
        onStateChange: () => {
            store?.save?.({ emit: false });
        },
    });

    return () => {
        offCapture?.();
        unmountInner?.();
    };
}
