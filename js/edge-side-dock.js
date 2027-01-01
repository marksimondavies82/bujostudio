const DEFAULT_ITEMS = [
    { id: 'tomorrow', label: 'Tomorrow', sub: 'Carry over to next daily log' },
    { id: 'next-week', label: 'Next Week', sub: 'Queue for weekly planning' },
    { id: 'future-log', label: 'Future Log', sub: 'Assign to an upcoming month' },
    { id: 'someday', label: 'Someday', sub: 'Move to backlog' },
    { id: 'collection', label: 'Collection', sub: 'File into a list or note' },
    { divider: true },
    { id: 'pause', label: 'Pause', sub: 'Hold in paused tasks for now', tone: 'amber' },
    { id: 'delete', label: 'Delete Task', sub: "Remove from today's log", tone: 'danger' },
];

function easeOutQuart(t) {
    return 1 - Math.pow(1 - t, 4);
}

function escapeText(v) {
    return String(v ?? '').replace(/[&<>"']/g, (c) => ({
        '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
    }[c]));
}

export function createEdgeSideDock({
    title = 'Migrate to',
    items = DEFAULT_ITEMS,
    edgeZonePx = 42,
    beamFillMs = 260,
    openAfterMs = 340,
    dockTopPx = null,
    dockBottomPx = null,
    onSelect = null,
    onOpenChange = null,
} = {}) {
    const backdrop = document.createElement('div');
    backdrop.className = 'esd-backdrop';
    backdrop.setAttribute('aria-hidden', 'true');

    const peekRail = document.createElement('div');
    peekRail.className = 'esd-peek-rail';
    peekRail.setAttribute('aria-hidden', 'true');

    const holdBeam = document.createElement('div');
    holdBeam.className = 'esd-hold-beam';
    holdBeam.setAttribute('aria-hidden', 'true');

    const dock = document.createElement('aside');
    dock.className = 'esd-dock';
    dock.setAttribute('aria-label', title);

    const spine = document.createElement('div');
    spine.className = 'esd-spine';
    spine.setAttribute('aria-hidden', 'true');

    document.body.append(backdrop, peekRail, holdBeam, dock, spine);

    let currentItems = items;
    let dragPayload = null;
    let isOpen = false;
    let activeTarget = null;
    let openTimer = null;
    let beamRaf = null;
    let beamStartTime = 0;
    let holdAnchorY = null;
    let currentPointerY = window.innerHeight * 0.5;

    function renderItems(list = currentItems) {
        dock.innerHTML = `
            <div class="esd-head">
                <span class="esd-title">${escapeText(title)}</span>
                <span class="esd-count" data-esd-count>1 item</span>
            </div>
            ${list.map((entry) => {
                if (entry.divider) return '<div class="esd-divider" role="separator"></div>';
                const toneAttr = entry.tone ? ` data-tone="${escapeText(entry.tone)}"` : '';
                return `
                    <div class="esd-target" data-esd-id="${escapeText(entry.id)}"${toneAttr}>
                        <strong>${escapeText(entry.label)}</strong>
                        ${entry.sub ? `<span>${escapeText(entry.sub)}</span>` : ''}
                    </div>
                `;
            }).join('')}
        `;
    }

    function setCount(count = 1) {
        const el = dock.querySelector('[data-esd-count]');
        if (el) el.textContent = count === 1 ? '1 item' : `${count} items`;
    }

    function applyBoundsVars() {
        if (typeof dockTopPx === 'number') {
            dock.style.setProperty('--esd-dock-top', `${dockTopPx}px`);
            spine.style.setProperty('--esd-dock-top', `${dockTopPx}px`);
        }
        if (typeof dockBottomPx === 'number') {
            dock.style.setProperty('--esd-dock-bottom', `${dockBottomPx}px`);
            spine.style.setProperty('--esd-dock-bottom', `${dockBottomPx}px`);
        }
    }

    function getBounds() {
        const cs = getComputedStyle(dock);
        const top = parseFloat(cs.top) || 16;
        const rect = dock.getBoundingClientRect();
        const bottom = rect.height > 0 ? rect.bottom : window.innerHeight - (parseFloat(cs.bottom) || 96);
        return { top, bottom, height: Math.max(1, bottom - top) };
    }

    function hideBeam() {
        holdBeam.classList.remove('is-active');
        holdBeam.style.height = '0px';
    }

    function updateBeam(now) {
        const bounds = getBounds();
        const anchor = Math.min(bounds.bottom, Math.max(bounds.top, holdAnchorY ?? currentPointerY));
        const maxReach = Math.max(anchor - bounds.top, bounds.bottom - anchor, 1);
        const reach = maxReach * easeOutQuart(Math.min(1, (now - beamStartTime) / beamFillMs));

        const topY = Math.max(bounds.top, anchor - reach);
        const bottomY = Math.min(bounds.bottom, anchor + reach);

        holdBeam.style.top = `${topY}px`;
        holdBeam.style.height = `${Math.max(0, bottomY - topY)}px`;
        holdBeam.classList.add('is-active');
    }

    function clearHold() {
        clearTimeout(openTimer);
        cancelAnimationFrame(beamRaf);
        openTimer = null;
        beamRaf = null;
        beamStartTime = 0;
        holdAnchorY = null;
        hideBeam();
    }

    function openDock() {
        if (isOpen) return;
        const bounds = getBounds();
        holdBeam.style.top = `${bounds.top}px`;
        holdBeam.style.height = `${bounds.height}px`;
        isOpen = true;
        document.body.classList.add('is-edge-dock-open');
        backdrop.classList.add('is-open');
        dock.classList.add('is-open');
        spine.classList.add('is-open');
        peekRail.classList.add('is-dock-open');
        cancelAnimationFrame(beamRaf);
        beamRaf = null;
        holdBeam.classList.remove('is-active');
        onOpenChange?.(true, dragPayload);
    }

    function closeDock() {
        const wasOpen = isOpen;
        isOpen = false;
        activeTarget = null;
        document.body.classList.remove('is-edge-dock-open');
        backdrop.classList.remove('is-open');
        dock.classList.remove('is-open');
        spine.classList.remove('is-open');
        peekRail.classList.remove('is-dock-open');
        peekRail.classList.remove('is-visible');
        dock.querySelectorAll('.esd-target.is-over').forEach((el) => el.classList.remove('is-over'));
        if (wasOpen) onOpenChange?.(false, dragPayload);
    }

    function startHold(anchorY) {
        clearHold();
        beamStartTime = performance.now();
        holdAnchorY = anchorY;

        const tick = (now) => {
            if (!dragPayload || isOpen) {
                beamRaf = null;
                return;
            }
            updateBeam(now);
            beamRaf = requestAnimationFrame(tick);
        };

        updateBeam(beamStartTime);
        beamRaf = requestAnimationFrame(tick);

        openTimer = setTimeout(() => {
            if (!dragPayload) return;
            openDock();
        }, openAfterMs);
    }

    function onBackdropClick() {
        closeDock();
    }

    backdrop.addEventListener('click', onBackdropClick);
    renderItems();
    applyBoundsVars();

    return {
        setContext({ items: nextItems, count = 1, payload = null } = {}) {
            if (Array.isArray(nextItems)) {
                currentItems = nextItems;
                renderItems(currentItems);
            }
            setCount(count);
            dragPayload = payload;
        },
        setBounds({ topPx, bottomPx } = {}) {
            dockTopPx = topPx;
            dockBottomPx = bottomPx;
            applyBoundsVars();
        },
        updateDrag(clientX, clientY, payload = dragPayload) {
            dragPayload = payload ?? {};
            currentPointerY = clientY;
            const inEdge = clientX <= edgeZonePx;
            peekRail.classList.toggle('is-visible', inEdge || isOpen);

            if (inEdge && !isOpen && !openTimer) {
                startHold(clientY);
            } else if (!inEdge && !isOpen) {
                clearHold();
            }

            activeTarget = null;
            const targets = dock.querySelectorAll('.esd-target');
            targets.forEach((el) => {
                const r = el.getBoundingClientRect();
                const over = isOpen
                    && clientX >= r.left - 18
                    && clientX <= r.right
                    && clientY >= r.top
                    && clientY <= r.bottom;
                el.classList.toggle('is-over', over);
                if (over) {
                    const id = el.dataset.esdId;
                    activeTarget = currentItems.find((item) => item.id === id) || { id };
                }
            });

            return { isOpen, activeTarget, dockRect: dock.getBoundingClientRect() };
        },
        finishDrag() {
            clearHold();
            const chosen = isOpen ? activeTarget : null;
            const payload = dragPayload;
            closeDock();
            dragPayload = null;
            if (chosen) onSelect?.(chosen, payload);
            return chosen;
        },
        cancel() {
            clearHold();
            closeDock();
            dragPayload = null;
        },
        destroy() {
            clearHold();
            backdrop.removeEventListener('click', onBackdropClick);
            document.body.classList.remove('is-edge-dock-open');
            backdrop.remove();
            peekRail.remove();
            holdBeam.remove();
            dock.remove();
            spine.remove();
        },
    };
}
