const DEFAULT_SETTLE_MS = 650;
const STEP_PX = 84;
const FRICTION_PER_MS = 0.0045;
const MIN_COAST_VEL = 0.00035;
const FLICK_THRESHOLD_VEL = 0.0012;
const MAX_COAST_VEL = 0.022;

function parseDateKey(dateKey) {
    const [y, m, d] = String(dateKey || '').split('-').map(Number);
    if (!y || !m || !d) return new Date();
    return new Date(Date.UTC(y, m - 1, d));
}

function toDateKey(dateObj) {
    return dateObj.toISOString().slice(0, 10);
}

function addDays(dateKey, deltaDays) {
    const dt = parseDateKey(dateKey);
    dt.setUTCDate(dt.getUTCDate() + deltaDays);
    return toDateKey(dt);
}

function diffDays(fromKey, toKey) {
    const a = parseDateKey(fromKey);
    const b = parseDateKey(toKey);
    return Math.round((b.getTime() - a.getTime()) / 86400000);
}

export function createDayArchSwitcher({
    getActiveDate,
    getTodayKey,
    onSelectDate,
    settleMs = DEFAULT_SETTLE_MS,
} = {}) {
    const fmtDow = new Intl.DateTimeFormat('en-GB', { weekday: 'short', timeZone: 'UTC' });
    const fmtDay = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' });

    const blurEl = document.createElement('div');
    blurEl.className = 'dl-day-blur';
    blurEl.setAttribute('aria-hidden', 'true');

    const statusEl = document.createElement('div');
    statusEl.className = 'dl-day-settle-badge';
    statusEl.textContent = 'Settling…';

    const stageEl = document.createElement('div');
    stageEl.className = 'dl-day-arch-stage';
    stageEl.setAttribute('aria-label', 'Swipe to switch date');

    const triggerWrapEl = document.createElement('div');
    triggerWrapEl.className = 'dl-day-trigger-wrap';
    triggerWrapEl.innerHTML = `
        <div class="dl-day-trigger-blur" aria-hidden="true"></div>
        <button class="dl-day-today-btn" type="button" aria-label="Jump to today" title="Jump to today">Today</button>
        <button class="dl-day-picker-btn" type="button" aria-label="Jump to specific date" title="Jump to date">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <rect x="3" y="4" width="18" height="18" rx="3"/>
                <path d="M8 2v4M16 2v4M3 10h18"/>
            </svg>
        </button>
        <input class="dl-day-picker-input" type="date" tabindex="-1" aria-hidden="true" />
        <button class="dl-day-trigger" type="button" aria-expanded="false" aria-label="Toggle date arch">
            <svg width="34" height="34" viewBox="0 0 36 36" fill="none" aria-hidden="true">
                <rect x="5" y="10" width="18" height="18" rx="3.5" stroke="currentColor" stroke-width="2"/>
                <path d="M9.5 7.5v4M18.5 7.5v4M5 15.5h18" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
                <path d="M20.5 9.5C25.5 6.5 30.5 9 31 15" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
                <path d="M27.8 14.2L31 15.6L32.2 12.2" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
            </svg>
        </button>
    `;

    document.body.append(blurEl, statusEl, stageEl, triggerWrapEl);

    const triggerBtn = triggerWrapEl.querySelector('.dl-day-trigger');
    const todayBtn = triggerWrapEl.querySelector('.dl-day-today-btn');
    const pickerBtn = triggerWrapEl.querySelector('.dl-day-picker-btn');
    const pickerInput = triggerWrapEl.querySelector('.dl-day-picker-input');

    let isOpen = false;
    let anchorKey = getActiveDate?.() || toDateKey(new Date());
    let scrollOffset = 0;
    let dragStartX = null;
    let dragStartOffset = 0;
    let activePointerId = null;
    let lastMoveX = null;
    let lastMoveTime = 0;
    let velocityOffset = 0;
    let coastRaf = null;
    let settleTimer = null;
    let statusHideTimer = null;

    function stopCoast() {
        if (coastRaf) {
            cancelAnimationFrame(coastRaf);
            coastRaf = null;
        }
        velocityOffset = 0;
    }

    function clearTimers() {
        clearTimeout(settleTimer);
        clearTimeout(statusHideTimer);
        settleTimer = null;
        statusHideTimer = null;
        stopCoast();
    }

    function syncPickerValue() {
        if (!pickerInput) return;
        pickerInput.value = anchorKey || getActiveDate?.() || toDateKey(new Date());
    }

    function syncVisibility() {
        blurEl.classList.toggle('is-open', isOpen);
        stageEl.classList.toggle('is-open', isOpen);
        triggerWrapEl.classList.toggle('is-open', isOpen);
        triggerBtn?.setAttribute('aria-expanded', String(isOpen));
        if (!isOpen) {
            statusEl.classList.remove('is-visible');
        }
    }

    function renderArch() {
        const todayKey = getTodayKey?.() || toDateKey(new Date());
        const centerIdx = Math.round(scrollOffset);
        const nodes = [];

        for (let i = centerIdx - 3; i <= centerIdx + 3; i++) {
            const delta = i - scrollOffset;
            const dist = Math.abs(delta);
            if (dist > 3.1) continue;

            const dateKey = addDays(anchorKey, i);
            const dt = parseDateKey(dateKey);
            const x = delta * STEP_PX;
            const isCenter = dist < 0.35;
            const archY = -Math.max(0, 94 - dist * dist * 19) - (isCenter ? 8 : 0);
            const scale = isCenter
                ? Math.max(1.22, 1.36 - dist * 0.35)
                : Math.max(0.46, 1.12 - dist * 0.24);
            const opacity = Math.max(0, 1 - dist * 0.28);

            nodes.push(`
                <div class="dl-day-node ${isCenter ? 'is-center' : ''}" data-date-key="${dateKey}" style="
                    transform: translate3d(calc(-50% + ${x}px), ${archY}px, 0) scale(${scale.toFixed(3)});
                    opacity: ${opacity.toFixed(3)};
                    z-index: ${Math.round(50 - dist * 10)};
                ">
                    <span class="dl-day-dow">${dateKey === todayKey ? 'Today' : fmtDow.format(dt)}</span>
                    <span class="dl-day-label">${fmtDay.format(dt)}</span>
                </div>
            `);
        }

        stageEl.innerHTML = nodes.join('');
    }

    function scheduleSettle() {
        clearTimers();
        statusEl.textContent = 'Settling…';
        statusEl.classList.add('is-visible');

        settleTimer = setTimeout(() => {
            const snapped = Math.round(scrollOffset);
            const targetKey = addDays(anchorKey, snapped);
            anchorKey = targetKey;
            scrollOffset = 0;
            syncPickerValue();
            renderArch();

            onSelectDate?.(targetKey);
            statusEl.textContent = `Switched · ${fmtDay.format(parseDateKey(targetKey))}`;
            statusHideTimer = setTimeout(() => {
                statusEl.classList.remove('is-visible');
            }, 900);
        }, settleMs);
    }

    function jumpToDateKey(nextKey) {
        if (!nextKey) return;
        clearTimers();
        anchorKey = nextKey;
        scrollOffset = 0;
        syncPickerValue();
        renderArch();
        onSelectDate?.(nextKey);
        setOpen(false);
    }

    function setOpen(nextOpen) {
        isOpen = Boolean(nextOpen);
        clearTimers();
        dragStartX = null;
        lastMoveX = null;
        activePointerId = null;
        if (isOpen) {
            anchorKey = getActiveDate?.() || anchorKey;
            scrollOffset = 0;
            syncPickerValue();
            renderArch();
        }
        syncVisibility();
    }

    function onTriggerClick(e) {
        e.stopPropagation();
        setOpen(!isOpen);
    }

    function onTodayBtnClick(e) {
        e.stopPropagation();
        if (!isOpen) return;
        jumpToDateKey(getTodayKey?.() || toDateKey(new Date()));
    }

    function onPickerBtnClick(e) {
        e.stopPropagation();
        if (!isOpen || !pickerInput) return;
        syncPickerValue();
        try {
            if (typeof pickerInput.showPicker === 'function') {
                pickerInput.showPicker();
            }
        } catch {}
    }

    function onPickerChange() {
        const nextKey = pickerInput?.value;
        if (!nextKey) return;
        jumpToDateKey(nextKey);
    }

    function onPointerDown(e) {
        if (!isOpen) return;
        clearTimers();
        statusEl.classList.remove('is-visible');
        dragStartX = e.clientX;
        lastMoveX = e.clientX;
        lastMoveTime = performance.now();
        dragStartOffset = scrollOffset;
        activePointerId = e.pointerId;
        stageEl.setPointerCapture?.(e.pointerId);
    }

    function onPointerMove(e) {
        if (dragStartX === null) return;
        const now = performance.now();
        const dt = Math.max(1, now - lastMoveTime);
        const dx = e.clientX - dragStartX;
        const stepDelta = (e.clientX - (lastMoveX ?? e.clientX)) / STEP_PX;

        scrollOffset = dragStartOffset - dx / STEP_PX;
        const instantVel = -stepDelta / dt;
        velocityOffset = velocityOffset * 0.35 + instantVel * 0.65;

        lastMoveX = e.clientX;
        lastMoveTime = now;
        renderArch();
    }

    function startCoast() {
        let lastFrame = performance.now();
        statusEl.textContent = 'Gliding…';
        statusEl.classList.add('is-visible');

        const step = (now) => {
            if (!isOpen || dragStartX !== null) {
                coastRaf = null;
                return;
            }
            const dt = Math.min(32, Math.max(1, now - lastFrame));
            lastFrame = now;

            scrollOffset += velocityOffset * dt;
            velocityOffset *= Math.exp(-FRICTION_PER_MS * dt);
            renderArch();

            if (Math.abs(velocityOffset) > MIN_COAST_VEL) {
                coastRaf = requestAnimationFrame(step);
            } else {
                coastRaf = null;
                velocityOffset = 0;
                scheduleSettle();
            }
        };

        coastRaf = requestAnimationFrame(step);
    }

    function onPointerUp(e) {
        if (dragStartX === null) return;
        if (activePointerId != null) {
            try {
                stageEl.releasePointerCapture?.(e?.pointerId ?? activePointerId);
            } catch {}
        }
        dragStartX = null;
        lastMoveX = null;
        activePointerId = null;

        if (Math.abs(velocityOffset) > FLICK_THRESHOLD_VEL) {
            velocityOffset = Math.max(-MAX_COAST_VEL, Math.min(MAX_COAST_VEL, velocityOffset));
            startCoast();
        } else {
            velocityOffset = 0;
            scheduleSettle();
        }
    }

    triggerBtn?.addEventListener('click', onTriggerClick);
    todayBtn?.addEventListener('click', onTodayBtnClick);
    pickerBtn?.addEventListener('click', onPickerBtnClick);
    pickerInput?.addEventListener('pointerdown', syncPickerValue);
    pickerInput?.addEventListener('focus', syncPickerValue);
    pickerInput?.addEventListener('change', onPickerChange);
    stageEl.addEventListener('pointerdown', onPointerDown);
    stageEl.addEventListener('pointermove', onPointerMove);
    stageEl.addEventListener('pointerup', onPointerUp);
    stageEl.addEventListener('pointercancel', onPointerUp);

    return {
        sync() {
            const nextKey = getActiveDate?.();
            if (nextKey && nextKey !== anchorKey) {
                anchorKey = nextKey;
                scrollOffset = 0;
            }
            syncPickerValue();
            if (isOpen) renderArch();
        },
        close() {
            setOpen(false);
        },
        destroy() {
            clearTimers();
            if (activePointerId != null) {
                try {
                    stageEl.releasePointerCapture?.(activePointerId);
                } catch {}
            }
            triggerBtn?.removeEventListener('click', onTriggerClick);
            todayBtn?.removeEventListener('click', onTodayBtnClick);
            pickerBtn?.removeEventListener('click', onPickerBtnClick);
            pickerInput?.removeEventListener('pointerdown', syncPickerValue);
            pickerInput?.removeEventListener('focus', syncPickerValue);
            pickerInput?.removeEventListener('change', onPickerChange);
            stageEl.removeEventListener('pointerdown', onPointerDown);
            stageEl.removeEventListener('pointermove', onPointerMove);
            stageEl.removeEventListener('pointerup', onPointerUp);
            stageEl.removeEventListener('pointercancel', onPointerUp);
            blurEl.remove();
            statusEl.remove();
            stageEl.remove();
            triggerWrapEl.remove();
        },
    };
}
