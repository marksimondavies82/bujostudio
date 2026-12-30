// js/spread-header.js
export function createSpreadHeader(opts = {}) {
    const mode = opts.mode || 'title';
    const value = opts.value || '';

    const el = document.createElement('header');
    el.className = 'spread-header';
    if (opts.useGlass !== false) el.classList.add('is-glass');
    el.dataset.mode = mode;

    el.innerHTML = mode === 'date-only'
        ? `<div class="spread-header__date">${value}</div>`
        : `<h1 class="spread-header__title">${value}</h1>`;

    let scrollParent = null;

const onScroll = () => {
        if (!scrollParent && el.parentElement) {
            scrollParent = el.parentElement.closest('[data-scroll-root], main, .app-scroll');
            scrollParent?.addEventListener('scroll', onScroll, { passive: true });
        }
        const y = Math.max(
            window.scrollY || document.documentElement.scrollTop || 0,
            scrollParent ? scrollParent.scrollTop : 0
        );
        const fade = Math.max(0, Math.min(1, y / 120));
        el.style.setProperty('--header-fade', fade.toFixed(3));
        el.style.setProperty('--header-visibility', fade >= 0.999 ? 'hidden' : 'visible');
    };

    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });

return {
        el,
        setValue(nextValue) {
            const target = el.querySelector('.spread-header__date, .spread-header__title');
            if (target) target.textContent = nextValue ?? '';
        },
        destroy() {
            window.removeEventListener('scroll', onScroll);
            scrollParent?.removeEventListener('scroll', onScroll);
            el.remove();
        },
    };
}

// Optional fallback for classic scripts
window.BuJoUI = Object.assign({}, window.BuJoUI, { createSpreadHeader });
