function getDockTimerTargetRect() {
    const island = document.getElementById('dynamic-island');
    if (island) {
        const r = island.getBoundingClientRect();
        if (r.width > 40 && r.height > 20) return r;
    }
    const width = Math.min(360, window.innerWidth - 24);
    return {
        left: (window.innerWidth - width) / 2,
        top: window.innerHeight - 120,
        width,
        height: 60,
    };
}

function startTaskFocusMorph(task, sourceEl) {
    if (!task) return;
    const durationMin = Math.max(1, Number(task.durationMin) || 30);
    const startRect = sourceEl?.getBoundingClientRect() || {
        left: 24,
        top: window.innerHeight * 0.4,
        width: Math.min(360, window.innerWidth - 48),
        height: 44,
    };

    const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    let morph = null;

    if (!reducedMotion) {
        morph = document.createElement('div');
        morph.className = 'dl-dock-morph';
        morph.style.left = `${startRect.left}px`;
        morph.style.top = `${startRect.top}px`;
        morph.style.width = `${startRect.width}px`;
        morph.style.height = `${startRect.height}px`;
        morph.style.borderRadius = '14px';
        morph.innerHTML = `
            <span class="dl-dock-morph-title">${escapeHtml(task.title)}</span>
            <span class="dl-dock-morph-meta">${formatDuration(durationMin)}</span>
        `;
        document.body.appendChild(morph);
    }

    if (typeof window.app?.startDiTimer === 'function') {
        window.app.startDiTimer(durationMin * 60, task.title, false);
    } else if (typeof ctx.dock?.startTimer === 'function') {
        ctx.dock.startTimer({ id: task.id, title: task.title, durationMin, source: 'task' });
    } else {
        notifyDock('celebrate', `Focus started · ${task.title} (${formatDuration(durationMin)})`);
    }

    if (!morph) return;

    requestAnimationFrame(() => {
        const targetRect = getDockTimerTargetRect();
        const seamTop = Math.min(startRect.top, targetRect.top + 18);
        const mergeBottom = targetRect.top + targetRect.height;
        const mergedLeft = targetRect.left - 8;
        const mergedWidth = targetRect.width + 16;
        const stretchedHeight = Math.min(
            Math.max(targetRect.height, 140),
            Math.max(targetRect.height, mergeBottom - seamTop)
        );

        morph.style.transition = [
            'left 300ms cubic-bezier(0.22, 1, 0.36, 1)',
            'width 300ms cubic-bezier(0.22, 1, 0.36, 1)',
            'top 300ms cubic-bezier(0.22, 1, 0.36, 1)',
            'height 300ms cubic-bezier(0.22, 1, 0.36, 1)',
            'border-radius 300ms cubic-bezier(0.22, 1, 0.36, 1)',
        ].join(', ');
        morph.style.left = `${mergedLeft}px`;
        morph.style.width = `${mergedWidth}px`;
        morph.style.top = `${seamTop}px`;
        morph.style.height = `${stretchedHeight}px`;
        morph.style.borderRadius = '28px';

        setTimeout(() => {
            morph.classList.add('is-arriving');
            morph.style.transition = 'all 210ms cubic-bezier(0.22, 1, 0.36, 1)';
            morph.style.left = `${targetRect.left}px`;
            morph.style.top = `${targetRect.top}px`;
            morph.style.width = `${targetRect.width}px`;
            morph.style.height = `${targetRect.height}px`;
            morph.style.borderRadius = '28px';
            morph.style.opacity = '0';
            setTimeout(() => morph.remove(), 230);
        }, 190);
    });
}
