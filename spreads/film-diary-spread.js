import { createSpreadContainer } from '../js/spread-shell.js';

export function mount(el, ctx = {}) {
    const { body, destroy } = createSpreadContainer(el, {
        mode: 'title',
        value: 'Film Diary',
        useGlass: true,
    });

    // Optional class hook so collection-page tweaks stay scoped
    body.classList.add('bujo-film-collection');

    if (typeof ctx.renderFilmDiary === 'function') {
        ctx.renderFilmDiary(body, ctx);
    }

    return () => {
        ctx.unmountFilmDiary?.(body);
        destroy();
    };
}
