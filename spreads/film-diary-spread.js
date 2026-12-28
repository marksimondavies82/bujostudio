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

    const style = document.createElement('style');
    style.textContent = `
        .bujo-film-collection {
            position: relative;
            display: flex;
            flex-direction: column;
            height: 100%;
            min-height: 0;
            overflow: hidden;
        }
        .bujo-film-collection::before {
            content: "";
            position: fixed;
            inset: 0;
            z-index: -1;
            pointer-events: none;
            background: var(--bg-canvas, var(--bg-base, transparent));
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

        /* Panel lists & rows */
        .fd-panel-list {
            display: flex;
            flex-direction: column;
            gap: 8px;
        }
        .fd-entry-panel {
            position: relative;
            display: flex;
            align-items: center;
            gap: 10px;
            padding: 10px 12px;
            border-radius: 16px;
            background: var(--row-sheen), var(--row-base);
            border: 1px solid var(--row-border);
            box-shadow: var(--row-shadow);
            color: var(--text-primary);
            transition: transform 220ms cubic-bezier(0.22, 1, 0.36, 1), margin 220ms cubic-bezier(0.22, 1, 0.36, 1), opacity 180ms ease;
        }
        .fd-entry-panel.is-selected {
            border-color: var(--accent, #0284c7);
            box-shadow: 0 0 0 2px color-mix(in srgb, var(--accent, #0284c7) 32%, transparent), var(--row-shadow);
        }
        .fd-entry-panel.is-dragging {
            opacity: 0.35;
            transform: scale(0.98);
        }
        .fd-entry-panel.is-drag-over {
            border-color: var(--accent, #0284c7);
        }
        .fd-entry-panel.is-scoop-hover {
            border-color: var(--accent, #0284c7);
            background:
                linear-gradient(90deg, color-mix(in srgb, var(--accent, #0284c7) 26%, transparent) var(--scoop-progress, 0%), transparent var(--scoop-progress, 0%)),
                var(--row-sheen),
                var(--row-base);
        }
        .fd-entry-panel.is-scooped {
            border-color: var(--accent, #0284c7);
            opacity: 0.72;
        }

        /* Grid tiles with drag support */
        .fd-grid-wrap {
            display: grid;
            grid-template-columns: repeat(auto-fill, minmax(104px, 1fr));
            .fd-migrate-slot {
            display: flex;
            flex-direction: column;
            align-items: center;
            justify-content: center;
            gap: 6px;
            width: 100%;
            min-height: 76px;
            padding: 10px 8px;
            border-radius: 16px;
            border: 1px solid rgba(255, 255, 255, 0.14);
            background: rgba(255, 255, 255, 0.08);
            color: #f8fafc;
            font-size: 11px;
            font-weight: 700;
            text-align: center;
            line-height: 1.2;
            cursor: pointer;
        }
        .fd-migrate-slot.is-hover,
        .fd-migrate-slot:hover {
            border-color: rgba(255, 255, 255, 0.65);
            background: rgba(2, 132, 199, 0.42);
        }
        .fd-migrate-slot.is-danger.is-hover {
            background: rgba(225, 29, 72, 0.46);
        }
            gap: 10px;
        }
        .fd-grid-tile {
            position: relative;
            border-radius: 14px;
            overflow: hidden;
            cursor: pointer;
            aspect-ratio: 2 / 3;
            border: 1px solid var(--row-border);
            background: var(--row-base);
        }
        .fd-grid-tile.is-selected {
            box-shadow: 0 0 0 2px var(--accent, #0284c7);
        }
        .fd-grid-drag-btn {
            position: absolute;
            top: 6px;
            left: 6px;
            z-index: 2;
            width: 26px;
            height: 26px;
            border-radius: 999px;
            border: 1px solid rgba(255, 255, 255, 0.35);
            background: rgba(15, 23, 42, 0.72);
            color: #f8fafc;
            font-size: 11px;
            font-weight: 800;
            letter-spacing: -1.5px;
            cursor: grab;
            touch-action: none;
            display: inline-flex;
            align-items: center;
            justify-content: center;
        }
        .fd-grid-select-btn {
            position: absolute;
            top: 6px;
            right: 6px;
            z-index: 2;
            width: 24px;
            height: 24px;
            border-radius: 999px;
            border: 1px solid rgba(255, 255, 255, 0.45);
            background: rgba(15, 23, 42, 0.65);
            color: #f8fafc;
            font-size: 11px;
            font-weight: 800;
            cursor: pointer;
            display: inline-flex;
            align-items: center;
            justify-content: center;
        }
        .fd-grid-select-btn.is-selected {
            background: var(--accent, #0284c7);
            border-color: #fff;
        }

        /* Drag handle & selection toggle */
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
        .fd-select-btn {
            width: 24px;
            height: 24px;
            border-radius: 999px;
            border: 1px solid var(--surface-pill-border);
            background: var(--surface-pill);
            color: var(--text-primary);
            font-size: 11px;
            font-weight: 800;
            cursor: pointer;
            flex-shrink: 0;
            display: inline-flex;
            align-items: center;
            justify-content: center;
        }
        .fd-select-btn.is-selected {
            background: var(--accent, #0284c7);
            color: #fff;
            border-color: transparent;
        }

        /* Collections drawer & poster strip rows */
        .fd-collections-box {
            margin-bottom: 12px;
            border-radius: 18px;
            border: 1px solid var(--row-border);
            background: var(--row-sheen), var(--row-base);
            box-shadow: var(--row-shadow);
            overflow: hidden;
        }
        .fd-collections-toggle {
            width: 100%;
            display: flex;
            align-items: center;
            justify-content: space-between;
            padding: 10px 14px;
            border: none;
            background: transparent;
            color: var(--text-primary);
            font-size: 13px;
            font-weight: 800;
            cursor: pointer;
        }
        .fd-collections-body {
            padding: 0 10px 10px;
            display: flex;
            flex-direction: column;
            gap: 8px;
        }
        .fd-collection-row {
            border-radius: 16px;
            border: 1px solid var(--row-border);
            background: var(--surface-pill);
            overflow: hidden;
        }
        .fd-collection-summary {
            width: 100%;
            display: flex;
            flex-direction: column;
            gap: 8px;
            padding: 11px 12px;
            border: none;
            background: transparent;
            color: var(--text-primary);
            text-align: left;
            cursor: pointer;
        }
        .fd-collection-head {
            display: flex;
            align-items: center;
            justify-content: space-between;
            gap: 8px;
            width: 100%;
        }
        .fd-collection-posters {
            display: flex;
            align-items: center;
            gap: 6px;
            overflow-x: auto;
            padding-bottom: 2px;
        }
        .fd-collection-poster {
            width: 34px;
            height: 50px;
            border-radius: 7px;
            object-fit: cover;
            flex-shrink: 0;
            border: 1px solid rgba(255, 255, 255, 0.25);
        }
        .fd-collection-poster-fallback {
            width: 34px;
            height: 50px;
            border-radius: 7px;
            flex-shrink: 0;
            display: inline-flex;
            align-items: center;
            justify-content: center;
            font-size: 13px;
            background: rgba(15, 23, 42, 0.16);
        }
        .fd-collection-items {
            padding: 0 8px 8px;
            display: flex;
            flex-direction: column;
            gap: 6px;
        }

        /* Edge glows & left migration tray */
        .fd-edge-glow {
            position: fixed;
            top: 0;
            bottom: 0;
            width: 44px;
            pointer-events: none;
            opacity: 0;
            z-index: 2147482950;
            transition: opacity 160ms ease;
        }
        .fd-edge-glow.is-left {
            left: 0;
            background: linear-gradient(90deg, color-mix(in srgb, var(--accent, #0284c7) 42%, transparent), transparent);
        }
        .fd-edge-glow.is-right {
            right: 0;
            background: linear-gradient(270deg, rgba(16, 185, 129, 0.42), transparent);
        }
        .fd-edge-glow.is-active {
            opacity: 1;
        }
.fd-migrate-tray {
    position: fixed !important;
    left: 50% !important;
    top: 50% !important;
    right: auto !important;
    bottom: auto !important;
    transform: translate(-50%, -50%) !important;
    z-index: 2147483060 !important;
    width: min(320px, calc(100vw - 32px)) !important;
    padding: 0 !important;
    background: transparent !important;
    border: none !important;
    box-shadow: none !important;
    backdrop-filter: none !important;
    -webkit-backdrop-filter: none !important;
    display: grid !important;
    grid-template-columns: repeat(2, minmax(0, 1fr)) !important;
    gap: 12px !important;
}
.fd-migrate-tray-header {
    grid-column: 1 / -1;
    text-align: center;
    font-size: 11px;
    font-weight: 800;
    letter-spacing: 0.06em;
    text-transform: uppercase;
    color: var(--text-secondary, #475569);
    margin-bottom: -2px;
}
.fd-migrate-slot {
    display: flex !important;
    flex-direction: column !important;
    align-items: center !important;
    justify-content: center !important;
    gap: 8px !important;
    min-height: 112px !important;
    padding: 14px 10px !important;
    border-radius: 24px !important;
    border: 1px solid rgba(255, 255, 255, 0.9) !important;
    background: rgba(255, 255, 255, 0.94) !important;
    color: #0f172a !important;
    font-size: 13px !important;
    font-weight: 700 !important;
    text-align: center !important;
    line-height: 1.2 !important;
    box-shadow: 0 16px 36px rgba(15, 23, 42, 0.16) !important;
    backdrop-filter: blur(18px) !important;
    -webkit-backdrop-filter: blur(18px) !important;
    cursor: pointer !important;
}
.fd-migrate-slot.is-hover,
.fd-migrate-slot:hover {
    border-color: var(--accent, #0284c7) !important;
    box-shadow: 0 0 0 3px color-mix(in srgb, var(--accent, #0284c7) 26%, transparent), 0 18px 40px rgba(15, 23, 42, 0.2) !important;
}
.fd-migrate-slot.is-danger.is-hover {
    border-color: #e11d48 !important;
    box-shadow: 0 0 0 3px rgba(225, 29, 72, 0.24), 0 18px 40px rgba(15, 23, 42, 0.2) !important;
}
.fd-migrate-footer {
    grid-column: 1 / -1;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 8px;
    margin-top: 2px;
}
.fd-migrate-more,
.fd-migrate-cancel {
    border: 1px solid rgba(255, 255, 255, 0.85);
    border-radius: 999px;
    font-weight: 700;
    cursor: pointer;
}
.fd-migrate-more {
    padding: 10px 22px;
    font-size: 13px;
    background: rgba(255, 255, 255, 0.94);
    color: #0f172a;
    box-shadow: 0 10px 24px rgba(15, 23, 42, 0.14);
}
.fd-migrate-cancel {
    padding: 6px 14px;
    font-size: 12px;
    background: rgba(148, 163, 184, 0.55);
    color: #0f172a;
}

/* Floating drag ghost (matches Daily Log's frosted card + stack feel) */
.fd-ghost-card {
    position: fixed;
    left: 0;
    top: 0;
    z-index: 2147483040;
    pointer-events: none;
    display: flex;
    align-items: center;
    gap: 10px;
    padding: 10px 14px;
    border-radius: 16px;
    background: rgba(255, 255, 255, 0.96);
    color: #0f172a;
    border: 1.5px solid rgba(56, 189, 248, 0.75);
    box-shadow: 0 14px 32px rgba(15, 23, 42, 0.16);
    will-change: transform;
}
        .fd-ghost-badge {
            margin-left: auto;
            padding: 2px 8px;
            border-radius: 999px;
            font-size: 11px;
            font-weight: 800;
            background: rgba(2, 132, 199, 0.85);
            color: #fff;
            flex-shrink: 0;
        }

        /* Chronological insert & parting animations */
        @keyframes fdPartAbove {
            0% { margin-top: 0; }
            45% { margin-top: 18px; }
            100% { margin-top: 0; }
        }
        @keyframes fdSettleIn {
            0% { opacity: 0; transform: translateY(-14px) scale(0.96); }
            100% { opacity: 1; transform: translateY(0) scale(1); }
        }
        .fd-anim-part {
            animation: fdPartAbove 460ms cubic-bezier(0.22, 1, 0.36, 1);
        }
        .fd-anim-arrive {
            animation: fdSettleIn 440ms cubic-bezier(0.22, 1, 0.36, 1);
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
