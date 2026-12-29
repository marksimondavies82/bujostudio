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
            overscroll-behavior: none;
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
            position: relative;
            z-index: 20;
            display: flex !important;
            align-items: center;
            justify-content: flex-end;
            margin: -52px 0 12px;
            height: 36px;
            pointer-events: none;
        }
        .bujo-film-collection #bujo-film-diary-host > .bujo-card-header > * {
            pointer-events: auto;
        }
        .fd-orb-plus-btn {
            width: 36px;
            height: 36px;
            padding: 0;
            border-radius: 999px;
            border: 1px solid var(--surface-pill-border, rgba(255, 255, 255, 0.75));
            background: var(--surface-pill, rgba(255, 255, 255, 0.85));
            color: var(--text-primary, #0f172a);
            box-shadow: 0 8px 20px rgba(15, 23, 42, 0.12);
            backdrop-filter: blur(14px);
            -webkit-backdrop-filter: blur(14px);
            display: inline-flex;
            align-items: center;
            justify-content: center;
            cursor: pointer;
            flex-shrink: 0;
        }
        .fd-tabs-wrap {
            display: flex;
            justify-content: flex-start;
            margin-bottom: 12px;
        }
        .fd-tabs {
            display: inline-flex !important;
            width: fit-content !important;
            max-width: 100%;
            margin: 0 !important;
        }
        .fd-tabs .fd-tab {
            flex: 0 0 auto;
            white-space: nowrap;
        }

        #bujo-film-diary-host,
        #bujo-film-deck-swipe {
            display: flex;
            flex-direction: column;
            flex: 1 1 auto;
            min-height: 0;
            width: 100%;
            overflow: hidden;
        }
        .bujo-carousel-viewport {
            position: relative;
            flex: 1 1 auto;
            min-height: 0;
            width: 100%;
            overflow-x: hidden;
            overflow-y: hidden;
            touch-action: pan-y pinch-zoom;
        }
        .bujo-carousel-track {
            display: flex;
            align-items: flex-start;
            height: 100%;
            width: 200%;
            transition: transform 280ms cubic-bezier(0.22, 1, 0.36, 1);
        }
        .bujo-carousel-panel {
            flex: 0 0 50%;
            width: 50%;
            height: 100%;
            min-height: 0;
            overflow-y: auto;
            overflow-x: hidden;
            -webkit-overflow-scrolling: touch;
            overscroll-behavior: contain;
            box-sizing: border-box;
        }
        .bujo-carousel-panel > .liquid-glass {
            width: 100%;
            min-height: 100%;
            height: auto;
            overflow: visible;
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
        .fd-collection-row.is-drop-target {
            outline: 2px solid rgba(2, 132, 199, 0.75);
            box-shadow: 0 0 0 4px rgba(56, 189, 248, 0.22);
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

        /* Edge glows & migration tray */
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
        #fd-migrate-tray-portal {
            position: fixed;
            inset: 0;
            z-index: 2147483045;
            pointer-events: none;
        }
        .fd-migrate-backdrop {
            position: fixed;
            inset: 0;
            background: rgba(241, 245, 249, 0.36);
            backdrop-filter: blur(8px) saturate(140%);
            -webkit-backdrop-filter: blur(8px) saturate(140%);
            pointer-events: auto;
        }
        .fd-migrate-tray {
            position: fixed !important;
            left: 50% !important;
            top: 50% !important;
            right: auto !important;
            bottom: auto !important;
            transform: translate(-50%, -50%) !important;
            z-index: 2147483048 !important;
            width: min(340px, calc(100vw - 32px)) !important;
            padding: 0 !important;
            background: transparent !important;
            border: none !important;
            box-shadow: none !important;
            backdrop-filter: none !important;
            -webkit-backdrop-filter: none !important;
            display: grid !important;
            grid-template-columns: repeat(2, minmax(0, 1fr)) !important;
            gap: 12px !important;
            pointer-events: auto;
        }
        .fd-migrate-tray-header {
            grid-column: 1 / -1;
            text-align: center;
            font-size: 11px;
            font-weight: 800;
            letter-spacing: 0.06em;
            text-transform: uppercase;
            color: #0f172a;
            background: rgba(255, 255, 255, 0.88);
            border: 1px solid rgba(255, 255, 255, 0.95);
            border-radius: 999px;
            padding: 5px 12px;
            justify-self: center;
            box-shadow: 0 6px 18px rgba(15, 23, 42, 0.12);
        }
        .fd-migrate-slot {
            display: flex !important;
            flex-direction: column !important;
            align-items: center !important;
            justify-content: center !important;
            gap: 8px !important;
            min-height: 116px !important;
            padding: 12px 10px !important;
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
            transition: transform 160ms ease, box-shadow 160ms ease, border-color 160ms ease;
        }
        .fd-migrate-slot.is-hover,
        .fd-migrate-slot:hover {
            border-color: var(--accent, #0284c7) !important;
            transform: scale(1.03) !important;
            box-shadow: 0 0 0 3px color-mix(in srgb, var(--accent, #0284c7) 26%, transparent), 0 18px 40px rgba(15, 23, 42, 0.2) !important;
        }
        .fd-migrate-slot.is-danger.is-hover {
            border-color: #e11d48 !important;
            box-shadow: 0 0 0 3px rgba(225, 29, 72, 0.24), 0 18px 40px rgba(15, 23, 42, 0.2) !important;
        }
        .fd-migrate-inline-panel {
            width: 100%;
            display: flex;
            flex-direction: column;
            gap: 6px;
            margin-top: 2px;
        }
        .fd-migrate-inline-input {
            width: 100%;
            padding: 6px 8px;
            border-radius: 10px;
            border: 1px solid rgba(15, 23, 42, 0.18);
            background: rgba(255, 255, 255, 0.96);
            color: #0f172a;
            font-size: 11px;
            font-weight: 600;
            box-sizing: border-box;
        }
        .fd-migrate-inline-actions {
            display: flex;
            gap: 4px;
            justify-content: center;
        }
        .fd-migrate-inline-btn {
            border: none;
            border-radius: 999px;
            padding: 4px 9px;
            font-size: 10px;
            font-weight: 800;
            cursor: pointer;
        }
        .fd-migrate-inline-btn.is-confirm {
            background: #0f172a;
            color: #fff;
        }
        .fd-migrate-inline-btn.is-cancel {
            background: rgba(15, 23, 42, 0.12);
            color: #0f172a;
        }
        .fd-migrate-footer {
            grid-column: 1 / -1;
            display: flex;
            flex-direction: column;
            align-items: center;
            gap: 8px;
            margin-top: 4px;
        }
        .fd-migrate-cancel {
            border: 1px solid rgba(255, 255, 255, 0.85);
            border-radius: 999px;
            padding: 8px 18px;
            font-size: 12px;
            font-weight: 700;
            background: rgba(255, 255, 255, 0.86);
            color: #0f172a;
            box-shadow: 0 8px 20px rgba(15, 23, 42, 0.12);
            backdrop-filter: blur(14px);
            -webkit-backdrop-filter: blur(14px);
            cursor: pointer;
        }

        /* Floating drag ghost */
        .fd-ghost-card {
            position: fixed;
            left: 0;
            top: 0;
            z-index: 2147483068;
            pointer-events: none;
            display: flex;
            align-items: center;
            gap: 10px;
            padding: 10px 14px;
            border-radius: 18px;
            background: linear-gradient(155deg, rgba(255, 255, 255, 0.96), rgba(248, 250, 252, 0.9));
            color: #0f172a;
            border: 1.5px solid rgba(56, 189, 248, 0.8);
            box-shadow: 0 18px 38px rgba(15, 23, 42, 0.22);
            backdrop-filter: blur(18px);
            -webkit-backdrop-filter: blur(18px);
            transform-style: preserve-3d;
            opacity: 1;
            will-change: transform, opacity;
        }
        .fd-ghost-card.is-sinking-drop {
            transition: transform 240ms cubic-bezier(0.22, 1, 0.36, 1), opacity 220ms ease;
            transform: var(--drop-transform, translate3d(0, 0, 0) scale(0.55)) !important;
            opacity: 0;
        }
        .fd-ghost-card.is-stacked::before,
        .fd-ghost-card.is-stacked::after {
            content: "";
            position: absolute;
            inset: 0;
            border-radius: inherit;
            background: linear-gradient(155deg, rgba(255, 255, 255, 0.82), rgba(241, 245, 249, 0.72));
            border: 1px solid rgba(255, 255, 255, 0.82);
            box-shadow: 0 10px 24px rgba(15, 23, 42, 0.12);
            z-index: -1;
            pointer-events: none;
        }
        .fd-ghost-card.is-stacked::before {
            transform: translate(5px, 6px) rotate(1.4deg);
        }
        .fd-ghost-card.is-stacked::after {
            transform: translate(10px, 12px) rotate(2.8deg);
            opacity: calc(min(1, var(--stack-extra, 1)));
        }
        .fd-ghost-badge {
            margin-left: auto;
            padding: 3px 9px;
            border-radius: 999px;
            font-size: 11px;
            font-weight: 800;
            background: rgba(2, 132, 199, 0.14);
            color: #0369a1;
            border: 1px solid rgba(2, 132, 199, 0.28);
            flex-shrink: 0;
        }

        /* Drag-to-Watched square overlay */
        @keyframes fdBackdropFadeIn {
            from { opacity: 0; }
            to   { opacity: 1; }
        }
        .fd-watched-drop-overlay {
            position: fixed;
            inset: 0;
            z-index: 2147483055;
            display: flex;
            flex-direction: column;
            align-items: center;
            justify-content: center;
            gap: 14px;
            background: rgba(241, 245, 249, 0.34);
            backdrop-filter: blur(7px) saturate(135%);
            -webkit-backdrop-filter: blur(7px) saturate(130%);
            pointer-events: none;
            animation: fdBackdropFadeIn 260ms ease forwards;
        }
        .fd-watched-drop-square {
            width: 168px;
            height: 168px;
            border-radius: 28px;
            display: flex;
            flex-direction: column;
            align-items: center;
            justify-content: center;
            gap: 8px;
            background: rgba(255, 255, 255, 0.92);
            color: #0f172a;
            border: 2px solid rgba(16, 185, 129, 0.65);
            box-shadow: 0 22px 54px rgba(15, 23, 42, 0.2);
            font-size: 14px;
            font-weight: 800;
            text-align: center;
            transition: transform 180ms ease, box-shadow 180ms ease;
        }
        .fd-watched-drop-square.is-armed {
            transform: scale(1.06);
            box-shadow: 0 0 0 5px rgba(16, 185, 129, 0.24), 0 26px 60px rgba(15, 23, 42, 0.25);
        }

        /* Unified morphing rating card */
        @keyframes fdCardExtendOpen {
            0% {
                opacity: 0.92;
                transform: translate3d(0, 18px, 0) scale(0.95);
            }
            100% {
                opacity: 1;
                transform: translate3d(0, 0, 0) scale(1);
            }
        }
        @keyframes fdCardPeelDrop {
            0% {
                opacity: 1;
                transform: translate3d(0, 0, 0) rotate(0deg) scale(1);
            }
            42% {
                opacity: 1;
                transform: translate3d(28px, 24px, 0) rotate(3.5deg) scale(0.96);
            }
            100% {
                opacity: 0;
                transform: translate3d(0, 150px, 0) rotate(0deg) scale(0.76);
            }
        }
        .fd-stack-stage {
            position: relative;
            width: 100%;
            max-width: 360px;
        }
        .fd-stack-underlay {
            position: absolute;
            left: 10px;
            right: 10px;
            bottom: -10px;
            z-index: 1;
            border-radius: 24px;
            padding: 12px 14px;
            background: rgba(255, 255, 255, 0.88);
            border: 1px solid rgba(15, 23, 42, 0.12);
            box-shadow: 0 12px 28px rgba(15, 23, 42, 0.14);
            color: #0f172a;
            transform: scale(0.96);
            opacity: 0.78;
            pointer-events: none;
        }
        .fd-rating-morph-card {
            position: relative;
            z-index: 3;
            width: 100%;
            border-radius: 24px;
            padding: 14px 16px;
            background: linear-gradient(155deg, rgba(255, 255, 255, 0.97), rgba(241, 245, 249, 0.92));
            border: 1.5px solid rgba(255, 255, 255, 0.98);
            box-shadow: 0 24px 60px rgba(15, 23, 42, 0.26);
            color: #0f172a;
            animation: fdCardExtendOpen 260ms cubic-bezier(0.22, 1, 0.36, 1) both;
        }
        .fd-rating-drawer {
            overflow: hidden;
            max-height: 420px;
            opacity: 1;
            transition: max-height 240ms cubic-bezier(0.22, 1, 0.36, 1), opacity 180ms ease, margin-top 240ms ease;
        }
        .fd-rating-morph-card.is-collapsing .fd-rating-drawer {
            max-height: 0;
            opacity: 0;
            margin-top: 0;
            pointer-events: none;
        }
        .fd-rating-morph-card.is-dropping {
            z-index: 2;
            animation: fdCardPeelDrop 420ms cubic-bezier(0.22, 1, 0.36, 1) forwards;
            pointer-events: none;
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
