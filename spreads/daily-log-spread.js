import { createSpreadContainer, acquireSpreadScrollLock, BUJO_ICONS } from '../js/spread-shell.js';
import { createMigrationTray } from '../js/migration-tray.js';

const STORAGE_KEY = 'bujo_daily_log_v1';
const PRESETS_STORAGE_KEY = 'bujo_daily_log_presets_v1';
const START_HOUR = 6;
const END_HOUR = 23;
const HOUR_PX = 48;
const SNAP_MIN = 30;
const ROLLOVER_HOUR = 3;
const EDGE_PX = 48;
const EDGE_DWELL_MS = 240;
const SCOOP_DWELL_MS = 600;
const SCOOP_SETTLE_MS = 200; // brief pause before the progress bar starts
const SCOOP_MAX_SPEED_PX_PER_MS = 0.65; // ignore fast fly-bys

const DEFAULT_PRESETS = [
    { id: 'p_handover', title: 'Morning handover briefing', type: 'task', durationMin: 30 },
    { id: 'p_stock', title: 'Date checks & rotation', type: 'task', durationMin: 60 },
    { id: 'p_waste', title: 'Markdowns & waste log', type: 'task', durationMin: 30 },
    { id: 'p_huddle', title: 'Team huddle', type: 'event', durationMin: 15 },
    { id: 'p_notes', title: 'Shift notes', type: 'note', durationMin: 15 },
];

let leftDwellTimer = null;

function logicalDateKey(dateObj = new Date()) {
    const d = new Date(dateObj.getTime());
    if (d.getHours() < ROLLOVER_HOUR) d.setDate(d.getDate() - 1);
    return d.toISOString().slice(0, 10);
}

function formatDuration(min) {
    if (min < 60) return `${min}m`;
    const h = Math.floor(min / 60);
    const m = min % 60;
    return m ? `${h}h ${m}m` : `${h}h`;
}

function minToTime(totalMin) {
    const h = Math.floor(totalMin / 60);
    const m = totalMin % 60;
    return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

function escapeHtml(str) {
    return String(str).replace(/[&<>"']/g, (ch) => ({
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#39;',
    }[ch]));
}

function normalizeEntryType(type) {
    if (type === 'event' || type === 'note' || type === 'routine') return type;
    return 'task';
}

function defaultState() {
    return {
        activeDate: logicalDateKey(),
        filter: 'open',
        sort: 'manual',
        scheduledOpen: false,
        pausedOpen: false,
        activeCol: 0,
        reminderLeadMin: 5,
        composerType: 'task',
        composerDuration: 30,
        acknowledgedIds: [],
        tasks: [
            { id: 't1', title: 'Prep morning handover notes', type: 'task', durationMin: 30, status: 'open', scheduledStart: null, carriedDays: 0 },
            { id: 't2', title: 'Stockroom reset & rotation', type: 'task', durationMin: 240, status: 'open', scheduledStart: null, carriedDays: 1 },
            { id: 't3', title: 'Quick email sweep', type: 'note', durationMin: 30, status: 'open', scheduledStart: 600, carriedDays: 0 },
        ],
        routines: [
            { id: 'r1', title: 'Morning Launch', durationMin: 30 },
            { id: 'r2', title: 'Evening Wind-Down', durationMin: 60 },
        ],
        routineBlocks: [],
    };
}

function loadState() {
    try {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (!raw) return defaultState();
        return { ...defaultState(), ...JSON.parse(raw) };
    } catch {
        return defaultState();
    }
}

function loadPresets() {
    try {
        const raw = localStorage.getItem(PRESETS_STORAGE_KEY);
        if (!raw) return DEFAULT_PRESETS.map((p) => ({ ...p }));
        const parsed = JSON.parse(raw);
        if (!Array.isArray(parsed) || !parsed.length) return DEFAULT_PRESETS.map((p) => ({ ...p }));
        return parsed.map((p, idx) => ({
            id: String(p.id || `p_${idx}`),
            title: String(p.title || 'Preset task').trim(),
            type: normalizeEntryType(p.type),
            durationMin: Math.max(5, Number(p.durationMin) || 30),
        })).filter((p) => p.title);
    } catch {
        return DEFAULT_PRESETS.map((p) => ({ ...p }));
    }
}

function savePresets(presets) {
    try {
        localStorage.setItem(PRESETS_STORAGE_KEY, JSON.stringify(presets));
    } catch {}
}

function showUndoBanner(label, onUndo, durationMs = 5000) {
    if (window.app && typeof window.app.setDiUndo === 'function') {
        window.app.setDiUndo({ label, onUndo, durationMs });
        return;
    }
    window.dispatchEvent(new CustomEvent('bujo:undo', { detail: { label, onUndo, durationMs } }));
}

export function mount(el, ctx = {}) {
    const { body, destroy } = createSpreadContainer(el, {
        mode: 'date-only',
        value: logicalDateKey(),
    });
    const releaseScrollLock = acquireSpreadScrollLock(91);

    let state = loadState();
    let presets = loadPresets();
    let presetsDrawerOpen = false;
    let selectedPresetIds = new Set();
    let undoExpiresAt = 0;
    let dayClearTimer = null;
    let reminderInterval = null;
    let drag = null;
    let pendingBatchIds = null;
    let scoopSettleTimer = null;
    let scoopTimer = null;
    let scoopRaf = null;
    let scoopHoverId = null;
    let scoopHoverStart = 0;
    let lastScoopSample = null;
    let activeGhost = null;
    let hintEl = null;
    let scrollRaf = null;
    let lastPointer = null;
    let swipeStartX = null;
    let swipeStartY = null;
    let swipeAxis = null;
    let pendingMigrationSnap = null;
    let pausedPopoverEl = null;
    const morphTimers = new Set();

    const scheduleMorphTimer = (fn, ms) => {
        const id = setTimeout(() => {
            morphTimers.delete(id);
            fn();
        }, ms);
        morphTimers.add(id);
        return id;
    };

const clearMorphTimers = () => {
        morphTimers.forEach((id) => clearTimeout(id));
        morphTimers.clear();
        document.querySelectorAll('.dl-dock-morph').forEach((node) => {
            try {
                node.getAnimations?.().forEach((anim) => anim.cancel());
                node.remove();
            } catch {}
        });
    };

    const saveState = () => {
        try {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
        } catch {}
        ctx.onStateChange?.(state);
    };

    function clearLeftDwell() {
        if (leftDwellTimer) {
            clearTimeout(leftDwellTimer);
            leftDwellTimer = null;
        }
    }

    function clearScoopVisuals() {
        body.querySelectorAll('.is-scoop-hover, .is-scooped').forEach((row) => {
            row.classList.remove('is-scoop-hover', 'is-scooped');
            row.style.removeProperty('--scoop-progress');
        });
    }

    function stopScoopDwell() {
        if (scoopSettleTimer) {
            clearTimeout(scoopSettleTimer);
            scoopSettleTimer = null;
        }
        if (scoopTimer) {
            clearTimeout(scoopTimer);
            scoopTimer = null;
        }
        if (scoopRaf) {
            cancelAnimationFrame(scoopRaf);
            scoopRaf = null;
        }
        if (scoopHoverId) {
            const prev = body.querySelector(`[data-drag-id="${scoopHoverId}"]`)?.closest('.dl-row');
            prev?.classList.remove('is-scoop-hover');
            prev?.style.removeProperty('--scoop-progress');
        }
        scoopHoverId = null;
        scoopHoverStart = 0;
    }

    function getDraggedBatch() {
        if (!drag) return [];
        const ids = [drag.id, ...(drag.scoopedIds || [])];
        const seen = new Set();
        const batch = [];
        for (const id of ids) {
            if (seen.has(id)) continue;
            seen.add(id);
            const item = id === drag.id ? drag.item : state.tasks.find((t) => t.id === id);
            if (item) batch.push(item);
        }
        return batch;
    }

    function syncGhostStack() {
        if (!drag?.ghost) return;
        const extraCount = (drag.scoopedIds || []).length;
        drag.ghost.classList.toggle('has-stack', extraCount > 0);
        let stackEl = drag.ghost.querySelector('.dl-ghost-stack');
        if (extraCount > 0 && !stackEl) {
            stackEl = document.createElement('div');
            stackEl.className = 'dl-ghost-stack';
            drag.ghost.appendChild(stackEl);
        } else if (extraCount === 0 && stackEl) {
            stackEl.remove();
        }
    }

    function updateHoverScoop(clientX, clientY) {
        if (!drag || drag.kind !== 'task' || drag.sourceCol !== 0 || migrationTray.isOpen()) {
            lastScoopSample = null;
            stopScoopDwell();
            return;
        }

        const now = performance.now();
        let speed = 0;
        if (lastScoopSample) {
            const dt = Math.max(1, now - lastScoopSample.t);
            const dist = Math.hypot(clientX - lastScoopSample.x, clientY - lastScoopSample.y);
            speed = dist / dt;
        }
        lastScoopSample = { x: clientX, y: clientY, t: now };

        const hit = document.elementFromPoint(clientX, clientY);
        const row = hit?.closest('#dlTaskList .dl-row');
        const handle = row?.querySelector('[data-drag-kind="task"]');
        const candidateId = handle?.dataset.dragId || null;

        const alreadyInBatch = !candidateId || candidateId === drag.id || drag.scoopedIds.includes(candidateId);
        if (alreadyInBatch) {
            stopScoopDwell();
            return;
        }

        if (scoopHoverId === candidateId && !scoopHoverStart && speed > SCOOP_MAX_SPEED_PX_PER_MS) {
            clearTimeout(scoopSettleTimer);
            scoopSettleTimer = setTimeout(() => armScoopProgress(candidateId, row), SCOOP_SETTLE_MS);
            return;
        }

        if (scoopHoverId !== candidateId) {
            stopScoopDwell();
            scoopHoverId = candidateId;
            scoopSettleTimer = setTimeout(() => {
                armScoopProgress(candidateId, row);
            }, SCOOP_SETTLE_MS);
        }
    }

    function armScoopProgress(candidateId, row) {
        scoopSettleTimer = null;
        if (!drag || scoopHoverId !== candidateId || !row?.isConnected) return;

        scoopHoverStart = performance.now();
        row.classList.add('is-scoop-hover');
        row.style.setProperty('--scoop-progress', '0%');

        const tickProgress = (now) => {
            if (!drag || scoopHoverId !== candidateId || !scoopHoverStart) return;
            const pct = Math.min(100, ((now - scoopHoverStart) / SCOOP_DWELL_MS) * 100);
            row.style.setProperty('--scoop-progress', `${pct.toFixed(1)}%`);
            if (pct < 100) scoopRaf = requestAnimationFrame(tickProgress);
        };
        scoopRaf = requestAnimationFrame(tickProgress);

        scoopTimer = setTimeout(() => {
            if (!drag || scoopHoverId !== candidateId) return;
            drag.scoopedIds.push(candidateId);
            row.classList.remove('is-scoop-hover');
            row.style.removeProperty('--scoop-progress');
            row.classList.add('is-scooped');
            syncGhostStack();
            stopScoopDwell();
        }, SCOOP_DWELL_MS);
    }

    function clearGhost() {
        stopScoopDwell();
        clearScoopVisuals();
        if (drag?.ghost) {
            try { drag.ghost.remove(); } catch {}
            drag.ghost = null;
        }
        if (activeGhost) {
            try { activeGhost.remove(); } catch {}
            activeGhost = null;
        }
        if (hintEl) {
            try { hintEl.remove(); } catch {}
            hintEl = null;
        }
        document.querySelectorAll('.dl-ghost, .dl-drag-hint').forEach((node) => node.remove());
        body.querySelectorAll('.is-source-lifted').forEach((node) => node.classList.remove('is-source-lifted'));
        body.querySelector('#dlTimelineWrap')?.classList.remove('is-drop-armed');
        body.querySelectorAll('.dl-col-pill.is-drop-target').forEach((n) => n.classList.remove('is-drop-target'));
        body.querySelectorAll('.is-drop-ring').forEach((n) => n.classList.remove('is-drop-ring'));
    }

    function stopAutoScroll() {
        if (scrollRaf) {
            cancelAnimationFrame(scrollRaf);
            scrollRaf = null;
        }
    }

    function snapMin(val) {
        return Math.ceil(val / SNAP_MIN) * SNAP_MIN;
    }

    function computePlacementPlan(placedKind, placedId, startMin, durationMin) {
        const maxEnd = END_HOUR * 60;
        const clampedStart = Math.max(START_HOUR * 60, Math.min(maxEnd - durationMin, startMin));

        const entries = [
            ...state.tasks
                .filter((t) => t.scheduledStart != null && !(placedKind === 'task' && t.id === placedId))
                .map((t) => ({ key: `task:${t.id}`, kind: 'task', id: t.id, start: t.scheduledStart, dur: t.durationMin || 30 })),
            ...state.routineBlocks
                .filter((b) => !(placedKind === 'routine-block' && b.id === placedId))
                .map((b) => ({ key: `routine-block:${b.id}`, kind: 'routine-block', id: b.id, start: b.start, dur: b.durationMin || 30 })),
        ].sort((a, b) => a.start - b.start);

        const shifts = new Map();
        let cursorEnd = clampedStart + durationMin;
        let bumpedCount = 0;

        for (const entry of entries) {
            const entryEnd = entry.start + entry.dur;
            const overlaps = entry.start < cursorEnd && entryEnd > clampedStart;
            if (overlaps) {
                const nextStart = Math.min(maxEnd - entry.dur, snapMin(cursorEnd));
                if (nextStart !== entry.start) {
                    bumpedCount++;
                    shifts.set(entry.key, nextStart);
                }
                cursorEnd = Math.max(cursorEnd, nextStart + entry.dur);
            } else if (entry.start >= clampedStart) {
                cursorEnd = Math.max(cursorEnd, entryEnd);
            }
        }

        return { startMin: clampedStart, shifts, bumpedCount };
    }

    function applyPlacementWithBump(placedKind, placedId, startMin, durationMin) {
        const plan = computePlacementPlan(placedKind, placedId, startMin, durationMin);

        if (placedKind === 'task') {
            const t = state.tasks.find((x) => x.id === placedId);
            if (t) {
                t.scheduledStart = plan.startMin;
                state.acknowledgedIds = state.acknowledgedIds.filter((id) => id !== t.id);
            }
        } else if (placedKind === 'routine-block') {
            const b = state.routineBlocks.find((x) => x.id === placedId);
            if (b) b.start = plan.startMin;
        }

        for (const [key, nextStart] of plan.shifts.entries()) {
            const [kind, id] = key.split(':');
            if (kind === 'task') {
                const t = state.tasks.find((x) => x.id === id);
                if (t) t.scheduledStart = nextStart;
            } else if (kind === 'routine-block') {
                const b = state.routineBlocks.find((x) => x.id === id);
                if (b) b.start = nextStart;
            }
        }

        return { startMin: plan.startMin, bumpedCount: plan.bumpedCount };
    }

    // Automatic forward rollover at 03:00 (open & paused tasks; clears stale time slots)
    const todayKey = logicalDateKey();
    if (state.activeDate !== todayKey) {
        const carried = state.tasks
            .filter((t) => t.status === 'open' || t.status === 'paused')
            .map((t) => ({
                ...t,
                scheduledStart: null,
                carriedDays: (t.carriedDays || 0) + 1,
            }));
        state.tasks = carried;
        state.routineBlocks = [];
        state.acknowledgedIds = [];
        state.activeDate = todayKey;
        saveState();
        if (carried.length > 0) {
            setTimeout(() => {
                notifyDock('celebrate', `${carried.length} task${carried.length === 1 ? '' : 's'} carried forward`);
            }, 250);
        }
    }

    function notifyDock(kind, label, onUndo, onAck) {
        if (kind === 'undo') {
            undoExpiresAt = Date.now() + 3000;
            if (typeof ctx.dock?.showUndo === 'function') {
                ctx.dock.showUndo(label, onUndo, 3000);
                return;
            }
            if (typeof window.app?.setDiUndo === 'function') {
                window.app.setDiUndo({ label, onUndo, durationMs: 3000 });
                return;
            }
            showUndoBanner(label, onUndo, 3000);
            return;
        }

        if (kind === 'celebrate') {
            if (window.app && typeof window.app.setDiFlash === 'function') {
                window.app.setDiFlash(label);
                return;
            }
            if (typeof ctx.dock?.showCelebrate === 'function') {
                ctx.dock.showCelebrate(label);
            }
            return;
        }

        if (kind === 'reminder' && typeof ctx.dock?.showReminder === 'function') {
            ctx.dock.showReminder(label, onAck);
        }
    }

    function snapshotState() {
        return JSON.stringify({
            tasks: state.tasks,
            routines: state.routines,
            routineBlocks: state.routineBlocks,
            acknowledgedIds: state.acknowledgedIds,
        });
    }

    function restoreSnapshot(snap) {
        const restored = JSON.parse(snap);
        state.tasks = restored.tasks;
        state.routines = restored.routines || state.routines;
        state.routineBlocks = restored.routineBlocks;
        state.acknowledgedIds = restored.acknowledgedIds;
        saveState();
        render();
    }

    function pushUndo(label) {
        const snap = snapshotState();
        notifyDock('undo', label, () => restoreSnapshot(snap));
    }

    const migrationTray = createMigrationTray({
        getPinnedIds: () => {
            try {
                const saved = JSON.parse(localStorage.getItem('bujo_migration_pinned_ids') || 'null');
                return Array.isArray(saved) ? saved : undefined;
            } catch {
                return undefined;
            }
        },
        renderIcon: (name) => BUJO_ICONS?.[name] || '',
        onAfterClose: () => {
            pendingBatchIds = null;
            clearGhost();
            if (window.innerWidth <= 820 && state.activeCol !== 0) {
                setCol(0);
            }
        },
        onCommit: ({ action, task, payload }) => {
            if (!task) return;
            pendingMigrationSnap = snapshotState();

            const batchIds = Array.isArray(pendingBatchIds) && pendingBatchIds.length
                ? pendingBatchIds
                : [task.id];
            const targets = state.tasks.filter((t) => batchIds.includes(t.id));
            if (!targets.length) return;

            if (action.id === 'delete') {
                const idSet = new Set(batchIds);
                state.tasks = state.tasks.filter((t) => !idSet.has(t.id));
            } else if (action.id === 'someday') {
                targets.forEach((target) => {
                    target.status = 'someday';
                    target.scheduledStart = null;
                });
            } else if (action.id === 'pause') {
                const now = Date.now();
                targets.forEach((target) => {
                    target.status = 'paused';
                    target.scheduledStart = null;
                    target.pausedAt = now;
                    delete target.pausedUntil;
                });
            } else if (action.id === 'reschedule') {
                const nextTarget = payload || { mode: 'tomorrow', label: 'Tomorrow' };
                targets.forEach((target) => {
                    target.status = 'rescheduled';
                    target.scheduledStart = null;
                    target.carriedDays = (target.carriedDays || 0) + 1;
                    target.rescheduleTarget = nextTarget;
                });
            } else if (action.id === 'note') {
                targets.forEach((target) => {
                    target.type = 'note';
                    target.scheduledStart = null;
                });
            } else if (action.id === 'duplicate') {
                targets.slice().reverse().forEach((target, idx) => {
                    state.tasks.unshift({
                        ...target,
                        id: `t_${Date.now()}_${idx}`,
                        scheduledStart: null,
                    });
                });
            } else if (action.id === 'waiting') {
                targets.forEach((target) => {
                    target.status = 'waiting';
                    target.scheduledStart = null;
                });
            }

            pendingBatchIds = null;
            saveState();
            render();
            checkDayClear();
        },
        onUndoToast: ({ label }) => {
            if (!label || !pendingMigrationSnap) return;
            const snap = pendingMigrationSnap;
            pendingMigrationSnap = null;
            const suffix = label.startsWith('Batch ') ? '' : label;
            notifyDock('undo', suffix || label, () => restoreSnapshot(snap));
        },
    });

    function isDayCleared() {
        const remaining = state.tasks.filter((t) => t.status === 'open' && t.scheduledStart == null);
        return state.tasks.length > 0 && remaining.length === 0;
    }

    function checkDayClear() {
        clearTimeout(dayClearTimer);
        if (!isDayCleared()) return;

        const waitMs = Math.max(0, undoExpiresAt - Date.now());
        if (waitMs > 0) {
            dayClearTimer = setTimeout(() => {
                dayClearTimer = null;
                if (isDayCleared() && Date.now() >= undoExpiresAt - 20) {
                    notifyDock('celebrate', 'Day cleared · all tasks handled');
                }
            }, waitMs + 120);
            return;
        }

        notifyDock('celebrate', 'Day cleared · all tasks handled');
    }

    function checkUpcomingReminders() {
        const now = new Date();
        const nowMin = now.getHours() * 60 + now.getMinutes();
        const lead = Number(state.reminderLeadMin ?? 5);
        if (lead <= 0) return;

        const nextTask = state.tasks.find(
            (t) =>
                t.status === 'open' &&
                t.scheduledStart != null &&
                !state.acknowledgedIds.includes(t.id) &&
                t.scheduledStart - nowMin <= lead &&
                t.scheduledStart - nowMin >= -5
        );
        if (!nextTask) return;

        const minsAway = Math.max(0, nextTask.scheduledStart - nowMin);
        const label = minsAway === 0
            ? `Starting now · ${nextTask.title}`
            : `Starts in ${minsAway}m · ${nextTask.title}`;

        notifyDock('reminder', label, null, () => {
            state.acknowledgedIds.push(nextTask.id);
            saveState();
        });
    }

function getTimerCardBounds() {
        const island = document.getElementById('dynamic-island');
        const targetWidth = Math.min(360, window.innerWidth - 24);
        const fallbackLeft = (window.innerWidth - targetWidth) / 2;

        if (!island) {
            return {
                left: fallbackLeft,
                top: window.innerHeight - 320,
                width: targetWidth,
                height: 260,
                radius: 28,
            };
        }

        const rect = island.getBoundingClientRect();
        const width = Math.min(targetWidth, rect.width > 120 ? rect.width : targetWidth);
        const left = rect.width > 120
            ? rect.left + (rect.width - width) / 2
            : fallbackLeft;

        const height = rect.height > 90 && rect.height < window.innerHeight * 0.78
            ? rect.height
            : Math.min(340, Math.max(220, rect.height || 260));

        return {
            left,
            top: rect.top,
            width,
            height,
            radius: 28,
        };
    }

    function getDockAnchorRect() {
        const bounds = getTimerCardBounds();
        return {
            left: bounds.left,
            top: bounds.top,
            width: bounds.width,
            height: Math.min(60, bounds.height),
            radius: bounds.radius,
        };
    }

    function getDockTimerTargetRect() {
        return getTimerCardBounds();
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
        const anchorRect = getDockAnchorRect();
        const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

        if (typeof window.app?.startDiTimer === 'function') {
            window.app.startDiTimer(durationMin * 60, task.title, false, { deferCard: !reducedMotion });
        } else if (typeof ctx.dock?.startTimer === 'function') {
            ctx.dock.startTimer({ id: task.id, title: task.title, durationMin, source: 'task' });
        } else {
            notifyDock('celebrate', `Focus started · ${task.title} (${formatDuration(durationMin)})`);
        }

        if (reducedMotion) return;

        clearMorphTimers();

        const morph = document.createElement('div');
        morph.className = 'dl-dock-morph';
        morph.style.left = `${startRect.left}px`;
        morph.style.top = `${startRect.top}px`;
        morph.style.width = `${startRect.width}px`;
        morph.style.height = `${startRect.height}px`;
        morph.style.borderRadius = '16px';
        morph.innerHTML = `
            <span class="dl-dock-morph-title">${escapeHtml(task.title)}</span>
            <span class="dl-dock-morph-meta">${formatDuration(durationMin)}</span>
        `;
        document.body.appendChild(morph);

        const ease = 'cubic-bezier(0.22, 1, 0.36, 1)';

        // Beat 1: narrow horizontally to timer-card width at current height
        const beat1 = morph.animate([
            { left: `${startRect.left}px`, width: `${startRect.width}px`, borderRadius: '16px' },
            { left: `${anchorRect.left}px`, width: `${anchorRect.width}px`, borderRadius: '24px' },
        ], { duration: 340, easing: ease, fill: 'forwards' });

beat1.onfinish = () => {
            if (!morph.isConnected) return;
            morph.classList.add('is-feathering');

            if (typeof window.app?.revealDiTimerCard === 'function') {
                window.app.revealDiTimerCard({ fromMorph: true });
            }

            requestAnimationFrame(() => {
                requestAnimationFrame(() => {
                    if (!morph.isConnected) return;
                    const cardRect = getDockTimerTargetRect();
                    const overlapPx = Math.min(44, Math.max(24, cardRect.height * 0.14));
                    const meetTop = Math.min(startRect.top, Math.max(64, cardRect.top - 36));
                    const targetBottom = cardRect.top + overlapPx;
                    const meetHeight = Math.max(startRect.height, targetBottom - meetTop);

                    // Beat 2: expand down so the feathered bottom crosses into the rising timer card
                    const beat2 = morph.animate([
                        {
                            left: `${anchorRect.left}px`,
                            top: `${startRect.top}px`,
                            width: `${anchorRect.width}px`,
                            height: `${startRect.height}px`,
                            borderRadius: '24px',
                            opacity: 1,
                        },
                        {
                            left: `${cardRect.left}px`,
                            top: `${meetTop}px`,
                            width: `${cardRect.width}px`,
                            height: `${meetHeight}px`,
                            borderRadius: '28px',
                            opacity: 0.96,
                        },
                    ], { duration: 380, easing: ease, fill: 'forwards' });

                    beat2.onfinish = () => {
                        if (!morph.isConnected) return;

                        // Short pause while both feathered edges are interlocked
                        scheduleMorphTimer(() => {
                            if (!morph.isConnected) return;
                            const settledCardRect = getDockTimerTargetRect();
                            morph.classList.add('is-arriving');

                            // Beat 3: pull top edge down to match the card, then dissolve out
                            const beat3 = morph.animate([
                                {
                                    offset: 0,
                                    left: `${cardRect.left}px`,
                                    top: `${meetTop}px`,
                                    width: `${cardRect.width}px`,
                                    height: `${meetHeight}px`,
                                    borderRadius: '28px',
                                    opacity: 0.96,
                                },
                                {
                                    offset: 0.62,
                                    left: `${settledCardRect.left}px`,
                                    top: `${settledCardRect.top}px`,
                                    width: `${settledCardRect.width}px`,
                                    height: `${settledCardRect.height}px`,
                                    borderRadius: '28px',
                                    opacity: 0.72,
                                },
                                {
                                    offset: 1,
                                    left: `${settledCardRect.left}px`,
                                    top: `${settledCardRect.top}px`,
                                    width: `${settledCardRect.width}px`,
                                    height: `${settledCardRect.height}px`,
                                    borderRadius: '28px',
                                    opacity: 0,
                                },
                            ], { duration: 380, easing: ease, fill: 'forwards' });

                            beat3.onfinish = () => {
                                try { morph.remove(); } catch {}
                            };
                        }, 150);
                    };
                });
            });
        };
    }
    body.innerHTML = `
        <div class="dl-spread">
            <div class="dl-spread-top">
                <div class="dl-col-pills" role="tablist" aria-label="Daily Log columns">
                    <span class="dl-col-thumb" aria-hidden="true"></span>
                    <button type="button" class="dl-col-pill is-active" data-col="0">Tasks</button>
                    <button type="button" class="dl-col-pill" data-col="1">Time Blocks</button>
                    <button type="button" class="dl-col-pill" data-col="2">Routines</button>
                </div>

                <div class="dl-composer" id="dlComposer">
                    <button id="dlAddOrb" class="dl-add-orb" type="button" aria-label="Add entry" aria-expanded="false">
                        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round">
                            <path d="M12 5v14M5 12h14"/>
                        </svg>
                    </button>
                    <div class="dl-composer-sheet">
                        <div class="dl-composer-head">
                            <input id="dlQuickInput" class="dl-quick-input" type="text" placeholder="Add task, event, or note..." autocomplete="off" />
                        </div>
                        <div class="dl-composer-body">
                            <div class="dl-preset-bar">
                                <button type="button" id="dlPresetsToggle" class="dl-preset-trigger" aria-expanded="false">
                                    <span>Presets</span>
                                    <span id="dlPresetCountBadge" class="dl-preset-badge" hidden>0</span>
                                </button>
                            </div>
                            <div id="dlPresetsDrawer" class="dl-presets-drawer" hidden>
                                <div class="dl-presets-top">
                                    <button type="button" id="dlAddPresetsToListBtn" class="dl-btn-primary dl-presets-commit" disabled aria-disabled="true">
                                        Add to task list
                                    </button>
                                </div>
                                <div id="dlPresetsList" class="dl-presets-list"></div>
                                <div class="dl-preset-create">
                                    <input id="dlNewPresetInput" type="text" class="dl-preset-new-input" placeholder="Save new preset..." autocomplete="off" />
                                    <button type="button" id="dlSavePresetBtn" class="dl-btn-secondary">Save</button>
                                </div>
                            </div>
                            <div class="dl-chip-row" id="dlTypeRow">
                                <button type="button" class="dl-chip is-active" data-type="task"><span class="bujo-sig">•</span> Task</button>
                                <button type="button" class="dl-chip" data-type="event"><span class="bujo-sig">○</span> Event</button>
                                <button type="button" class="dl-chip" data-type="note"><span class="bujo-sig">–</span> Note</button>
                            </div>
                            <div class="dl-chip-row" id="dlDurRow">
                                <button type="button" class="dl-chip" data-dur="15">15m</button>
                                <button type="button" class="dl-chip is-active" data-dur="30">30m</button>
                                <button type="button" class="dl-chip" data-dur="60">1h</button>
                                <button type="button" class="dl-chip" data-dur="120">2h</button>
                                <button type="button" class="dl-chip" data-dur="240">4h</button>
                            </div>
                            <div class="dl-composer-foot">
                                <button type="button" id="dlOpenTaskBtn" class="dl-btn-secondary is-disabled" disabled aria-disabled="true">Open task</button>
                                <button type="button" id="dlCommitBtn" class="dl-btn-primary">Add</button>
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            <div class="dl-edge-glow dl-edge-left" id="dlEdgeLeft" aria-hidden="true"></div>
            <div class="dl-edge-glow dl-edge-right" id="dlEdgeRight" aria-hidden="true"></div>

            <div class="dl-board-viewport" id="dlViewport">
                <div class="dl-board-track" id="dlTrack">
                    <!-- Column 0: Tasks Queue + Expandable Paused Pill + Scheduled Drawer -->
                    <section class="bujo-card dl-col" data-col="0">
                        <div class="dl-tasks-sticky-top">
                            <div class="flex items-center justify-between mb-3">
                                <span class="bujo-section-label">Tasks</span>
                                <div class="dl-tasks-head-actions">
                                    <div class="dl-paused-expandable" id="dlPausedWrap">
                                        <button type="button" id="dlPausedToggle" class="dl-paused-pill" aria-expanded="false">
                                            <span id="dlPausedLabel">Paused · 0</span>
                                        </button>
                                    </div>
                                </div>
                            </div>
                            <div class="dl-controls">
                                <div class="dl-filter-row" id="dlFilterRow">
                                    <button type="button" class="dl-chip is-active" data-filter="open">Open</button>
                                    <button type="button" class="dl-chip" data-filter="all">All</button>
                                    <button type="button" class="dl-chip" data-filter="done">Done</button>
                                </div>
                                <select id="dlSortSelect" class="dl-sort-select" aria-label="Sort tasks">
                                    <option value="manual">Manual</option>
                                    <option value="duration">Duration</option>
                                    <option value="newest">Newest</option>
                                </select>
                            </div>
                        </div>
                        <div id="dlTaskList" class="dl-list"></div>
                        <div class="dl-drawer">
                            <button type="button" id="dlSchedToggle" class="dl-drawer-toggle" aria-expanded="false">
                                <span id="dlSchedLabel">Scheduled (0)</span>
                                <span class="dl-drawer-chevron">▾</span>
                            </button>
                            <div id="dlSchedBody" class="dl-drawer-body" hidden></div>
                        </div>
                    </section>

                    <!-- Column 1: Time Blocks -->
                    <section class="bujo-card dl-col" data-col="1">
                        <div class="flex items-center justify-between mb-3">
                            <span class="bujo-section-label">Time Blocks</span>
                            <span class="bujo-checklist-meta">06:00 – 23:00</span>
                        </div>
                        <div id="dlTimelineWrap" class="dl-timeline-wrap">
                            <div id="dlTimeline" class="dl-timeline"></div>
                            <div id="dlDropInd" class="dl-drop-indicator" hidden></div>
                        </div>
                    </section>

                    <!-- Column 2: Routines (Non-destructive template library) -->
                    <section class="bujo-card dl-col" data-col="2">
                        <div class="flex items-center justify-between mb-3">
                            <span class="bujo-section-label">Routines</span>
                            <span class="bujo-checklist-meta">Drag to plan</span>
                        </div>
                        <div id="dlRoutineList" class="dl-list"></div>
                    </section>
                </div>
            </div>
        </div>
    `;

    const q = (sel) => body.querySelector(sel);

    function syncComposerActions() {
        const input = q('#dlQuickInput');
        const openBtn = q('#dlOpenTaskBtn');
        if (!input || !openBtn) return;
        const hasText = input.value.trim().length > 0;
        openBtn.disabled = !hasText;
        openBtn.setAttribute('aria-disabled', String(!hasText));
        openBtn.classList.toggle('is-disabled', !hasText);
    }

    function renderPresetsDrawer() {
        const drawer = q('#dlPresetsDrawer');
        const toggle = q('#dlPresetsToggle');
        const badge = q('#dlPresetCountBadge');
        const commitPresetsBtn = q('#dlAddPresetsToListBtn');
        const listEl = q('#dlPresetsList');
        if (!drawer || !toggle || !listEl) return;

        toggle.setAttribute('aria-expanded', String(presetsDrawerOpen));
        drawer.hidden = !presetsDrawerOpen;

        const count = selectedPresetIds.size;
        if (badge) {
            badge.hidden = count === 0;
            badge.textContent = String(count);
        }
        if (commitPresetsBtn) {
            commitPresetsBtn.disabled = count === 0;
            commitPresetsBtn.setAttribute('aria-disabled', String(count === 0));
            commitPresetsBtn.classList.toggle('is-disabled', count === 0);
            commitPresetsBtn.textContent = count > 0 ? `Add to task list (${count})` : 'Add to task list';
        }

        listEl.innerHTML = presets.length
            ? presets.map((p) => {
                const isSelected = selectedPresetIds.has(p.id);
                return `
                    <div class="dl-preset-row ${isSelected ? 'is-selected' : ''}">
                        <div class="dl-preset-meta">
                            <span class="dl-preset-title">${escapeHtml(p.title)}</span>
                            <span class="dl-preset-sub">${formatDuration(p.durationMin)}</span>
                        </div>
                        <button type="button" class="dl-preset-plus ${isSelected ? 'is-selected' : ''}" data-preset-toggle="${p.id}" aria-pressed="${isSelected}" aria-label="${isSelected ? 'Deselect' : 'Select'} ${escapeHtml(p.title)}">
                            ${isSelected ? '✓' : '+'}
                        </button>
                    </div>
                `;
            }).join('')
            : '<div class="bujo-checklist-meta">No presets saved yet.</div>';
    }

    function setComposerOpen(isOpen) {
        const composer = q('#dlComposer');
        const addOrb = q('#dlAddOrb');
        if (!composer) return;
        composer.classList.toggle('is-open', isOpen);
        addOrb?.setAttribute('aria-expanded', String(isOpen));
        if (!isOpen) {
            presetsDrawerOpen = false;
            renderPresetsDrawer();
            return;
        }
        syncComposerActions();
        renderPresetsDrawer();
        requestAnimationFrame(() => {
            q('#dlQuickInput')?.focus({ preventScroll: true });
        });
    }

    function createTaskEntry(title, type = state.composerType, durationMin = state.composerDuration) {
        const cleanTitle = String(title || '').trim();
        if (!cleanTitle) return null;
        const entry = {
            id: `t_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
            title: cleanTitle,
            type: normalizeEntryType(type),
            durationMin: Math.max(5, Number(durationMin) || 30),
            status: 'open',
            scheduledStart: null,
            carriedDays: 0,
        };
        state.tasks.unshift(entry);
        return entry;
    }

    function openTaskCardForEntry(entry) {
        if (!entry) return;
        if (typeof window.app?.openTaskMorphCard === 'function') {
            window.app.openTaskMorphCard(entry);
            return;
        }
        if (typeof ctx.onOpenTask === 'function') {
            ctx.onOpenTask(entry);
            return;
        }
        const input = q('#dlQuickInput');
        if (input) {
            input.value = entry.title;
            syncComposerActions();
            input.focus();
        }
    }

    function unpauseTaskById(taskId) {
        const t = state.tasks.find((x) => x.id === taskId);
        if (!t) return;
        const pop = ensurePausedPopover();
        const prevScrollTop = pop ? pop.scrollTop : 0;

        pushUndo(`Unpaused "${t.title}"`);
        t.status = 'open';
        t.scheduledStart = null;
        delete t.pausedAt;
        delete t.pausedUntil;
        state.pausedOpen = true;

        saveState();
        render();

        requestAnimationFrame(() => {
            const currentPop = ensurePausedPopover();
            if (currentPop && !currentPop.hidden) {
                currentPop.scrollTop = prevScrollTop;
            }
            positionPausedPopover();
        });
    }

    function ensurePausedPopover() {
        if (pausedPopoverEl) return pausedPopoverEl;
        pausedPopoverEl = document.createElement('div');
        pausedPopoverEl.id = 'dlPausedBody';
        pausedPopoverEl.className = 'dl-paused-popover';
        pausedPopoverEl.hidden = true;

        pausedPopoverEl.addEventListener('touchstart', (ev) => ev.stopPropagation(), { passive: true });
        pausedPopoverEl.addEventListener('touchmove', (ev) => ev.stopPropagation(), { passive: true });
        pausedPopoverEl.addEventListener('pointerdown', (ev) => ev.stopPropagation());
        pausedPopoverEl.addEventListener('click', (ev) => {
            const unpauseBtn = ev.target.closest('[data-unpause-id]');
            if (!unpauseBtn) return;
            ev.stopPropagation();
            unpauseTaskById(unpauseBtn.dataset.unpauseId);
        });

        document.body.appendChild(pausedPopoverEl);
        return pausedPopoverEl;
    }

    function positionPausedPopover() {
        const toggle = q('#dlPausedToggle');
        const pop = ensurePausedPopover();
        if (!toggle || pop.hidden) return;

        const tr = toggle.getBoundingClientRect();
        const pad = 12;
        const width = Math.min(320, window.innerWidth - pad * 2);
        const left = Math.max(pad, Math.min(window.innerWidth - width - pad, tr.right - width));
        const top = Math.min(window.innerHeight * 0.45, tr.bottom + 8);

        pop.style.width = `${width}px`;
        pop.style.left = `${left}px`;
        pop.style.top = `${top}px`;
    }

    function destroyPausedPopover() {
        if (pausedPopoverEl) {
            try { pausedPopoverEl.remove(); } catch {}
            pausedPopoverEl = null;
        }
    }

    function setCol(idx) {
        state.activeCol = Math.max(0, Math.min(2, idx));
        const track = q('#dlTrack');
        const pills = q('.dl-col-pills');
        track.style.transform = window.innerWidth <= 820 ? `translateX(-${state.activeCol * 100}%)` : 'none';
        if (pills) pills.style.setProperty('--dl-col-idx', String(state.activeCol));
        body.querySelectorAll('.dl-col-pill').forEach((b) => {
            b.classList.toggle('is-active', Number(b.dataset.col) === state.activeCol);
        });
        requestAnimationFrame(syncColThumb);
        saveState();
    }

    function syncColThumb() {
        const pills = q('.dl-col-pills');
        const thumb = pills?.querySelector('.dl-col-thumb');
        const active = pills?.querySelector('.dl-col-pill.is-active');
        if (!pills || !thumb || !active) return;
        if (active.offsetWidth === 0) return;

        thumb.style.width = `${active.offsetWidth}px`;
        thumb.style.transform = `translate3d(${active.offsetLeft}px, 0, 0)`;
    }

    function renderTaskRow(t) {
        const entryType = normalizeEntryType(t.type);
        const sig = entryType === 'event' ? '○' : entryType === 'note' ? '–' : '•';
        const meta = [formatDuration(t.durationMin), t.carriedDays ? `↳${t.carriedDays}d` : '']
            .filter(Boolean)
            .join(' · ');
        return `
            <div class="bujo-checklist-row task-row dl-row dl-type-${entryType} ${t.status === 'done' ? 'is-done' : ''}" data-type="${entryType}">
                <button type="button" class="dl-handle" data-drag-kind="task" data-drag-id="${t.id}" aria-label="Drag task">⋮⋮</button>
                <button type="button" class="dl-check-btn" data-toggle-id="${t.id}" aria-label="Toggle done">${t.status === 'done' ? '✓' : ''}</button>
                <span class="bujo-sig">${sig}</span>
                <span class="task-title text-sm font-medium">${escapeHtml(t.title)}</span>
                <button type="button" class="dl-focus-btn" data-focus-id="${t.id}" title="Start focus timer" aria-label="Start focus timer">⏱</button>
                <span class="bujo-checklist-meta">${t.scheduledStart != null ? minToTime(t.scheduledStart) : meta}</span>
            </div>
        `;
    }

    function render() {
        const hiddenStatuses = new Set(['someday', 'paused', 'rescheduled']);
        const unscheduled = state.tasks.filter((t) => t.scheduledStart == null && !hiddenStatuses.has(t.status));
        const scheduled = state.tasks
            .filter((t) => t.scheduledStart != null && !hiddenStatuses.has(t.status))
            .sort((a, b) => a.scheduledStart - b.scheduledStart);
        const paused = state.tasks.filter((t) => t.status === 'paused');

        let queue = unscheduled.filter((t) => (state.filter === 'all' ? true : t.status === state.filter));
        if (state.sort === 'duration') queue = [...queue].sort((a, b) => b.durationMin - a.durationMin);
        if (state.sort === 'newest') queue = [...queue].reverse();

        const openCountEl = q('#dlOpenCount');
        if (openCountEl) {
            openCountEl.textContent = String(unscheduled.filter((t) => t.status === 'open').length);
        }

        q('#dlTaskList').innerHTML = queue.length
            ? queue.map(renderTaskRow).join('')
            : '<div class="bujo-checklist-meta" style="padding:8px 2px;">No tasks here.</div>';

        const schedLabel = q('#dlSchedLabel');
        const schedToggle = q('#dlSchedToggle');
        const schedBody = q('#dlSchedBody');
        if (schedLabel) schedLabel.textContent = `Scheduled (${scheduled.length})`;
        if (schedToggle && schedBody) {
            schedToggle.setAttribute('aria-expanded', String(state.scheduledOpen));
            schedBody.hidden = !state.scheduledOpen;
            schedBody.innerHTML = scheduled.map(renderTaskRow).join('');
        }

        const pausedLabel = q('#dlPausedLabel');
        const pausedToggle = q('#dlPausedToggle');
        const pausedBody = ensurePausedPopover();
        const pausedWrap = q('#dlPausedWrap');
        if (pausedLabel) pausedLabel.textContent = `Paused · ${paused.length}`;
        if (pausedToggle && pausedBody) {
            pausedToggle.setAttribute('aria-expanded', String(state.pausedOpen));
            pausedWrap?.classList.toggle('is-open', Boolean(state.pausedOpen));
            pausedBody.hidden = !state.pausedOpen;
            pausedBody.innerHTML = paused.length
                ? paused.map((t) => {
                    const entryType = normalizeEntryType(t.type);
                    const sig = entryType === 'event' ? '○' : entryType === 'note' ? '–' : '•';
                    return `
                        <div class="bujo-checklist-row task-row dl-row dl-type-${entryType} is-paused" data-type="${entryType}">
                            <span class="bujo-sig">${sig}</span>
                            <span class="task-title text-sm font-medium">${escapeHtml(t.title)}</span>
                            <button type="button" class="dl-unpause-btn" data-unpause-id="${t.id}">Unpause</button>
                        </div>
                    `;
                }).join('')
                : '<div class="bujo-checklist-meta" style="padding:8px 2px;">No paused tasks.</div>';
            if (state.pausedOpen) requestAnimationFrame(positionPausedPopover);
        }

        const labels = [];
        for (let h = START_HOUR; h <= END_HOUR; h++) {
            labels.push(
                `<div class="dl-hour-label" style="top:${(h - START_HOUR) * HOUR_PX}px">${String(h).padStart(2, '0')}:00</div>`
            );
        }
        const blocks = [
            ...scheduled.map((t) => ({
                id: t.id,
                kind: 'task',
                entryType: normalizeEntryType(t.type),
                title: t.title,
                start: t.scheduledStart,
                dur: t.durationMin,
            })),
            ...state.routineBlocks.map((b) => ({
                id: b.id,
                kind: 'routine',
                entryType: 'routine',
                title: b.title,
                start: b.start,
                dur: b.durationMin,
            })),
        ];
        const blocksHtml = blocks.map((b) => {
            const top = ((b.start - START_HOUR * 60) / 60) * HOUR_PX;
            const rawHeight = (b.dur / 60) * HOUR_PX;
            const isCompact = b.dur <= 30;
            const height = isCompact ? Math.max(28, rawHeight - 2) : Math.max(36, rawHeight - 2);
            const blockKind = b.kind === 'task' ? 'task' : 'routine-block';

            return `
                <div
                    class="dl-block is-${b.entryType} dl-type-${b.entryType} ${isCompact ? 'is-compact' : ''}"
                    data-block-key="${blockKind}:${b.id}"
                    data-base-top="${top}"
                    style="top:${top}px;height:${height}px;"
                >
                    <div class="dl-block-head">
                        <button type="button" class="dl-block-handle" data-drag-kind="${blockKind}" data-drag-id="${b.id}" aria-label="Move block">⋮⋮</button>
                        <span class="dl-block-title">${escapeHtml(b.title)}</span>
                        <button type="button" class="dl-block-remove" data-unblock-kind="${b.kind}" data-unblock-id="${b.id}" aria-label="Remove">×</button>
                    </div>
                    <div class="dl-block-meta">${minToTime(b.start)} – ${minToTime(b.start + b.dur)}</div>
                </div>
            `;
        }).join('');
        q('#dlTimeline').innerHTML = labels.join('') + blocksHtml;

        q('#dlRoutineList').innerHTML = state.routines.map((r) => {
            const placed = state.routineBlocks.find((b) => b.routineId === r.id);
            return `
                <div class="bujo-checklist-row dl-row dl-type-routine is-routine-row" data-type="routine">
                    <button type="button" class="dl-handle" data-drag-kind="routine" data-drag-id="${r.id}" aria-label="Drag routine">⋮⋮</button>
                    <span class="task-title text-sm font-medium">${escapeHtml(r.title)}</span>
                    <span class="bujo-checklist-meta">${placed ? minToTime(placed.start) : formatDuration(r.durationMin)}</span>
                </div>
            `;
        }).join('');

        setCol(state.activeCol);
        syncComposerActions();
        renderPresetsDrawer();
    }

    function clearLivePreview() {
        body.querySelectorAll('.dl-block').forEach((node) => {
            node.classList.remove('is-live-moving', 'is-preview-bumped');
            node.style.transform = '';
            const baseTop = Number(node.dataset.baseTop);
            if (!Number.isNaN(baseTop)) node.style.top = `${baseTop}px`;
        });
    }

    function applyLivePreview(plan, clientY) {
        clearLivePreview();
        if (!drag || !plan) return;

        const isExistingBlock = drag.kind === 'routine-block' || (drag.kind === 'task' && drag.item.scheduledStart != null);
        if (isExistingBlock) {
            const movingKey = `${drag.kind}:${drag.id}`;
            const movingEl = body.querySelector(`[data-block-key="${movingKey}"]`);
            if (movingEl) {
                const baseTop = Number(movingEl.dataset.baseTop) || 0;
                const gridRect = q('#dlTimeline').getBoundingClientRect();
                const desiredTop = clientY != null
                    ? Math.max(0, Math.min((END_HOUR - START_HOUR) * HOUR_PX - 28, clientY - gridRect.top - 14))
                    : ((plan.startMin - START_HOUR * 60) / 60) * HOUR_PX;
                movingEl.classList.add('is-live-moving');
                movingEl.style.transform = `translate3d(0, ${desiredTop - baseTop}px, 0)`;
            }
        }

        for (const [key, nextStart] of plan.shifts.entries()) {
            const node = body.querySelector(`[data-block-key="${key}"]`);
            if (!node) continue;
            const bumpedTop = ((nextStart - START_HOUR * 60) / 60) * HOUR_PX;
            node.classList.add('is-preview-bumped');
            node.style.top = `${bumpedTop}px`;
        }
    }

    function tickAutoScroll() {
        if (!drag || !lastPointer) {
            scrollRaf = null;
            return;
        }
        const tlWrap = q('#dlTimelineWrap');
        if (tlWrap) {
            const rect = tlWrap.getBoundingClientRect();
            const zone = 44;
            let delta = 0;
            if (lastPointer.clientY < rect.top + zone && lastPointer.clientY > rect.top - 24) {
                delta = -8;
            } else if (lastPointer.clientY > rect.bottom - zone && lastPointer.clientY < rect.bottom + 24) {
                delta = 8;
            }
            if (delta !== 0) {
                const prev = tlWrap.scrollTop;
                tlWrap.scrollTop = prev + delta;
                if (tlWrap.scrollTop !== prev) {
                    onDragMove(lastPointer);
                }
            }
        }
        scrollRaf = requestAnimationFrame(tickAutoScroll);
    }

    function beginDrag(e, kind, id) {
        let item = null;
        if (kind === 'task') item = state.tasks.find((t) => t.id === id);
        else if (kind === 'routine') item = state.routines.find((r) => r.id === id);
        else if (kind === 'routine-block') item = state.routineBlocks.find((b) => b.id === id);
        if (!item) return;

        e.preventDefault();
        e.stopPropagation?.();
        pendingBatchIds = null;
        lastScoopSample = null;
        clearGhost();
        clearLeftDwell();
        stopAutoScroll();

        const durationMin = item.durationMin || 30;
        const entryType = kind === 'routine' || kind === 'routine-block' ? 'routine' : normalizeEntryType(item.type);
        const isExistingBlock = kind === 'routine-block' || (kind === 'task' && item.scheduledStart != null);

        const handle = e.target.closest('[data-drag-kind]');
        const sourceRow = handle?.closest('.dl-row, .dl-block') || null;
        const sourceColAttr = handle?.closest('.dl-col')?.dataset.col;
        const sourceCol = sourceColAttr != null ? Number(sourceColAttr) : state.activeCol;
        const sourceRect = sourceRow ? sourceRow.getBoundingClientRect() : null;
        if (sourceRow && !isExistingBlock) {
            sourceRow.classList.add('is-source-lifted');
        }

        const ghost = document.createElement('div');
        ghost.className = `dl-ghost dl-type-${entryType}`;
        ghost.style.position = 'fixed';
        ghost.style.left = '0';
        ghost.style.top = '0';
        ghost.style.pointerEvents = 'none';
        ghost.style.zIndex = '2147483646';
        ghost.style.display = 'flex';
        ghost.style.alignItems = 'center';
        ghost.style.justifyContent = 'space-between';
        ghost.style.gap = '8px';
        ghost.style.padding = '0 12px';
        ghost.style.width = `${sourceRect && sourceRect.width >= 120 ? sourceRect.width : 220}px`;
        ghost.style.height = `${sourceRect && sourceRect.height >= 36 ? sourceRect.height : 42}px`;
        ghost.style.background = 'var(--surface-modal, #ffffff)';
        ghost.style.color = 'var(--text-primary, #0f172a)';
        ghost.style.borderRadius = '10px';
        ghost.style.boxShadow = '0 10px 25px rgba(15, 23, 42, 0.18)';
        ghost.style.opacity = '1';
        ghost.style.visibility = 'visible';

        const defaultTag = isExistingBlock
            ? '→ Tasks / Routines'
            : `${formatDuration(durationMin)} · → Time Blocks`;

        ghost.innerHTML = `
            <span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:13px;font-weight:600;">${escapeHtml(item.title)}</span>
            <span class="dl-ghost-tag" style="flex-shrink:0;font-size:11px;font-weight:700;opacity:0.75;">${defaultTag}</span>
        `;

        document.body.appendChild(ghost);
        activeGhost = ghost;

        let offsetX = 24;
        let offsetY = 20;
        if (sourceRect && sourceRect.width >= 20 && sourceRect.height >= 20) {
            offsetX = Math.max(12, Math.min(sourceRect.width - 12, e.clientX - sourceRect.left));
            offsetY = Math.max(12, Math.min(sourceRect.height - 12, e.clientY - sourceRect.top));
        }

        drag = {
            kind,
            id,
            item,
            entryType,
            durationMin,
            isExistingBlock,
            startedFromBlock: isExistingBlock,
            startX: e.clientX,
            sourceCol,
            scoopedIds: [],
            ghost,
            sourceRect,
            offsetX,
            offsetY,
            edgeTimer: null,
            edgeDir: 0,
            armed: true,
            dropStartMin: null,
            dropColTarget: null,
            previewPlan: null,
        };
        lastPointer = { clientX: e.clientX, clientY: e.clientY };
        onDragMove(e);
        scrollRaf = requestAnimationFrame(tickAutoScroll);
        window.addEventListener('pointermove', onDragMove);
        window.addEventListener('pointerup', onDragEnd);
        window.addEventListener('pointercancel', onDragEnd);
    }

    function detectColumnDropTarget(clientX, clientY) {
        if (!drag) return null;

        const pills = body.querySelectorAll('.dl-col-pill[data-col="0"], .dl-col-pill[data-col="2"]');
        for (const pill of pills) {
            const r = pill.getBoundingClientRect();
            if (clientX >= r.left - 8 && clientX <= r.right + 8 && clientY >= r.top - 10 && clientY <= r.bottom + 10) {
                const col = Number(pill.dataset.col);
                if (col !== drag.sourceCol) return col;
            }
        }

        if (window.innerWidth > 820) {
            const col0 = body.querySelector('.dl-col[data-col="0"]')?.getBoundingClientRect();
            const col2 = body.querySelector('.dl-col[data-col="2"]')?.getBoundingClientRect();
            if (col0 && drag.sourceCol !== 0 && clientX >= col0.left && clientX <= col0.right && clientY >= col0.top && clientY <= col0.bottom) {
                return 0;
            }
            if (col2 && drag.sourceCol !== 2 && clientX >= col2.left && clientX <= col2.right && clientY >= col2.top && clientY <= col2.bottom) {
                return 2;
            }
        }

        return null;
    }

    function onDragMove(e) {
        if (!drag) return;
        lastPointer = { clientX: e.clientX, clientY: e.clientY };

        const tlWrap = q('#dlTimelineWrap');
        const dropInd = q('#dlDropInd');
        const r = tlWrap?.getBoundingClientRect();
        const overTimeline = Boolean(
            r && e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom
        );

        const colTarget = overTimeline ? null : detectColumnDropTarget(e.clientX, e.clientY);
        drag.dropColTarget = colTarget;

        const timePill = body.querySelector('.dl-col-pill[data-col="1"]');
        const overTimePill = (() => {
            if (!timePill) return false;
            const pr = timePill.getBoundingClientRect();
            return (
                e.clientX >= pr.left - 6 &&
                e.clientX <= pr.right + 6 &&
                e.clientY >= pr.top - 8 &&
                e.clientY <= pr.bottom + 8
            );
        })();
        tlWrap?.classList.toggle('is-drop-armed', Boolean(drag && overTimeline));
        timePill?.classList.toggle('is-drop-target', Boolean(drag && overTimePill));
        body.querySelector('.dl-col-pill[data-col="0"]')?.classList.toggle('is-drop-target', colTarget === 0);
        body.querySelector('.dl-col-pill[data-col="2"]')?.classList.toggle('is-drop-target', colTarget === 2);

        updateHoverScoop(e.clientX, e.clientY);

        if (overTimeline && tlWrap && dropInd) {
            const hPx = Math.max(36, (drag.durationMin / 60) * HOUR_PX);
            const relY = e.clientY - r.top + tlWrap.scrollTop;
            const raw = START_HOUR * 60 + (relY / HOUR_PX) * 60;
            const snapped = Math.max(START_HOUR * 60, Math.min(END_HOUR * 60 - drag.durationMin, Math.round(raw / SNAP_MIN) * SNAP_MIN));
            drag.dropStartMin = snapped;
            drag.previewPlan = computePlacementPlan(drag.kind, drag.id, snapped, drag.durationMin);

            dropInd.hidden = false;
            dropInd.style.top = `${((snapped - START_HOUR * 60) / 60) * HOUR_PX}px`;
            dropInd.style.height = `${hPx}px`;
            dropInd.textContent = `${minToTime(snapped)} – ${minToTime(snapped + drag.durationMin)}`;

            if (drag.ghost) {
                drag.ghost.classList.add('is-morphed-block');
                drag.ghost.style.width = `${Math.max(180, r.width - 52)}px`;
                drag.ghost.style.height = `${hPx}px`;
            }
            if (hintEl) hintEl.hidden = true;
            applyLivePreview(drag.previewPlan, e.clientY);
        } else {
            drag.dropStartMin = null;
            drag.previewPlan = null;
            if (dropInd) dropInd.hidden = true;
            clearLivePreview();

            if (drag.ghost) {
                drag.ghost.classList.remove('is-morphed-block');
                drag.ghost.style.width = `${drag.sourceRect && drag.sourceRect.width >= 120 ? drag.sourceRect.width : 220}px`;
                drag.ghost.style.height = `${drag.sourceRect && drag.sourceRect.height >= 36 ? drag.sourceRect.height : 42}px`;
            }
        }

        if (drag.ghost) {
            const batchCount = 1 + (drag.scoopedIds?.length || 0);
            const tagEl = drag.ghost.querySelector('.dl-ghost-tag');
            if (tagEl) {
                let baseTag = `${formatDuration(drag.durationMin)} · → Time Blocks`;
                if (overTimeline && drag.dropStartMin != null) {
                    baseTag = `Slot ${minToTime(drag.dropStartMin)}`;
                } else if (colTarget === 0) {
                    baseTag = '→ Tasks';
                } else if (colTarget === 2) {
                    baseTag = drag.kind === 'task' ? '→ Routines' : 'Remove';
                }
                tagEl.textContent = batchCount > 1 ? `${baseTag} · ×${batchCount}` : baseTag;
            }
            const x = overTimeline && r ? r.left + 42 : e.clientX - drag.offsetX;
            const y = e.clientY - drag.offsetY;
            const liftTransform = overTimeline
                ? 'scale(1)'
                : 'scale(1.03) rotate(-0.75deg)';
            drag.ghost.style.transform = `translate3d(${x}px,${y}px,0) ${liftTransform}`;
        }

        const w = window.innerWidth;
        const inLeft = e.clientX < EDGE_PX;
        const inRight = e.clientX > w - EDGE_PX && w <= 820 && state.activeCol < 2;
        q('#dlEdgeLeft')?.classList.toggle('is-active', inLeft && drag.sourceCol === 0 && drag.kind === 'task');
        q('#dlEdgeRight')?.classList.toggle('is-active', inRight);

        if (migrationTray.isOpen()) {
            clearTimeout(drag.edgeTimer);
            clearLeftDwell();
            drag.edgeTimer = null;
            drag.edgeDir = 0;
            migrationTray.updateHover(e.clientX, e.clientY);
            return;
        }

        const canMigrateLeft =
            inLeft &&
            drag.kind === 'task' &&
            drag.sourceCol === 0 &&
            (w > 820 || state.activeCol === 0);

        if (canMigrateLeft) {
            clearTimeout(drag.edgeTimer);
            drag.edgeTimer = null;
            drag.edgeDir = -1;
            const migrateDwellMs = drag.startX < EDGE_PX * 2.5 ? 700 : 320;
            if (!leftDwellTimer) {
                leftDwellTimer = setTimeout(() => {
                    leftDwellTimer = null;
                    if (
                        drag?.kind === 'task' &&
                        drag.sourceCol === 0 &&
                        lastPointer &&
                        lastPointer.clientX < EDGE_PX &&
                        !migrationTray.isOpen()
                    ) {
                        pendingBatchIds = getDraggedBatch().map((t) => t.id);
                        migrationTray.open(drag.item, drag.ghost);
                    }
                }, migrateDwellMs);
            }
            return;
        }

        clearLeftDwell();

        if (w <= 820) {
            const canSwitchLeft = inLeft && state.activeCol > 0;
            const dir = canSwitchLeft ? -1 : inRight ? 1 : 0;

            if (dir === 0) {
                drag.armed = true;
                clearTimeout(drag.edgeTimer);
                drag.edgeTimer = null;
                drag.edgeDir = 0;
            } else if (drag.armed && drag.edgeDir !== dir) {
                drag.edgeDir = dir;
                clearTimeout(drag.edgeTimer);
                drag.edgeTimer = setTimeout(() => {
                    if (!drag || migrationTray.isOpen()) return;
                    setCol(state.activeCol + dir);
                    drag.armed = false;
                }, EDGE_DWELL_MS);
            }
        } else {
            drag.armed = true;
            clearTimeout(drag.edgeTimer);
            drag.edgeTimer = null;
            drag.edgeDir = 0;
        }
    }

    function onDragEnd(e) {
        let keepTraySession = false;
        try {
            if (!drag) return;
            stopScoopDwell();
            stopAutoScroll();
            clearTimeout(drag.edgeTimer);
            clearLeftDwell();
            q('#dlEdgeLeft')?.classList.remove('is-active');
            q('#dlEdgeRight')?.classList.remove('is-active');
            body.querySelectorAll('.is-drop-ring').forEach((n) => n.classList.remove('is-drop-ring'));
            const dropInd = q('#dlDropInd');
            if (dropInd) dropInd.hidden = true;
            clearLivePreview();

            const batch = getDraggedBatch();
            const isMultiTask = drag.kind === 'task' && batch.length > 1;

            if (migrationTray.isOpen()) {
                const clientX = e?.clientX ?? lastPointer?.clientX ?? 0;
                const clientY = e?.clientY ?? lastPointer?.clientY ?? 0;
                pendingBatchIds = batch.map((t) => t.id);
                const handled = migrationTray.handleDrop(clientX, clientY, drag.ghost);
                if (handled) {
                    keepTraySession = true;
                    return;
                }
                pendingBatchIds = null;
            }

            if (drag.dropColTarget != null) {
                const title = drag.item.title;
                if (drag.dropColTarget === 0) {
                    if (drag.kind === 'task') {
                        pushUndo(isMultiTask ? `Returned ${batch.length} tasks to Tasks` : `Returned "${title}" to Tasks`);
                        batch.forEach((t) => { t.scheduledStart = null; });
                    } else if (drag.kind === 'routine-block') {
                        pushUndo(`Removed "${title}" from timeline`);
                        state.routineBlocks = state.routineBlocks.filter((b) => b.id !== drag.id);
                    }
                } else if (drag.dropColTarget === 2) {
                    if (drag.kind === 'task') {
                        pushUndo(isMultiTask ? `Saved ${batch.length} tasks to Routines` : `Saved "${title}" to Routines`);
                        batch.forEach((t, idx) => {
                            t.scheduledStart = null;
                            state.routines.push({
                                id: `r_${Date.now()}_${idx}`,
                                title: t.title,
                                durationMin: t.durationMin || 30,
                            });
                        });
                    } else if (drag.kind === 'routine-block') {
                        pushUndo(`Removed "${title}" from timeline`);
                        state.routineBlocks = state.routineBlocks.filter((b) => b.id !== drag.id);
                    }
                }
                saveState();
                render();
                checkDayClear();
                return;
            }

            if (drag.dropStartMin != null) {
                const title = drag.item.title;
                if (drag.kind === 'task') {
                    const wasScheduled = drag.item.scheduledStart != null;
                    pushUndo(isMultiTask
                        ? `Scheduled ${batch.length} tasks → ${minToTime(drag.dropStartMin)}`
                        : (wasScheduled
                            ? `Moved "${title}" → ${minToTime(drag.dropStartMin)}`
                            : `Scheduled "${title}" → ${minToTime(drag.dropStartMin)}`));

                    let cursorMin = drag.dropStartMin;
                    let totalBumped = 0;
                    batch.forEach((t) => {
                        const dur = t.durationMin || 30;
                        const { startMin, bumpedCount } = applyPlacementWithBump('task', t.id, cursorMin, dur);
                        totalBumped += bumpedCount;
                        cursorMin = snapMin(startMin + dur);
                    });

                    if (totalBumped > 0) {
                        notifyDock('celebrate', isMultiTask
                            ? `Scheduled ${batch.length} tasks · bumped ${totalBumped} block${totalBumped === 1 ? '' : 's'}`
                            : `Moved "${title}" · bumped ${totalBumped} block${totalBumped === 1 ? '' : 's'}`);
                    }
                } else if (drag.kind === 'routine-block') {
                    pushUndo(`Moved "${title}" → ${minToTime(drag.dropStartMin)}`);
                    const { bumpedCount } = applyPlacementWithBump('routine-block', drag.id, drag.dropStartMin, drag.durationMin);
                    if (bumpedCount > 0) {
                        notifyDock('celebrate', `Moved "${title}" · bumped ${bumpedCount} block${bumpedCount === 1 ? '' : 's'}`);
                    }
                } else {
                    pushUndo(`Scheduled "${title}" → ${minToTime(drag.dropStartMin)}`);
                    const newId = `rb_${Date.now()}`;
                    state.routineBlocks.push({
                        id: newId,
                        routineId: drag.item.id,
                        title,
                        start: drag.dropStartMin,
                        durationMin: drag.durationMin,
                    });
                    const { bumpedCount } = applyPlacementWithBump('routine-block', newId, drag.dropStartMin, drag.durationMin);
                    if (bumpedCount > 0) {
                        notifyDock('celebrate', `Anchored "${title}" · bumped ${bumpedCount} block${bumpedCount === 1 ? '' : 's'}`);
                    }
                }
                saveState();
                render();
                if (drag.kind === 'task') checkDayClear();
            }
        } finally {
            if (!keepTraySession) {
                pendingBatchIds = null;
                clearGhost();
            }
            drag = null;
            lastPointer = null;
            window.removeEventListener('pointermove', onDragMove);
            window.removeEventListener('pointerup', onDragEnd);
            window.removeEventListener('pointercancel', onDragEnd);
        }
    }

    // Composer & Controls
    const composer = q('#dlComposer');
    const addOrb = q('#dlAddOrb');
    if (addOrb && composer) {
        addOrb.onclick = () => {
            const nextOpen = !composer.classList.contains('is-open');
            setComposerOpen(nextOpen);
        };
    }

    const quickInput = q('#dlQuickInput');
    if (quickInput) {
        quickInput.addEventListener('input', syncComposerActions);
        quickInput.addEventListener('keydown', (e) => {
            if (e.key === 'Enter') {
                e.preventDefault();
                q('#dlCommitBtn')?.click();
            } else if (e.key === 'Escape') {
                setComposerOpen(false);
            }
        });
    }

    const presetsToggle = q('#dlPresetsToggle');
    if (presetsToggle) {
        presetsToggle.onclick = () => {
            presetsDrawerOpen = !presetsDrawerOpen;
            renderPresetsDrawer();
        };
    }

    const presetsListEl = q('#dlPresetsList');
    if (presetsListEl) {
        presetsListEl.addEventListener('click', (e) => {
            const btn = e.target.closest('[data-preset-toggle]');
            if (!btn) return;
            const id = btn.dataset.presetToggle;
            if (selectedPresetIds.has(id)) selectedPresetIds.delete(id);
            else selectedPresetIds.add(id);
            renderPresetsDrawer();
        });
    }

    const addPresetsBtn = q('#dlAddPresetsToListBtn');
    if (addPresetsBtn) {
        addPresetsBtn.onclick = () => {
            if (!selectedPresetIds.size) return;
            const chosen = presets.filter((p) => selectedPresetIds.has(p.id));
            if (!chosen.length) return;
            pushUndo(chosen.length === 1 ? `Added "${chosen[0].title}"` : `Added ${chosen.length} preset tasks`);
            chosen.forEach((p) => createTaskEntry(p.title, p.type, p.durationMin));
            selectedPresetIds.clear();
            presetsDrawerOpen = false;
            setComposerOpen(false);
            saveState();
            render();
        };
    }

    const savePresetBtn = q('#dlSavePresetBtn');
    if (savePresetBtn) {
        savePresetBtn.onclick = () => {
            const inp = q('#dlNewPresetInput');
            const title = inp?.value.trim();
            if (!title) return;
            const newPreset = {
                id: `p_${Date.now()}`,
                title,
                type: state.composerType,
                durationMin: state.composerDuration,
            };
            presets.unshift(newPreset);
            selectedPresetIds.add(newPreset.id);
            savePresets(presets);
            if (inp) inp.value = '';
            renderPresetsDrawer();
        };
    }

    q('#dlTypeRow')?.querySelectorAll('[data-type]').forEach((b) => {
        b.onclick = () => {
            state.composerType = b.dataset.type;
            q('#dlTypeRow')?.querySelectorAll('.dl-chip').forEach((c) => c.classList.toggle('is-active', c === b));
        };
    });
    q('#dlDurRow')?.querySelectorAll('[data-dur]').forEach((b) => {
        b.onclick = () => {
            state.composerDuration = Number(b.dataset.dur);
            q('#dlDurRow')?.querySelectorAll('.dl-chip').forEach((c) => c.classList.toggle('is-active', c === b));
        };
    });

    const openTaskBtn = q('#dlOpenTaskBtn');
    if (openTaskBtn) {
        openTaskBtn.onclick = () => {
            const input = q('#dlQuickInput');
            const title = input?.value.trim();
            if (!title) return;
            pushUndo(`Added "${title}"`);
            const entry = createTaskEntry(title, state.composerType, state.composerDuration);
            if (input) input.value = '';
            syncComposerActions();
            setComposerOpen(false);
            saveState();
            render();
            openTaskCardForEntry(entry);
        };
    }

    const commitBtn = q('#dlCommitBtn');
    if (commitBtn) {
        commitBtn.onclick = () => {
            const input = q('#dlQuickInput');
            const title = input?.value.trim();
            if (!title) return;
            pushUndo(`Added "${title}"`);
            createTaskEntry(title, state.composerType, state.composerDuration);
            if (input) input.value = '';
            syncComposerActions();
            setComposerOpen(false);
            saveState();
            render();
        };
    }

    q('#dlFilterRow')?.querySelectorAll('[data-filter]').forEach((b) => {
        b.onclick = () => {
            state.filter = b.dataset.filter;
            q('#dlFilterRow')?.querySelectorAll('.dl-chip').forEach((c) => c.classList.toggle('is-active', c === b));
            saveState();
            render();
        };
    });
    const sortSelect = q('#dlSortSelect');
    if (sortSelect) {
        sortSelect.onchange = (e) => {
            state.sort = e.target.value;
            saveState();
            render();
        };
    }
    const schedToggle = q('#dlSchedToggle');
    if (schedToggle) {
        schedToggle.onclick = () => {
            state.scheduledOpen = !state.scheduledOpen;
            saveState();
            render();
        };
    }
    const pausedToggle = q('#dlPausedToggle');
    if (pausedToggle) {
        pausedToggle.onclick = () => {
            state.pausedOpen = !state.pausedOpen;
            saveState();
            render();
        };
    }
    body.querySelectorAll('.dl-col-pill').forEach((b) => {
        b.onclick = () => setCol(Number(b.dataset.col));
    });

    const viewport = q('#dlViewport');
    const onTouchStart = (e) => {
        if (drag || window.innerWidth > 820) return;
        if (e.target.closest('.dl-handle, .dl-block-handle, #dlPausedBody, #dlPausedWrap')) return;
        const t = e.touches[0];
        swipeStartX = t.clientX;
        swipeStartY = t.clientY;
        swipeAxis = null;
    };

    const onTouchMove = (e) => {
        if (drag || swipeStartX == null || window.innerWidth > 820) return;
        const t = e.touches[0];
        const dx = t.clientX - swipeStartX;
        const dy = t.clientY - swipeStartY;

        if (!swipeAxis && (Math.abs(dx) > 10 || Math.abs(dy) > 10)) {
            swipeAxis = Math.abs(dx) > Math.abs(dy) * 1.25 ? 'x' : 'y';
        }
        if (swipeAxis === 'x' && e.cancelable) {
            e.preventDefault();
        }
    };

    const onTouchEnd = (e) => {
        if (drag || swipeStartX == null || window.innerWidth > 820) return;
        const dx = e.changedTouches[0].clientX - swipeStartX;
        const shouldSwitch = swipeAxis === 'x' && Math.abs(dx) > 55;
        swipeStartX = null;
        swipeStartY = null;
        swipeAxis = null;
        if (shouldSwitch) setCol(state.activeCol + (dx < 0 ? 1 : -1));
    };

    const onResize = () => {
        setCol(state.activeCol);
        if (state.pausedOpen) requestAnimationFrame(positionPausedPopover);
    };

    const onDocumentClick = (e) => {
        if (state.pausedOpen && !e.target.closest('#dlPausedWrap, #dlPausedBody')) {
            state.pausedOpen = false;
            saveState();
            render();
        }
    };

    viewport?.addEventListener('touchstart', onTouchStart, { passive: true });
    viewport?.addEventListener('touchmove', onTouchMove, { passive: false });
    viewport?.addEventListener('touchend', onTouchEnd, { passive: true });
    window.addEventListener('resize', onResize);
    document.addEventListener('click', onDocumentClick);

    const onBodyClick = (e) => {
        const focusBtn = e.target.closest('[data-focus-id]');
        if (focusBtn) {
            e.stopPropagation();
            const t = state.tasks.find((x) => x.id === focusBtn.dataset.focusId);
            if (!t) return;
            startTaskFocusMorph(t, focusBtn.closest('.dl-row'));
            return;
        }

        const unpauseBtn = e.target.closest('[data-unpause-id]');
        if (unpauseBtn) {
            e.stopPropagation();
            unpauseTaskById(unpauseBtn.dataset.unpauseId);
            return;
        }

        if (state.pausedOpen && !e.target.closest('#dlPausedWrap, #dlPausedBody')) {
            state.pausedOpen = false;
            saveState();
            render();
            return;
        }

        const toggleBtn = e.target.closest('[data-toggle-id]');
        if (toggleBtn) {
            const t = state.tasks.find((x) => x.id === toggleBtn.dataset.toggleId);
            if (!t) return;
            const nextDone = t.status !== 'done';
            pushUndo(nextDone ? 'Completed task' : 'Reopened task');
            t.status = nextDone ? 'done' : 'open';
            saveState();
            render();
            if (nextDone) checkDayClear();
            return;
        }

        const unblockBtn = e.target.closest('[data-unblock-id]');
        if (unblockBtn) {
            pushUndo('Removed from timeline');
            if (unblockBtn.dataset.unblockKind === 'task') {
                const t = state.tasks.find((x) => x.id === unblockBtn.dataset.unblockId);
                if (t) t.scheduledStart = null;
            } else {
                state.routineBlocks = state.routineBlocks.filter((b) => b.id !== unblockBtn.dataset.unblockId);
            }
            saveState();
            render();
        }
    };

    const onBodyPointerDown = (e) => {
        if (e.target.closest('[data-unblock-id], [data-toggle-id], [data-unpause-id], [data-focus-id], #dlPausedWrap, #dlPausedBody')) return;
        const handle = e.target.closest('[data-drag-kind]');
        if (!handle) return;
        beginDrag(e, handle.dataset.dragKind, handle.dataset.dragId);
    };

    body.addEventListener('click', onBodyClick);
    body.addEventListener('pointerdown', onBodyPointerDown);

    render();
    let fontSyncDone = false;
    document.fonts?.ready?.then(() => {
        if (!fontSyncDone) {
            fontSyncDone = true;
            syncColThumb();
        }
    });
    reminderInterval = setInterval(checkUpcomingReminders, 30000);

    return () => {
        stopAutoScroll();
        clearLeftDwell();
        clearTimeout(dayClearTimer);
        clearInterval(reminderInterval);
        clearMorphTimers();

        if (drag) {
            clearTimeout(drag.edgeTimer);
        }
        pendingBatchIds = null;
        migrationTray.close();
        destroyPausedPopover();
        clearGhost();
        drag = null;
        lastPointer = null;
        body.removeEventListener('click', onBodyClick);
        body.removeEventListener('pointerdown', onBodyPointerDown);
        document.removeEventListener('click', onDocumentClick);
        window.removeEventListener('pointermove', onDragMove);
        window.removeEventListener('pointerup', onDragEnd);
        window.removeEventListener('pointercancel', onDragEnd);
        viewport?.removeEventListener('touchstart', onTouchStart);
        viewport?.removeEventListener('touchmove', onTouchMove);
        viewport?.removeEventListener('touchend', onTouchEnd);
        window.removeEventListener('resize', onResize);
        releaseScrollLock();
        destroy();
    };
}
