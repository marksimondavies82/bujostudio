// spreads/film-diary-spread.js
import { createSpreadContainer, acquireSpreadScrollLock } from '../js/spread-shell.js';

export function mount(el, ctx = {}) {
    const { body, destroy } = createSpreadContainer(el, {
        mode: 'title',
        value: 'Film Diary',
        useGlass: true,
    });
    const releaseScrollLock = acquireSpreadScrollLock(92);

    body.classList.add('bujo-film-collection');

    // Dedicated host inside the spread body so BuJoFilmDiary.mount() never wipes the header
    const host = document.createElement('div');
    host.id = 'bujo-film-diary-host';
    body.appendChild(host);

    // Hide Film Diary's old internal header while keeping its TMDb/deck/modals intact
    const style = document.createElement('style');
    style.textContent = `
        .bujo-film-collection {
            display: flex;
            flex-direction: column;
            height: 100%;
            min-height: 0;
            overflow: hidden;
        }
        .bujo-film-collection #bujo-film-diary-host > .bujo-card-header {
            display: none;
        }
        #bujo-film-diary-host,
        #bujo-film-deck-swipe,
        .bujo-carousel-viewport {
            display: flex;
            flex-direction: column;
            flex: 1;
            min-height: 0;
            width: 100%;
            overflow: hidden;
        }
        .bujo-carousel-track {
            display: flex;
            align-items: stretch;
            flex: 1;
            min-height: 0;
            width: 200%;
        }
        .bujo-carousel-panel {
            flex: 0 0 50%;
            width: 50%;
            min-width: 0;
            height: 100%;
            overflow: hidden;
            box-sizing: border-box;
        }
        .bujo-carousel-panel > .liquid-glass {
            width: 100%;
            height: 100%;
            overflow-y: auto;
            -webkit-overflow-scrolling: touch;
            overscroll-behavior: contain;
            box-sizing: border-box;
        }
        .fd-panel-list {
            display: flex;
            flex-direction: column;
            gap: 8px;
        }
        .fd-entry-panel {
            display: flex;
            align-items: center;
            gap: 10px;
            padding: 10px 12px;
            border-radius: 16px;
            background: var(--row-sheen), var(--row-base);
            border: 1px solid var(--row-border);
            box-shadow: var(--row-shadow);
            color: var(--text-primary);
            transition: transform 180ms cubic-bezier(0.22, 1, 0.36, 1), box-shadow 180ms ease;
        }
        .fd-entry-panel.is-dragging {
            opacity: 0.45;
            transform: scale(0.98);
        }
        .fd-entry-panel.is-drag-over {
            border-color: var(--accent, #0284c7);
            box-shadow: 0 0 0 2px color-mix(in srgb, var(--accent, #0284c7) 28%, transparent);
        }
        .fd-drag-handle {
            display: inline-flex;
            align-items: center;
            justify-content: center;
            width: 26px;
            height: 34px;
            border: none;
            border-radius: 10px;
            background: transparent;
            color: var(--text-secondary);
            font-weight: 800;
            letter-spacing: -2px;
            cursor: grab;
            touch-action: none;
            flex-shrink: 0;
        }
        .fd-drag-handle:active {
            cursor: grabbing;
        }
        .fd-ghost-card {
            position: fixed;
            z-index: 2147483020;
            pointer-events: none;
            display: flex;
            align-items: center;
            gap: 10px;
            padding: 10px 14px;
            border-radius: 16px;
            background: var(--surface-modal, rgba(15, 23, 42, 0.92));
            color: var(--text-primary, #f8fafc);
            border: 1px solid var(--row-border);
            box-shadow: 0 18px 40px rgba(15, 23, 42, 0.28);
            transform: translate3d(0, 0, 0) scale(1.03);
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
        releaseScrollLock();
        destroy();
    };
}
