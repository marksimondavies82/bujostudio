// spreads/film-diary-spread.js
import { createSpreadContainer } from '../js/spread-shell.js';

export function mount(el, ctx = {}) {
    const { body, destroy } = createSpreadContainer(el, {
        mode: 'title',
        value: 'Film Diary',
        useGlass: true,
    });

    body.classList.add('bujo-film-collection');

    // Dedicated host inside the spread body so BuJoFilmDiary.mount() never wipes the header
    const host = document.createElement('div');
    host.id = 'bujo-film-diary-host';
    body.appendChild(host);

    // Hide Film Diary's old internal header while keeping its TMDb/deck/modals intact
    const style = document.createElement('style');
    style.textContent = `
        .bujo-film-collection #bujo-film-diary-host > .bujo-card-header {
            display: none;
        }
        /* Keep the existing dark poster detail modal isolated from light/dark page tokens */
        #bujo-film-modal-portal {
            color-scheme: dark;
        }
    `;
    body.appendChild(style);

    const options = {
        ...(ctx.filmDiaryOptions || {}),
        onSave: (films) => {
            ctx.filmDiaryOptions?.onSave?.(films);
            ctx.onSave?.(films);
        },
    };

    if (window.BuJoFilmDiary && typeof window.BuJoFilmDiary.mount === 'function') {
        window.BuJoFilmDiary.mount(host, options);
    }

    return () => {
        window.BuJoFilmDiary?.closeFilmModal?.();
        window.BuJoFilmDiary?.closeWatchlistMenu?.();
        host.innerHTML = '';
        destroy();
    };
}
/* Fix hardcoded header colors for dark-theme compatibility */
.bujo-card-title {
    color: var(--text-primary);
}
.bujo-card-subtitle {
    color: var(--text-secondary);
}

/* Match Film Diary entries to Daily Log rows */
#bujo-film-diary-host :is(.fd-entry, .fd-row, .fd-card, .film-entry, .film-row, [data-film-entry]) {
    display: flex;
    align-items: center;
    gap: 12px;
    padding: 10px 12px;
    border-radius: 16px;
    background: var(--row-sheen), var(--row-base);
    border: 1px solid var(--row-border);
    box-shadow: var(--row-shadow);
    color: var(--text-primary);
}

#bujo-film-diary-host :is(.fd-entry, .fd-row, .fd-card, .film-entry, .film-row, [data-film-entry]):hover {
    background: var(--row-sheen), color-mix(in srgb, var(--surface-pill-hover) 65%, var(--row-base));
}
