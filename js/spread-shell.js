// spreadsheet.js (spread shell + shared UI icons)
import { createSpreadHeader as createSpreadHeaderMod } from './spread-header.js';

export const BUJO_ICONS = {
    pin:      '<svg class="bujo-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" d="M12 3v7m4-7H8l1 7-2 3h10l-2-3 1-7z"/></svg>',
    daily:    '<svg class="bujo-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor"><circle cx="12" cy="12" r="4"/><path stroke-linecap="round" d="M12 3v2m0 14v2M4.9 4.9l1.4 1.4m11.4 11.4l1.4 1.4M3 12h2m14 0h2"/></svg>',
    future:   '<svg class="bujo-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor"><rect x="3.5" y="5" width="17" height="15" rx="3"/><path stroke-linecap="round" d="M8 3v4M16 3v4M3.5 9.5h17"/></svg>',
    migrate:  '<svg class="bujo-icon bujo-icon--sm" viewBox="0 0 24 24" fill="none" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" d="M5 12h14m-5-5 5 5-5 5"/></svg>',
    schedule: '<svg class="bujo-icon bujo-icon--sm" viewBox="0 0 24 24" fill="none" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" d="M15 19l-7-7 7-7"/></svg>',
};

export function createSpreadContainer(el, headerOpts = {}) {
    if (!el) {
        return {
            shell: null,
            body: null,
            destroy() {},
        };
    }

    el.innerHTML = '';

    const shell = document.createElement('div');
    shell.className = 'spread-shell bujo-spread';

    const makeHeader = createSpreadHeaderMod || window.BuJoUI?.createSpreadHeader;
    const header = typeof makeHeader === 'function' ? makeHeader(headerOpts) : null;
    if (header?.el) {
        shell.appendChild(header.el);
    }

    const body = document.createElement('div');
    body.className = 'bujo-spread-body space-y-3.5 px-4';
    shell.appendChild(body);
    el.appendChild(shell);

    return {
        shell,
        body,
        destroy() {
            header?.destroy?.();
            shell.remove();
        },
    };
}

// Optional fallback for any legacy non-module callers
window.BuJoUI = Object.assign({}, window.BuJoUI, {
    createSpreadContainer,
    BUJO_ICONS,
});
