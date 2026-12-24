import { createSpreadContainer, BUJO_ICONS } from '../js/spread-shell.js';

export function mount(el, ctx) {
    const { body, destroy } = createSpreadContainer(el, {
        mode: 'title', // use 'date-only' for Daily Log
        value: 'Future Log',
    });

    body.innerHTML = `
        <section class="bujo-card">
            <div class="flex items-center justify-between mb-3">
                <span class="bujo-section-label">Checklist</span>
                <button type="button" class="bujo-btn" data-action="pin">
                    ${BUJO_ICONS.pin}
                    <span>Pin</span>
                </button>
            </div>
            <label class="bujo-checklist-row task-row">
                <input type="checkbox" class="task-check" />
                <span class="bujo-sig bujo-sig--priority">*</span>
                <span class="task-title text-sm font-medium">Review Q1 priorities</span>
                <span class="bujo-checklist-meta">Today</span>
            </label>
        </section>
    `;

    return () => destroy();
}
