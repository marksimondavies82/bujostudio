export function createSpreadHeader({ mode = 'title', value = '', useGlass = false } = {}) {
    const header = document.createElement('header');
    header.className = `spread-header${useGlass ? ' is-glass' : ''}`;

    if (mode === 'date-only') {
        header.innerHTML = `<time class="spread-header__date">${value}</time>`;
    } else {
        header.innerHTML = `<h1 class="spread-header__title">${value}</h1>`;
    }

    // Use CSS scroll-driven animation when available; otherwise fall back to rAF scroll progress
    const supportsScrollTimeline =
        typeof CSS !== 'undefined' && CSS.supports?.('animation-timeline: scroll()');

    let onScroll = null;
    let rafId = 0;

    if (supportsScrollTimeline) {
        header.classList.add('is-scroll-fade');
    } else {
        const updateFade = () => {
            rafId = 0;
            const y = window.scrollY || document.documentElement.scrollTop || 0;
            // Start fading after 24px, fully faded by 150px
            const progress = Math.max(0, Math.min(1, (y - 24) / 126));
            header.style.setProperty('--header-fade', progress.toFixed(3));
        };

        onScroll = () => {
            if (!rafId) rafId = requestAnimationFrame(updateFade);
        };

        window.addEventListener('scroll', onScroll, { passive: true });
        updateFade();
    }

    return {
        el: header,
        destroy() {
            if (onScroll) window.removeEventListener('scroll', onScroll);
            if (rafId) cancelAnimationFrame(rafId);
        },
    };
}
