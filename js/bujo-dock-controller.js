(() => {
    const PRESETS = [
        { id: 'aurora', label: 'Aurora Mesh' },
        { id: 'dotgrid', label: 'Dot-Grid Mist' },
        { id: 'topo', label: 'Topographic' },
        { id: 'dusk', label: 'Nocturne Dusk' },
    ];

    // Keep Film Diary watchlist payloads normalized across legacy/JSON strings
    const wrapFilmDiaryWatchlist = () => {
        const fdApi = window.BuJoFilmDiary;
        if (!fdApi || typeof fdApi.addCandidateToWatchlist !== 'function' || fdApi._watchlistWrapped) {
            return;
        }
        const orig = fdApi.addCandidateToWatchlist.bind(fdApi);
        fdApi.addCandidateToWatchlist = (payload) => {
            let normalized = payload;
            if (typeof payload === 'string') {
                const ta = document.createElement('textarea');
                ta.innerHTML = payload;
                try {
                    normalized = JSON.parse(ta.value);
                } catch (_) {
                    normalized = ta.value;
                }
            }
            return orig(normalized);
        };
        fdApi._watchlistWrapped = true;
    };

    let focusRaf = null;
    let focusEndMs = 0;
    let focusTotalMs = 0;
    let focusPausedMs = 0;

    const setLiquidScale = (ratio) => {
        const fill = document.getElementById('di-liquid-fill');
        if (!fill) return;
        const clamped = Math.max(0, Math.min(1, Number(ratio) || 0));
        fill.style.transform = `scaleX(${clamped.toFixed(4)})`;
    };

    const stopFocusRaf = () => {
        if (focusRaf !== null) {
            cancelAnimationFrame(focusRaf);
            focusRaf = null;
        }
    };

    const tickFocusRaf = (now) => {
       const timer = (typeof app !== 'undefined') ? app.diTimer : null;
        if (!timer || !timer.active) {
            setLiquidScale(0);
            focusRaf = null;
            return;
        }

        if (timer.paused) {
            setLiquidScale(focusTotalMs > 0 ? focusPausedMs / focusTotalMs : 0);
            focusRaf = requestAnimationFrame(tickFocusRaf);
            return;
        }

        const rem = Math.max(0, focusEndMs - now);
        setLiquidScale(focusTotalMs > 0 ? rem / focusTotalMs : 0);

        if (rem > 0) {
            focusRaf = requestAnimationFrame(tickFocusRaf);
        } else {
            focusRaf = null;
        }
    };

    const ensureLiquidLayer = (island) => {
        if (!island || document.getElementById('di-liquid-fill')) return;
        const layer = document.createElement('div');
        layer.className = 'di-liquid-layer';
        layer.setAttribute('aria-hidden', 'true');
        layer.innerHTML = '<div id="di-liquid-fill" class="di-liquid-fill"></div>';
        island.prepend(layer);
    };

    const syncDockScrollLock = () => {
        const backdrop = document.getElementById('menu-backdrop');
        const island = document.getElementById('dynamic-island');
        const isOpen = Boolean(
            (backdrop && !backdrop.classList.contains('is-hidden')) ||
            island?.classList.contains('mode-menu') ||
            island?.classList.contains('mode-timer-card')
        );
        document.documentElement.classList.toggle('dock-sheet-open', isOpen);
        document.body.classList.toggle('dock-sheet-open', isOpen);
    };

    const syncSlider = (slider) => {
        if (!slider) return;
        const thumb = slider.querySelector('.di-dock-slider-thumb');
        const active = slider.querySelector('button.is-active, button[aria-selected="true"]');
        if (!thumb || !active) return;

        const width = active.offsetWidth;
        if (width === 0) return;

        thumb.style.width = `${width}px`;
        thumb.style.transform = `translate3d(${active.offsetLeft}px, 0, 0)`;
    };

    const syncAllSliders = () => {
        requestAnimationFrame(() => {
            document.querySelectorAll('.di-dock-slider').forEach(syncSlider);
        });
    };

    const bindSliderEvents = () => {
        if (window._bujoSliderEventsBound) return;
        window._bujoSliderEventsBound = true;

        document.addEventListener('click', (e) => {
            const slider = e.target.closest?.('.di-dock-slider');
            if (slider) {
                requestAnimationFrame(() => syncSlider(slider));
            }
        });

        window.addEventListener('resize', syncAllSliders);
        document.fonts?.ready?.then(syncAllSliders);
    };

    const installController = () => {
        wrapFilmDiaryWatchlist();
        bindSliderEvents();

        if (typeof app === 'undefined') return;
const appRef = app;

        if (typeof appRef.startDiTimer === 'function' && !appRef.startDiTimer._controllerWrapped) {
            const origStartTimer = appRef.startDiTimer.bind(appRef);
            const wrappedStartTimer = (secs, title, isRoutine = false, opts = {}) => {
                const res = origStartTimer(secs, title, isRoutine, opts);
                stopFocusRaf();
                focusTotalMs = Math.max(1, Number(secs) || 1) * 1000;
                focusPausedMs = focusTotalMs;
                focusEndMs = performance.now() + focusTotalMs;
                focusRaf = requestAnimationFrame(tickFocusRaf);
                return res;
            };
            wrappedStartTimer._controllerWrapped = true;
            appRef.startDiTimer = wrappedStartTimer;
        }

        if (typeof appRef.stopDiTimer === 'function' && !appRef.stopDiTimer._controllerWrapped) {
            const origStopTimer = appRef.stopDiTimer.bind(appRef);
            const wrappedStopTimer = (...args) => {
                stopFocusRaf();
                setLiquidScale(0);
                return origStopTimer(...args);
            };
            wrappedStopTimer._controllerWrapped = true;
            appRef.stopDiTimer = wrappedStopTimer;
        }

        if (typeof appRef.syncDynamicIsland === 'function' && !appRef.syncDynamicIsland._controllerWrapped) {
            const origSync = appRef.syncDynamicIsland.bind(appRef);
            const wrappedSync = (animate = false) => {
                const island = document.getElementById('dynamic-island');
                ensureLiquidLayer(island);

                const res = origSync(animate);

                if (appRef.diTimer?.active && appRef.diTimer.paused) {
                    focusPausedMs = Math.max(0, (Number(appRef.diTimer.sec) || 0) * 1000);
                } else if (appRef.diTimer?.active && focusRaf === null) {
                    focusTotalMs = Math.max(1, (Number(appRef.diTimer.total) || 1) * 1000);
                    focusEndMs = performance.now() + Math.max(0, (Number(appRef.diTimer.sec) || 0) * 1000);
                    focusRaf = requestAnimationFrame(tickFocusRaf);
                }

                syncDockScrollLock();
                syncAllSliders();
                return res;
            };
            wrappedSync._controllerWrapped = true;
            appRef.syncDynamicIsland = wrappedSync;
        }

        appRef.getMockupPresets = () => PRESETS;

        // Ensure liquid layer & scroll lock match if Dynamic Island already mounted
        ensureLiquidLayer(document.getElementById('dynamic-island'));
        syncDockScrollLock();
        syncAllSliders();

        // Single guarded initialization trigger
        if (!window._bujoInitTriggered && typeof appRef.init === 'function') {
            window._bujoInitTriggered = true;
            appRef.init();
        }
    };

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', installController, { once: true });
    } else {
        installController();
    }
})();
