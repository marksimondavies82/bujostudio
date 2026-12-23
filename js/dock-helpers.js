(() => {
    const POPUP_IDS = ['popup-index', 'popup-focus', 'popup-capture', 'popup-tools', 'popup-voice'];
    let lockedScrollY = 0;
    let isLocked = false;

    const isSheetOpen = (id) => {
        const el = document.getElementById(id);
        if (!el || el.hidden || el.getAttribute('aria-hidden') === 'true' || el.classList.contains('hidden')) return false;
        const s = getComputedStyle(el);
        if (s.display === 'none' || s.visibility === 'hidden' || s.pointerEvents === 'none' || parseFloat(s.opacity || '0') <= 0.1) return false;
        const r = el.getBoundingClientRect();
        return r.width > 20 && r.height > 20 && r.bottom > 0 && r.top < window.innerHeight;
    };

    const applyLock = (shouldLock) => {
        const html = document.documentElement;
        const body = document.body;
        if (shouldLock && !isLocked) {
            lockedScrollY = window.scrollY || window.pageYOffset || 0;
            isLocked = true;
            html.classList.add('dock-popup-open');
            body.classList.add('dock-popup-open');
            body.style.top = `-${lockedScrollY}px`;
        } else if (!shouldLock && isLocked) {
            const restoreY = lockedScrollY;
            isLocked = false;
            html.classList.remove('dock-popup-open');
            body.classList.remove('dock-popup-open');
            body.style.top = '';
            window.scrollTo(0, restoreY);
        }
    };

    const syncDockScrollLock = () => applyLock(POPUP_IDS.some(isSheetOpen));
    ['click', 'touchend', 'pointerup', 'keydown', 'transitionend', 'hashchange', 'popstate'].forEach((evt) => {
        document.addEventListener(evt, () => {
            syncDockScrollLock();
            requestAnimationFrame(syncDockScrollLock);
            setTimeout(syncDockScrollLock, 350);
        }, { passive: true });
    });
    window.addEventListener('load', syncDockScrollLock);
    syncDockScrollLock();
})();

(() => {
    const api = window.BuJoFilmDiary;
    if (!api || typeof api.addCandidateToWatchlist !== 'function' || api._watchlistWrapped) return;
    const orig = api.addCandidateToWatchlist.bind(api);
    api.addCandidateToWatchlist = (payload) => {
        let normalized = payload;
        if (typeof payload === 'string') {
            const txt = document.createElement('textarea');
            txt.innerHTML = payload;
            const decoded = txt.value;
            try { normalized = JSON.parse(decoded); } catch { normalized = decoded; }
        }
        return orig(normalized);
    };
    api._watchlistWrapped = true;
})();

(() => {
    const api = window.BuJoFilmDiary;
    if (!api || typeof api.addCandidateToWatchlist !== 'function' || api._watchlistWrapped) return;
    const orig = api.addCandidateToWatchlist.bind(api);
    api.addCandidateToWatchlist = (payload) => {
        let normalized = payload;
        if (typeof payload === 'string') {
            const txt = document.createElement('textarea');
            txt.innerHTML = payload;
            const decoded = txt.value;
            try { normalized = JSON.parse(decoded); } catch { normalized = decoded; }
        }
        return orig(normalized);
    };
    api._watchlistWrapped = true;
})();

if (document.readyState === 'loading') {
    window.addEventListener('DOMContentLoaded', () => app.init());
} else {
    app.init();
}

if (document.readyState === 'loading') {
    window.addEventListener('DOMContentLoaded', () => app.init());
} else {
    app.init();
}
