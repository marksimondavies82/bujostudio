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
        const targetBottom = targetRect.top + targetRect.height;
        const mergedLeft = targetRect.left - 6;
        const mergedWidth = targetRect.width + 12;

        // Stage 1: funnel sides into the dock and stretch down to its bottom seam
        const stage1Top = Math.min(
            startRect.top,
            targetBottom - Math.min(220, Math.max(targetRect.height + 36, targetBottom - startRect.top))
        );
        const stage1Height = Math.max(targetRect.height, targetBottom - stage1Top);

        morph.style.transition = [
            'left 280ms cubic-bezier(0.22, 1, 0.36, 1)',
            'width 280ms cubic-bezier(0.22, 1, 0.36, 1)',
            'top 280ms cubic-bezier(0.22, 1, 0.36, 1)',
            'height 280ms cubic-bezier(0.22, 1, 0.36, 1)',
            'border-radius 280ms cubic-bezier(0.22, 1, 0.36, 1)',
        ].join(', ');
        morph.style.left = `${mergedLeft}px`;
        morph.style.width = `${mergedWidth}px`;
        morph.style.top = `${stage1Top}px`;
        morph.style.height = `${stage1Height}px`;
        morph.style.borderRadius = '28px';

        // Stage 2: drop top edge to match the timer card height and hand off into #dynamic-island
        setTimeout(() => {
            morph.classList.add('is-arriving');
            morph.style.transition = 'all 200ms cubic-bezier(0.22, 1, 0.36, 1)';
            morph.style.left = `${targetRect.left}px`;
            morph.style.top = `${targetRect.top}px`;
            morph.style.width = `${targetRect.width}px`;
            morph.style.height = `${targetRect.height}px`;
            morph.style.borderRadius = '28px';
            morph.style.opacity = '0';
            setTimeout(() => morph.remove(), 220);
        }, 180);
    });
}

    });
}
