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
    const ACCORDION_GROUPS = [
        { key: 'core-planning', label: 'Core Planning', match: /future|month|week|project|triage|backlog|plan/i },
        { key: 'reflection-habits', label: 'Reflection and Habits', match: /habit|reflect|journal|mood|review|insight|check/i },
        { key: 'media-collections', label: 'Media and Collections', match: /film|movie|book|media|collect|joy|watch|read/i },
        { key: 'settings', label: 'Settings', match: /setting|pref|config|api|sync|export|theme|account/i },
    ];

    let activeAccordionKey = null;
    let isUpgrading = false;

    function bindAccordionClicks(container) {
        if (!container || container.dataset.bujoAccordionBound === '1') return;
        container.dataset.bujoAccordionBound = '1';

        container.addEventListener('click', (ev) => {
            const trigger = ev.target.closest('.index-section-trigger');
            if (!trigger) return;
            ev.preventDefault();
            ev.stopPropagation();

            const section = trigger.closest('.index-section');
            if (!section) return;

            const willOpen = !section.classList.contains('is-open');
            container.querySelectorAll('.index-section.is-open').forEach((openSec) => {
                if (openSec !== section) {
                    openSec.classList.remove('is-open');
                    openSec.querySelector('.index-section-trigger')?.setAttribute('aria-expanded', 'false');
                }
            });

            section.classList.toggle('is-open', willOpen);
            trigger.setAttribute('aria-expanded', String(willOpen));
            activeAccordionKey = willOpen ? section.dataset.section : null;
        });
    }

    function buildSectionElement(group, rows) {
        const isOpen = activeAccordionKey === group.key;
        const section = document.createElement('div');
        section.className = `index-section${isOpen ? ' is-open' : ''}`;
        section.dataset.section = group.key;

        const trigger = document.createElement('button');
        trigger.type = 'button';
        trigger.className = 'index-section-trigger';
        trigger.setAttribute('aria-expanded', String(isOpen));
        trigger.innerHTML = `<span>${group.label}</span><span class="index-section-chevron" aria-hidden="true">⌄</span>`;

        const drawer = document.createElement('div');
        drawer.className = 'index-section-drawer';

        const inner = document.createElement('div');
        inner.className = 'index-section-inner';

        const itemsWrap = document.createElement('div');
        itemsWrap.className = 'index-section-items';
        rows.forEach((row) => itemsWrap.appendChild(row));

        inner.appendChild(itemsWrap);
        drawer.appendChild(inner);
        section.append(trigger, drawer);
        return section;
    }

    function upgradePanel(panel) {
        if (!panel || panel.dataset.accordionUpgraded === '1' || panel.querySelector('.index-accordion')) return;
        const rows = [...panel.querySelectorAll('.menu-item-row')].filter(
            (el) => !el.closest('.index-section-trigger')
        );
        if (rows.length < 3) return;

        let dailyRow = null;
        const buckets = new Map(ACCORDION_GROUPS.map((g) => [g.key, []]));

        rows.forEach((row) => {
            const label = (row.textContent || '').trim();
            if (!dailyRow && /\bdaily\s*log\b/i.test(label)) {
                dailyRow = row;
                return;
            }
            const hit = ACCORDION_GROUPS.find((g) => g.match.test(label));
            buckets.get(hit ? hit.key : 'core-planning').push(row);
        });

        const frag = document.createDocumentFragment();
        if (dailyRow) {
            dailyRow.classList.add('is-active');
            const pinned = document.createElement('div');
            pinned.className = 'index-pinned-daily';
            pinned.appendChild(dailyRow);
            frag.appendChild(pinned);
        }

        const accordion = document.createElement('div');
        accordion.className = 'index-accordion';
        ACCORDION_GROUPS.forEach((group) => {
            const groupRows = buckets.get(group.key) || [];
            if (groupRows.length) accordion.appendChild(buildSectionElement(group, groupRows));
        });

        frag.appendChild(accordion);
        isUpgrading = true;
        panel.dataset.accordionUpgraded = '1';
        panel.replaceChildren(frag);
        bindAccordionClicks(accordion);
        queueMicrotask(() => { isUpgrading = false; });
    }

    const observer = new MutationObserver(() => {
        if (isUpgrading) return;
        document.querySelectorAll('.island-panel-body').forEach(upgradePanel);
    });

    const start = () => {
        document.querySelectorAll('.island-panel-body').forEach(upgradePanel);
        observer.observe(document.body || document.documentElement, { childList: true, subtree: true });
    };

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', start, { once: true });
    } else {
        start();
    }
})();



if (document.readyState === 'loading') {
    window.addEventListener('DOMContentLoaded', () => app.init());
} else {
    app.init();
}
